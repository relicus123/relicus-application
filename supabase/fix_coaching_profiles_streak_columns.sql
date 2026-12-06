-- =============================================================================
-- RELICUS COACHING PROFILES & STREAK RPC FIX (IDEMPOTENT & BACKWARD-COMPATIBLE)
-- Fixes:
--   - POST /rest/v1/coaching_profiles -> 400 (42703: column "streak_count" does not exist)
--   - POST /rest/v1/rpc/record_coaching_activity -> 400
--   - Enforces auth.uid() ownership inside SECURITY DEFINER record_coaching_activity
-- =============================================================================

-- 1. Ensure all expected columns exist on public.coaching_profiles
ALTER TABLE public.coaching_profiles ADD COLUMN IF NOT EXISTS selected_exam text;
ALTER TABLE public.coaching_profiles ADD COLUMN IF NOT EXISTS selected_exam_id text;
ALTER TABLE public.coaching_profiles ADD COLUMN IF NOT EXISTS target_exam text;
ALTER TABLE public.coaching_profiles ADD COLUMN IF NOT EXISTS learning_streak integer DEFAULT 1;
ALTER TABLE public.coaching_profiles ADD COLUMN IF NOT EXISTS study_streak integer DEFAULT 1;
ALTER TABLE public.coaching_profiles ADD COLUMN IF NOT EXISTS streak_count integer DEFAULT 1;
ALTER TABLE public.coaching_profiles ADD COLUMN IF NOT EXISTS target_year integer DEFAULT 2026;
ALTER TABLE public.coaching_profiles ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT timezone('utc'::text, now());

-- 2. Backfill existing legacy rows safely without overwriting valid values
UPDATE public.coaching_profiles
SET
  selected_exam = COALESCE(selected_exam, selected_exam_id, target_exam),
  selected_exam_id = COALESCE(selected_exam_id, selected_exam, target_exam),
  target_exam = COALESCE(target_exam, selected_exam, selected_exam_id),
  learning_streak = COALESCE(learning_streak, study_streak, streak_count, 1),
  study_streak = COALESCE(study_streak, learning_streak, streak_count, 1),
  streak_count = COALESCE(streak_count, learning_streak, study_streak, 1),
  updated_at = COALESCE(updated_at, timezone('utc'::text, now()))
WHERE
  streak_count IS NULL
  OR learning_streak IS NULL
  OR study_streak IS NULL
  OR updated_at IS NULL
  OR (selected_exam IS NULL AND (selected_exam_id IS NOT NULL OR target_exam IS NOT NULL));

-- 3. Safely merge any historical duplicate user_id rows before creating the unique index
--    (prevents 23505 unique-index creation failures on legacy tables without UNIQUE(user_id))
DO $$
DECLARE
  v_dup RECORD;
  v_keep_ctid tid;
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_indexes
    WHERE schemaname = 'public'
      AND tablename = 'coaching_profiles'
      AND indexdef ILIKE '%UNIQUE%'
      AND indexdef ILIKE '%(user_id)%'
  ) THEN
    FOR v_dup IN
      SELECT
        user_id,
        MAX(GREATEST(COALESCE(learning_streak, 1), COALESCE(study_streak, 1), COALESCE(streak_count, 1))) AS max_streak,
        MAX(COALESCE(selected_exam, selected_exam_id, target_exam)) AS best_exam,
        MAX(updated_at) AS latest_updated_at
      FROM public.coaching_profiles
      WHERE user_id IS NOT NULL
      GROUP BY user_id
      HAVING COUNT(*) > 1
    LOOP
      SELECT ctid
      INTO v_keep_ctid
      FROM public.coaching_profiles
      WHERE user_id = v_dup.user_id
      ORDER BY updated_at DESC NULLS LAST, ctid DESC
      LIMIT 1;

      UPDATE public.coaching_profiles
      SET
        learning_streak = GREATEST(COALESCE(learning_streak, 1), v_dup.max_streak),
        study_streak = GREATEST(COALESCE(study_streak, 1), v_dup.max_streak),
        streak_count = GREATEST(COALESCE(streak_count, 1), v_dup.max_streak),
        selected_exam = COALESCE(selected_exam, v_dup.best_exam),
        selected_exam_id = COALESCE(selected_exam_id, v_dup.best_exam),
        target_exam = COALESCE(target_exam, v_dup.best_exam),
        updated_at = COALESCE(v_dup.latest_updated_at, updated_at, timezone('utc'::text, now()))
      WHERE ctid = v_keep_ctid;

      DELETE FROM public.coaching_profiles
      WHERE user_id = v_dup.user_id
        AND ctid <> v_keep_ctid;
    END LOOP;

    CREATE UNIQUE INDEX IF NOT EXISTS coaching_profiles_user_id_uidx
      ON public.coaching_profiles (user_id);
  END IF;
