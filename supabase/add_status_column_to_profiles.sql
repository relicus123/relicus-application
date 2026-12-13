-- =============================================================================
-- ADD STATUS COLUMN TO PROFILES TABLE
-- =============================================================================
-- Solves "column profiles.status does not exist" error when managing user accounts
-- Allows admins to freeze/suspend/activate student and therapist accounts.

ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active';

-- Add index on status column for fast filtering
CREATE INDEX IF NOT EXISTS idx_profiles_status ON public.profiles(status);
