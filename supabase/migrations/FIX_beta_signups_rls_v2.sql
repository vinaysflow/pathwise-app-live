-- Fix RLS policies for beta_signups table
-- This version safely drops and recreates policies

-- First, disable RLS temporarily to ensure clean slate
ALTER TABLE public.beta_signups DISABLE ROW LEVEL SECURITY;

-- Drop ALL existing policies (if any exist)
DO $$
BEGIN
  -- Drop policies if they exist (won't error if they don't)
  DROP POLICY IF EXISTS "Anyone can sign up for beta" ON public.beta_signups;
  DROP POLICY IF EXISTS "Users can view own beta signup" ON public.beta_signups;
  DROP POLICY IF EXISTS "Anyone can check if email exists" ON public.beta_signups;
  DROP POLICY IF EXISTS "Anyone can update their signup" ON public.beta_signups;
END $$;

-- Re-enable RLS
ALTER TABLE public.beta_signups ENABLE ROW LEVEL SECURITY;

-- Create new policies that allow anonymous access

-- Policy 1: Allow anonymous inserts (for email capture)
CREATE POLICY "Anyone can sign up for beta"
  ON public.beta_signups
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Policy 2: Allow anonymous selects (for duplicate check)
CREATE POLICY "Anyone can check if email exists"
  ON public.beta_signups
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Policy 3: Allow updates for existing emails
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
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'beta_signups'
ORDER BY policyname;
