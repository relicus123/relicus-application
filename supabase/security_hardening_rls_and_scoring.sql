-- =============================================================================
-- RELICUS SECURITY & INTEGRITY PATCH:
-- 1. Restrict PII (email/phone) on public.profiles & public.users (owner or admin only)
-- 2. Prevent client-side test score tampering & enable authoritative server scoring
-- Run this script in Supabase Dashboard -> SQL Editor
-- =============================================================================

-- Ensure helper function public.is_admin() exists and is locked down
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;


-- =============================================================================
-- PART 1: PROFILES & USERS PII PROTECTION (NO STUDENT CROSS-ACCOUNT ENUMERATION)
-- =============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Profiles are viewable by authenticated users" ON public.profiles;
DROP POLICY IF EXISTS "Profiles read viewable by all" ON public.profiles;
DROP POLICY IF EXISTS "Users can read own profile or admins can read all" ON public.profiles;

CREATE POLICY "Users can read own profile or admins can read all"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id
    OR public.is_admin()
  );

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read viewable" ON public.users;
DROP POLICY IF EXISTS "Allow public inserts" ON public.users;
DROP POLICY IF EXISTS "Users read own" ON public.users;

CREATE POLICY "Users read own"
  ON public.users FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id
    OR public.is_admin()
  );


-- =============================================================================
-- PART 2: COACHING TEST ATTEMPTS — BLOCK CLIENT SCORE UPDATES & COMPUTE ON SERVER
-- =============================================================================

ALTER TABLE public.coaching_test_attempts ENABLE ROW LEVEL SECURITY;

-- Prevent students from modifying already-submitted scores/ranks/percentiles
DROP POLICY IF EXISTS "Users update own test attempts" ON public.coaching_test_attempts;
DROP POLICY IF EXISTS "Admins manage all test attempts" ON public.coaching_test_attempts;

CREATE POLICY "Admins manage all test attempts"
  ON public.coaching_test_attempts FOR ALL
  TO authenticated, service_role
  USING (public.is_admin() OR auth.role() = 'service_role')
  WITH CHECK (public.is_admin() OR auth.role() = 'service_role');

-- Server-side trigger: guarantees score, max_score, accuracy, and answer correctness
-- match coaching_mock_questions even on direct table inserts.
CREATE OR REPLACE FUNCTION public.enforce_server_side_test_scoring()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_question_count integer := 0;
  v_correct integer := 0;
  v_incorrect integer := 0;
  v_unattempted integer := 0;
  v_total_before integer := 0;
  v_lower_scores integer := 0;
  v_higher_scores integer := 0;
  v_q record;
  v_ans jsonb;
  v_selected integer;
  v_normalized_answers jsonb := '[]'::jsonb;
  v_idx integer := 0;
BEGIN
  -- Prevent non-admin callers from impersonating another user_id
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() AND auth.role() <> 'service_role' THEN
    NEW.user_id := auth.uid();
  END IF;

  -- Check if authoritative questions exist in DB for this test
  SELECT COUNT(*) INTO v_question_count
  FROM public.coaching_mock_questions
  WHERE mock_test_id = NEW.test_id;

  IF v_question_count > 0 THEN
    -- Score against authoritative answers from coaching_mock_questions
    v_idx := 0;
    FOR v_q IN
      SELECT id, correct_answer
      FROM public.coaching_mock_questions
      WHERE mock_test_id = NEW.test_id
      ORDER BY id
    LOOP
      v_selected := NULL;

      IF jsonb_typeof(NEW.answers) = 'array' THEN
        -- Match by questionId first, fallback to positional index
        SELECT elem INTO v_ans
        FROM jsonb_array_elements(NEW.answers) AS elem
        WHERE (elem->>'questionId') = v_q.id::text
        LIMIT 1;

        IF v_ans IS NULL AND v_idx < jsonb_array_length(NEW.answers) THEN
          v_ans := NEW.answers->v_idx;
        END IF;

        IF v_ans IS NOT NULL THEN
          IF jsonb_typeof(v_ans) = 'object' AND (v_ans->>'selected') IS NOT NULL AND (v_ans->>'selected') <> 'null' THEN
            v_selected := (v_ans->>'selected')::integer;
          ELSIF jsonb_typeof(v_ans) = 'number' THEN
            v_selected := v_ans::text::integer;
          END IF;
        END IF;
      END IF;

      IF v_selected IS NULL THEN
        v_unattempted := v_unattempted + 1;
      ELSIF v_selected = v_q.correct_answer THEN
        v_correct := v_correct + 1;
      ELSE
        v_incorrect := v_incorrect + 1;
      END IF;

      v_normalized_answers := v_normalized_answers || jsonb_build_array(
        jsonb_build_object(
          'questionId', v_q.id,
          'selected', v_selected,
          'correct', v_q.correct_answer
        )
      );

      v_idx := v_idx + 1;
    END LOOP;

    NEW.correct_count := v_correct;
    NEW.incorrect_count := v_incorrect;
    NEW.unattempted_count := v_unattempted;
    NEW.score := v_correct;
    NEW.max_score := v_question_count;
    NEW.accuracy := ROUND((v_correct::numeric / GREATEST(v_question_count, 1)::numeric) * 100);
    NEW.answers := v_normalized_answers;

    -- Compute real rank & percentile from existing attempts for this test
    SELECT
      COUNT(*),
      COUNT(*) FILTER (WHERE score < v_correct),
      COUNT(*) FILTER (WHERE score > v_correct)
    INTO v_total_before, v_lower_scores, v_higher_scores
    FROM public.coaching_test_attempts
    WHERE test_id = NEW.test_id;

    NEW.rank := v_higher_scores + 1;
    IF v_total_before > 0 THEN
      NEW.percentile := ROUND(((v_lower_scores::numeric + 0.5) / (v_total_before + 1)::numeric) * 100);
    ELSE
      NEW.percentile := 100;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_server_side_test_scoring ON public.coaching_test_attempts;
