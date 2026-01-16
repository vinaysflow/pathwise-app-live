-- Fix Schools Schema - Ensure all required columns exist
-- Generated: 2025-11-13

-- Add missing columns if they don't exist
ALTER TABLE IF EXISTS public.schools
  ADD COLUMN IF NOT EXISTS college_scorecard_id text,
  ADD COLUMN IF NOT EXISTS sat_25th integer,
  ADD COLUMN IF NOT EXISTS sat_75th integer,
  ADD COLUMN IF NOT EXISTS act_25th integer,
  ADD COLUMN IF NOT EXISTS act_75th integer,
  ADD COLUMN IF NOT EXISTS gpa_25 numeric,
  ADD COLUMN IF NOT EXISTS gpa_75 numeric,
  ADD COLUMN IF NOT EXISTS enrollment integer,
  ADD COLUMN IF NOT EXISTS tuition_in_state integer,
  ADD COLUMN IF NOT EXISTS tuition_out_of_state integer,
  ADD COLUMN IF NOT EXISTS avg_net_price integer;

-- Create index on college_scorecard_id for faster lookups
CREATE INDEX IF NOT EXISTS idx_schools_scorecard_id ON public.schools(college_scorecard_id);

-- Ensure acceptance_rate is numeric (not decimal)
ALTER TABLE public.schools ALTER COLUMN acceptance_rate TYPE numeric USING acceptance_rate::numeric;
