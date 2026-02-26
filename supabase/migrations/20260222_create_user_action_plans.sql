-- user_action_plans table
-- Stores generated action plans driven by assessment results.
-- One active plan per user at a time (updated, not appended).
CREATE TABLE IF NOT EXISTS public.user_action_plans (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  grade TEXT NOT NULL,
  -- Plan metadata
  plan_title TEXT NOT NULL DEFAULT 'Your College Readiness Plan',
  plan_summary TEXT NOT NULL DEFAULT '',
  -- Structured action items (array of objects)
  priority_actions JSONB NOT NULL DEFAULT '[]',
  -- priority_actions shape:
  -- [{ id: string, title: string, description: string,
  --    category: 'academic' | 'test_prep' | 'activities' | 'essays' | 'applications',
  --    urgency: 'this_week' | 'this_month' | 'this_semester',
  --    completed: boolean }]
  -- Score snapshot that drove this plan
  source_assessment_id UUID REFERENCES public.user_assessments(id),
  overall_score NUMERIC(5,2),
  -- Plan state
  plan_version INT NOT NULL DEFAULT 1,
  last_generated_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_action_plans_user_id
  ON public.user_action_plans(user_id);

ALTER TABLE public.user_action_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own action plan"
  ON public.user_action_plans FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- updated_at trigger (reuses function from Phase 2 P5 migration)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'user_action_plans_updated_at') THEN
    CREATE TRIGGER user_action_plans_updated_at
    BEFORE UPDATE ON public.user_action_plans
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
  END IF;
END; $$;