CREATE TRIGGER trg_enforce_server_side_test_scoring
  BEFORE INSERT ON public.coaching_test_attempts
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_server_side_test_scoring();

REVOKE EXECUTE ON FUNCTION public.enforce_server_side_test_scoring() FROM PUBLIC, anon, authenticated;


-- =============================================================================
-- PART 3: AUTHORITATIVE RPC FOR SUBMITTING COACHING TEST ATTEMPTS
-- =============================================================================

CREATE OR REPLACE FUNCTION public.submit_coaching_test_attempt(
  p_test_id text,
  p_test_name text,
  p_exam_type text,
  p_time_taken integer,
  p_answers jsonb DEFAULT '[]'::jsonb
)
RETURNS public.coaching_test_attempts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_attempt_type text;
  v_prior_attempts integer := 0;
  v_has_exception boolean := false;
  v_inserted public.coaching_test_attempts;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: must be logged in to submit a test attempt';
  END IF;

  -- Enforce one-time attempt policy on the server (unless admin exception granted)
  SELECT attempt_type INTO v_attempt_type
  FROM public.coaching_mock_tests
  WHERE id = p_test_id;

  IF v_attempt_type = 'once' THEN
    SELECT COUNT(*) INTO v_prior_attempts
    FROM public.coaching_test_attempts
    WHERE test_id = p_test_id AND user_id = v_user_id;

    IF v_prior_attempts > 0 THEN
      SELECT EXISTS (
        SELECT 1
        FROM public.coaching_test_exceptions
        WHERE mock_test_id = p_test_id
          AND user_id = v_user_id
          AND is_active = true
          AND valid_until > timezone('utc'::text, now())
      ) INTO v_has_exception;

      IF NOT v_has_exception THEN
        RAISE EXCEPTION 'This examination only permits one attempt.';
      END IF;
    END IF;
  END IF;

  -- Insert row; BEFORE INSERT trigger computes exact score, max_score, rank & percentile
  INSERT INTO public.coaching_test_attempts (
    user_id,
    test_id,
    test_name,
    exam_type,
    time_taken,
    answers
  )
  VALUES (
    v_user_id,
    p_test_id,
    COALESCE(NULLIF(trim(p_test_name), ''), 'Mock Test'),
    COALESCE(NULLIF(trim(p_exam_type), ''), 'CUET'),
    GREATEST(0, COALESCE(p_time_taken, 0)),
    COALESCE(p_answers, '[]'::jsonb)
  )
  RETURNING * INTO v_inserted;

  RETURN v_inserted;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.submit_coaching_test_attempt(text, text, text, integer, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_coaching_test_attempt(text, text, text, integer, jsonb) TO authenticated;

SELECT 'Relicus PII & Server-Side Test Scoring Hardening Applied Successfully!' AS status;