END $$;

-- 4. Secure, null-safe atomic streak RPC.
--    Drop the existing (uuid, text) overload first so any prior parameter
--    default differences (PostgreSQL 42P13) never block replacement.
DROP FUNCTION IF EXISTS public.record_coaching_activity(uuid, text);

CREATE OR REPLACE FUNCTION public.record_coaching_activity(
  p_user_id uuid DEFAULT auth.uid(),
  p_exam text DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller uuid := auth.uid();
  v_target_user_id uuid;
  v_is_caller_admin boolean := false;
  v_last_active date;
  v_today date := (timezone('utc'::text, now()))::date;
  v_diff integer;
  v_current_streak integer;
  v_new_streak integer := 1;
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  v_target_user_id := COALESCE(p_user_id, v_caller);

  IF v_target_user_id <> v_caller THEN
    SELECT EXISTS (
      SELECT 1 FROM public.profiles WHERE id = v_caller AND role = 'admin'
    ) INTO v_is_caller_admin;

    IF NOT v_is_caller_admin THEN
      RAISE EXCEPTION 'Cannot modify another user''s coaching streak' USING ERRCODE = '42501';
    END IF;
  END IF;

  SELECT
    (updated_at AT TIME ZONE 'UTC')::date,
    COALESCE(learning_streak, study_streak, streak_count, 1)
  INTO v_last_active, v_current_streak
  FROM public.coaching_profiles
  WHERE user_id = v_target_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    v_new_streak := 1;
    INSERT INTO public.coaching_profiles (
      user_id,
      selected_exam,
      selected_exam_id,
      target_exam,
      learning_streak,
      study_streak,
      streak_count,
      updated_at
    ) VALUES (
      v_target_user_id,
      p_exam,
      p_exam,
      p_exam,
      1,
      1,
      1,
      timezone('utc'::text, now())
    );
  ELSE
    IF v_last_active IS NULL THEN
      v_new_streak := GREATEST(1, COALESCE(v_current_streak, 1));
    ELSIF v_last_active = v_today THEN
      v_new_streak := GREATEST(1, COALESCE(v_current_streak, 1));
    ELSE
      v_diff := v_today - v_last_active;
      IF v_diff = 1 THEN
        v_new_streak := COALESCE(v_current_streak, 0) + 1;
      ELSE
        v_new_streak := 1;
      END IF;
    END IF;

    UPDATE public.coaching_profiles
    SET
      learning_streak = v_new_streak,
      study_streak = v_new_streak,
      streak_count = v_new_streak,
      selected_exam = COALESCE(p_exam, selected_exam),
      selected_exam_id = COALESCE(p_exam, selected_exam_id),
      target_exam = COALESCE(p_exam, target_exam),
      updated_at = timezone('utc'::text, now())
    WHERE user_id = v_target_user_id;
  END IF;

  RETURN v_new_streak;
END;
$$;

REVOKE ALL ON FUNCTION public.record_coaching_activity(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_coaching_activity(uuid, text) TO authenticated;

SELECT 'Relicus coaching_profiles columns & record_coaching_activity RPC fixed successfully' AS status;
