-- Beta Signups Table
-- Stores email addresses collected during beta phase
-- Allows app access without full registration

CREATE TABLE IF NOT EXISTS public.beta_signups (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  email text NOT NULL UNIQUE,
  role text NOT NULL CHECK (role IN ('student', 'parent', 'counselor')),
  source text DEFAULT 'landing_page',
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'converted')),
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now()
);

-- Index for lookups
CREATE INDEX IF NOT EXISTS idx_beta_signups_email ON public.beta_signups(email);
CREATE INDEX IF NOT EXISTS idx_beta_signups_status ON public.beta_signups(status);

-- Enable RLS
ALTER TABLE public.beta_signups ENABLE ROW LEVEL SECURITY;

-- Allow anyone to insert (for signup)
CREATE POLICY "Anyone can sign up for beta"
  ON public.beta_signups
  FOR INSERT
  TO public
  WITH CHECK (true);

-- Allow users to view their own signup
CREATE POLICY "Users can view own beta signup"
  ON public.beta_signups
  FOR SELECT
  TO public
  USING (email = current_setting('request.jwt.claims', true)::json->>'email');

-- Done! Beta signups table ready.
