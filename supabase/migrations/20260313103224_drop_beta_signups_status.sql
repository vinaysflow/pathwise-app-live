-- Drop unused status column from beta_signups.
-- Funnel tracking is now: beta_signups (leads) vs auth.users (conversions).
-- Conversion rate = auth.users count / beta_signups count.

DROP INDEX IF EXISTS idx_beta_signups_status;
ALTER TABLE public.beta_signups DROP COLUMN IF EXISTS status;
