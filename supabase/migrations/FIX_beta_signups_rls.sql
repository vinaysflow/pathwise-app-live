-- Fix RLS policies for beta_signups table
-- Run this in Supabase SQL Editor to allow anonymous email signups

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Anyone can sign up for beta" ON public.beta_signups;
DROP POLICY IF EXISTS "Users can view own beta signup" ON public.beta_signups;

-- Allow anonymous inserts (for email capture)
CREATE POLICY "Anyone can sign up for beta"
  ON public.beta_signups
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Allow anonymous selects for duplicate check
CREATE POLICY "Anyone can check if email exists"
  ON public.beta_signups
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Allow updates for existing emails (for source/role updates)
CREATE POLICY "Anyone can update their signup"
  ON public.beta_signups
  FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

-- Verify policies were created
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE tablename = 'beta_signups';
