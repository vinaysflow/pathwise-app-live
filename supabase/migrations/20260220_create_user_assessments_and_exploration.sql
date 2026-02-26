-- ============================================================
-- user_assessments table
-- Stores every assessment result with grade context
-- for longitudinal tracking (patent-critical data)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.user_assessments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  grade_at_assessment TEXT NOT NULL,
  assessment_type TEXT NOT NULL DEFAULT 'quick',
  -- Scores (all nullable — different assessments capture different sets)
  academic_score NUMERIC(5,2) DEFAULT NULL,
  career_score NUMERIC(5,2) DEFAULT NULL,
  activity_score NUMERIC(5,2) DEFAULT NULL,
  overall_score NUMERIC(5,2) DEFAULT NULL,
  -- Qualitative outputs
  strengths TEXT[] DEFAULT '{}',
  growth_areas TEXT[] DEFAULT '{}',
  action_items JSONB DEFAULT '[]',
  -- Raw result blob (preserves full assessment output for replay/analysis)
  raw_result JSONB DEFAULT '{}',
  -- Behavioral metadata (patent: response latency, topic affinity, etc.)
  behavioral_metadata JSONB DEFAULT '{}',
  -- Timestamps
  assessed_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_user_assessments_user_id
  ON public.user_assessments(user_id);
CREATE INDEX IF NOT EXISTS idx_user_assessments_user_grade
  ON public.user_assessments(user_id, grade_at_assessment);
CREATE INDEX IF NOT EXISTS idx_user_assessments_date
  ON public.user_assessments(user_id, assessed_at DESC);

-- RLS
ALTER TABLE public.user_assessments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own assessments"
  ON public.user_assessments FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own assessments"
  ON public.user_assessments FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own assessments"
  ON public.user_assessments FOR UPDATE
  USING (auth.uid() = user_id);

-- ============================================================
-- user_exploration table
-- Stores exploration profile data (replaces localStorage key
-- 'exploration_profile' that was never written)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.user_exploration (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  -- Exploration state
  exploration_stage TEXT DEFAULT 'start',
  interests TEXT[] DEFAULT '{}',
  tentative_majors TEXT[] DEFAULT '{}',
  career_ideas TEXT[] DEFAULT '{}',
  notes TEXT DEFAULT '',
  -- Raw exploration data blob
  exploration_data JSONB DEFAULT '{}',
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_exploration_user_id
  ON public.user_exploration(user_id);

ALTER TABLE public.user_exploration ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own exploration profile"
  ON public.user_exploration FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- updated_at trigger for both tables
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'user_assessments_updated_at') THEN
    CREATE TRIGGER user_assessments_updated_at
    BEFORE UPDATE ON public.user_assessments
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
  END IF;
END; $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'user_exploration_updated_at') THEN
    CREATE TRIGGER user_exploration_updated_at
    BEFORE UPDATE ON public.user_exploration
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
  END IF;
END; $$;
