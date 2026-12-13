-- =============================================================================
-- FIX ROW LEVEL SECURITY (RLS) FOR SKILLS DOUBT RESPONSES & DOUBTS
-- =============================================================================
-- Solves Error 42501 ("new row violates row-level security policy for table skills_doubt_responses")
-- Allows both students (authenticated users) and admins to post responses and update ticket statuses.

-- 1. Allow authenticated students & admins to insert responses into skills_doubt_responses
DROP POLICY IF EXISTS "Admin can insert responses" ON public.skills_doubt_responses;
DROP POLICY IF EXISTS "Authenticated users can insert doubt responses" ON public.skills_doubt_responses;

CREATE POLICY "Authenticated users can insert doubt responses"
  ON public.skills_doubt_responses FOR INSERT
  WITH CHECK (
    auth.role() = 'authenticated'
  );

-- 2. Allow authenticated users to view responses
DROP POLICY IF EXISTS "Responses are viewable by everyone" ON public.skills_doubt_responses;
DROP POLICY IF EXISTS "Anyone can view doubt responses" ON public.skills_doubt_responses;

CREATE POLICY "Anyone can view doubt responses"
  ON public.skills_doubt_responses FOR SELECT
  USING (true);

-- 3. Allow authenticated students & admins to update doubt status (re-opening tickets on student reply)
DROP POLICY IF EXISTS "Admin can update doubts" ON public.skills_doubts;
DROP POLICY IF EXISTS "Authenticated users can update doubts" ON public.skills_doubts;

CREATE POLICY "Authenticated users can update doubts"
  ON public.skills_doubts FOR UPDATE
  USING (
    auth.role() = 'authenticated'
  );
