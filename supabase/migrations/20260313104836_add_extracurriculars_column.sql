-- Add extracurriculars JSONB column to public.users.
-- extracurriculars was collected by ProfileSetupPageEnhanced but never persisted
-- to Supabase because the column was missing from the active migrations
-- (it only existed in legacy migration files).
-- Safe to run on live: IF NOT EXISTS is a no-op if the column already exists.

ALTER TABLE public.users ADD COLUMN IF NOT EXISTS extracurriculars JSONB;
