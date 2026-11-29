-- =============================================================================
-- RELICUS COACHING MODULE: PER-USER VIDEO WATCH PROGRESS TABLE & RLS
-- Run this script in Supabase Dashboard -> SQL Editor
-- Stores watched video status per student so refreshing never resets progress.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.coaching_user_video_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  video_id TEXT NOT NULL,
  watched_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()),
  UNIQUE(user_id, video_id)
);

-- Enable Row Level Security
ALTER TABLE public.coaching_user_video_progress ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Users read own video progress" ON public.coaching_user_video_progress;
DROP POLICY IF EXISTS "Users insert own video progress" ON public.coaching_user_video_progress;
DROP POLICY IF EXISTS "Users delete own video progress" ON public.coaching_user_video_progress;
DROP POLICY IF EXISTS "Admins view all video progress" ON public.coaching_user_video_progress;

-- Create policies
CREATE POLICY "Users read own video progress"
  ON public.coaching_user_video_progress FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users insert own video progress"
  ON public.coaching_user_video_progress FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users delete own video progress"
  ON public.coaching_user_video_progress FOR DELETE
  USING (auth.uid() = user_id);

CREATE POLICY "Admins view all video progress"
  ON public.coaching_user_video_progress FOR SELECT
  USING (public.is_admin());

-- Index for fast lookup by user
CREATE INDEX IF NOT EXISTS idx_coaching_user_video_progress_user
  ON public.coaching_user_video_progress(user_id);

SELECT 'Coaching User Video Progress Table Applied Successfully' AS status;
