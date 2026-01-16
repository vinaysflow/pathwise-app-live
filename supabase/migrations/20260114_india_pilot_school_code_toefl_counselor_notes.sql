-- ============================================================================
-- India Pilot: Residency/TOEFL + School Code + Counselor Notes
-- ============================================================================
-- Purpose:
-- - Add India-market profile fields (residency + TOEFL)
-- - Add role + school_code to support counselor/parent experiences
-- - Add counselor_notes table for counselor dashboard notes
--
-- Notes:
-- - Uses IF NOT EXISTS to stay compatible with drifted schemas
-- - Adds additive RLS policies (does not remove existing policies)
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1) Extend public.users
-- ---------------------------------------------------------------------------
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS residency_country text,
  ADD COLUMN IF NOT EXISTS residency_region text,
  ADD COLUMN IF NOT EXISTS sat_test_date date,
  ADD COLUMN IF NOT EXISTS toefl_score integer,
  ADD COLUMN IF NOT EXISTS toefl_test_date date,
  ADD COLUMN IF NOT EXISTS role text,
  ADD COLUMN IF NOT EXISTS school_code text;

-- Optional: keep values sane (non-fatal if already exists)
DO $$ BEGIN
  ALTER TABLE public.users
    ADD CONSTRAINT users_toefl_score_range CHECK (toefl_score IS NULL OR (toefl_score >= 0 AND toefl_score <= 120));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE INDEX IF NOT EXISTS idx_users_school_code ON public.users(school_code);
CREATE INDEX IF NOT EXISTS idx_users_role ON public.users(role);

-- ---------------------------------------------------------------------------
-- 2) Helper functions (avoid RLS recursion in policies)
-- ---------------------------------------------------------------------------
-- These functions are SECURITY DEFINER so they can read the current user's row
-- without hitting self-referential RLS recursion.
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.users WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.get_current_user_school_code()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT school_code FROM public.users WHERE id = auth.uid();
$$;

-- ---------------------------------------------------------------------------
-- 3) Add counselor visibility policy on public.users (school-scoped)
-- ---------------------------------------------------------------------------
-- Existing policy typically allows users to view only their own profile.
-- This adds *additional* read access for counselors to view users in their school_code.
DO $$ BEGIN
  CREATE POLICY "Counselors can view users in same school"
    ON public.users
    FOR SELECT
    USING (
      public.get_current_user_role() = 'counselor'
      AND public.get_current_user_school_code() IS NOT NULL
      AND public.users.school_code = public.get_current_user_school_code()
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ---------------------------------------------------------------------------
-- 4) Counselor notes table
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.counselor_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  counselor_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  student_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  school_code text NOT NULL,
  note_text text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_counselor_notes_school_code ON public.counselor_notes(school_code);
CREATE INDEX IF NOT EXISTS idx_counselor_notes_student ON public.counselor_notes(student_user_id);
CREATE INDEX IF NOT EXISTS idx_counselor_notes_counselor ON public.counselor_notes(counselor_user_id);

ALTER TABLE public.counselor_notes ENABLE ROW LEVEL SECURITY;

-- Counselors can read notes for their school
DO $$ BEGIN
  CREATE POLICY "Counselors can read notes in same school"
    ON public.counselor_notes
    FOR SELECT
    USING (
      public.get_current_user_role() = 'counselor'
      AND public.get_current_user_school_code() IS NOT NULL
      AND public.counselor_notes.school_code = public.get_current_user_school_code()
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Counselors can write notes for their school (and must be the author)
DO $$ BEGIN
  CREATE POLICY "Counselors can write notes in same school"
    ON public.counselor_notes
    FOR INSERT
    WITH CHECK (
      public.get_current_user_role() = 'counselor'
      AND auth.uid() = counselor_user_id
      AND public.get_current_user_school_code() IS NOT NULL
      AND school_code = public.get_current_user_school_code()
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Counselors can update own notes in same school"
    ON public.counselor_notes
    FOR UPDATE
    USING (
      public.get_current_user_role() = 'counselor'
      AND auth.uid() = counselor_user_id
      AND public.get_current_user_school_code() IS NOT NULL
      AND public.counselor_notes.school_code = public.get_current_user_school_code()
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Students cannot read counselor notes by default (no SELECT policy for students).

