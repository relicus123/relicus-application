-- =============================================================================
-- RELICUS ENTRANCE COACHING UPDATE MIGRATION
-- Supports:
-- 1. Chapter Topics (coaching_topics) with ordering and descriptions
-- 2. Video & Study Material descriptions and ordering
-- 3. Multiple Timed Chapter Tests per Chapter (coaching_mock_tests.chapter_id)
-- 4. Automatic migration of existing coaching_practice_questions into
--    1 default timed Chapter Test (1 min/question) per chapter
-- IDEMPOTENT: Safe to run multiple times without duplicating data.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. COACHING TOPICS TABLE
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.coaching_topics (
  id TEXT PRIMARY KEY,
  chapter_id TEXT NOT NULL REFERENCES public.coaching_chapters(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.coaching_topics ADD COLUMN IF NOT EXISTS description TEXT DEFAULT '';
ALTER TABLE public.coaching_topics ADD COLUMN IF NOT EXISTS order_index INTEGER DEFAULT 0;
ALTER TABLE public.coaching_topics ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now());

CREATE INDEX IF NOT EXISTS idx_coaching_topics_chapter_id
  ON public.coaching_topics(chapter_id, order_index);

ALTER TABLE public.coaching_topics ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Coaching topics read viewable by all" ON public.coaching_topics;
DROP POLICY IF EXISTS "Coaching topics insert by admin only" ON public.coaching_topics;
DROP POLICY IF EXISTS "Coaching topics update by admin only" ON public.coaching_topics;
DROP POLICY IF EXISTS "Coaching topics delete by admin only" ON public.coaching_topics;

CREATE POLICY "Coaching topics read viewable by all"
  ON public.coaching_topics FOR SELECT
  USING (true);

CREATE POLICY "Coaching topics insert by admin only"
  ON public.coaching_topics FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Coaching topics update by admin only"
  ON public.coaching_topics FOR UPDATE
  USING (public.is_admin());

CREATE POLICY "Coaching topics delete by admin only"
  ON public.coaching_topics FOR DELETE
  USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- 2. ENHANCE VIDEOS & STUDY MATERIALS (NOTES) WITH DESCRIPTION & ORDERING
-- -----------------------------------------------------------------------------
ALTER TABLE public.coaching_videos
  ADD COLUMN IF NOT EXISTS description TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS order_index INTEGER DEFAULT 0;

ALTER TABLE public.coaching_notes
  ADD COLUMN IF NOT EXISTS description TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS order_index INTEGER DEFAULT 0;

-- -----------------------------------------------------------------------------
-- 3. ENHANCE COACHING_MOCK_TESTS FOR MULTIPLE TIMED CHAPTER TESTS
-- -----------------------------------------------------------------------------
ALTER TABLE public.coaching_mock_tests
  ADD COLUMN IF NOT EXISTS chapter_id TEXT REFERENCES public.coaching_chapters(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS description TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS order_index INTEGER DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_coaching_mock_tests_chapter_id
  ON public.coaching_mock_tests(chapter_id, order_index);

-- Expand test_type constraint to allow 'chapter' alongside 'mock' and 'mega'
DO $$
DECLARE
  v_constraint_name text;
BEGIN
  SELECT c.conname INTO v_constraint_name
  FROM pg_constraint c
  JOIN pg_class t ON c.conrelid = t.oid
  JOIN pg_namespace n ON t.relnamespace = n.oid
  WHERE n.nspname = 'public'
    AND t.relname = 'coaching_mock_tests'
    AND c.contype = 'c'
    AND pg_get_constraintdef(c.oid) ILIKE '%test_type%';

  IF v_constraint_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.coaching_mock_tests DROP CONSTRAINT %I', v_constraint_name);
  END IF;
END $$;

ALTER TABLE public.coaching_mock_tests
  ADD CONSTRAINT coaching_mock_tests_test_type_check
  CHECK (test_type IN ('mock', 'mega', 'chapter'));

-- -----------------------------------------------------------------------------
-- 4. AUTO-MIGRATE EXISTING COACHING_PRACTICE_QUESTIONS INTO TIMED CHAPTER TESTS
--    Creates 1 default timed Chapter Test per chapter (1 min per question)
--    only if that chapter does not already have a chapter test.
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  v_chap RECORD;
  v_test_id TEXT;
  v_q_count INTEGER;
  v_duration INTEGER;
  v_existing_count INTEGER;
BEGIN
  FOR v_chap IN
    SELECT
      ch.id AS chapter_id,
      ch.name AS chapter_name,
      ch.subject_id,
      COALESCE(s.exam_id, 'CUET') AS exam_id,
      COALESCE(s.name, 'General') AS subject_name,
      COUNT(pq.id) AS q_count
    FROM public.coaching_practice_questions pq
    JOIN public.coaching_chapters ch ON ch.id = pq.chapter_id
    LEFT JOIN public.coaching_subjects s ON s.id = ch.subject_id
    GROUP BY ch.id, ch.name, ch.subject_id, s.exam_id, s.name
  LOOP
    v_test_id := 'ch-test-' || v_chap.chapter_id;

    SELECT COUNT(*) INTO v_existing_count
    FROM public.coaching_mock_tests
    WHERE chapter_id = v_chap.chapter_id OR id = v_test_id;

    IF v_existing_count = 0 THEN
      v_q_count := GREATEST(1, v_chap.q_count);
      v_duration := GREATEST(60, v_q_count * 60);

      INSERT INTO public.coaching_mock_tests (
        id,
        exam_id,
        name,
        description,
        type,
        subject_id,
        chapter_id,
        duration,
        questions_count,
        test_type,
        attempt_type,
        is_proctored,
        test_category,
        order_index
      )
      VALUES (
        v_test_id,
        v_chap.exam_id,
        v_chap.chapter_name || ' — Chapter Test',
        'Migrated chapter practice test (' || v_q_count || ' questions • ' || v_q_count || ' mins)',
        'chapter',
        v_chap.subject_id,
        v_chap.chapter_id,
        v_duration,
        v_q_count,
        'chapter',
        'multiple',
        false,
        'mock',
        0
      )
      ON CONFLICT (id) DO NOTHING;

      INSERT INTO public.coaching_mock_questions (
        mock_test_id,
        question,
        options,
        correct_answer,
        explanation,
        subject,
        topic,
        image_url
      )
      SELECT
        v_test_id,
        pq.question,
        pq.options,
        pq.correct_answer,
        COALESCE(pq.explanation, ''),
        v_chap.subject_name,
        v_chap.chapter_name,
        pq.image_url
      FROM public.coaching_practice_questions pq
      WHERE pq.chapter_id = v_chap.chapter_id;
    END IF;
  END LOOP;
END $$;

SELECT 'Coaching Chapter Topics, Descriptions & Unified Timed Chapter Tests migration applied!' AS status;
