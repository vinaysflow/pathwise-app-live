-- ============================================================================
-- COMPREHENSIVE SCHEMA ALIGNMENT MIGRATION
-- ============================================================================
-- Date: 2026-02-13
-- Purpose: Align Supabase schema with all application code capabilities.
--
-- This migration covers:
--   SECTION 1: users table - new columns (assessment, profile, counselor)
--   SECTION 2: user_applications - missing columns
--   SECTION 3: college_lists - new table (replaces user_schools workflow)
--   SECTION 4: list_schools - new table (schools within college lists)
--   SECTION 5: list_preferences - new table
--   SECTION 6: school_comparisons - new table
--   SECTION 7: school_impressions - new table (ML training data)
--   SECTION 8: user_settings - new table
--   SECTION 9: activity_log - new table
--   SECTION 10: financial_profiles - new table
--   SECTION 11: financial_aid_packages - new table
--   SECTION 12: financial_documents - new table
--   SECTION 13: financial_deadlines - new table
--   SECTION 14: scholarship_applications - new table
--   SECTION 15: essays - new table (counselor-facing essay view)
--   SECTION 16: beta_signups - new table (if not exists)
--   SECTION 17: notifications - new table (if legacy migration was not run)
--
-- Safe to run on live: uses IF NOT EXISTS / ADD COLUMN IF NOT EXISTS everywhere.
-- Idempotent: can be re-run without side effects.
-- ============================================================================


-- ============================================================================
-- SECTION 1: public.users - Add missing columns
-- ============================================================================
-- 1a. Assessment persistence (Prompt 9: persist assessment results to Supabase)
-- Written by: UnderclassmenExplorePage.jsx → handleAssessmentComplete
-- ============================================================================

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS assessment_results JSONB DEFAULT NULL;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS last_assessment_at TIMESTAMPTZ DEFAULT NULL;

COMMENT ON COLUMN public.users.assessment_results
  IS 'MicroAssessment results for underclassmen (grades 9-11). Schema managed by MicroAssessmentService.';

COMMENT ON COLUMN public.users.last_assessment_at
  IS 'Timestamp of last completed micro-assessment.';

-- 1b. Profile fields read by ContextAssemblerService.fetchProfile()
-- These columns are read via select('*') — writes come from QuickProfilePage
-- and other profile forms. If missing, PostgREST silently returns NULL.

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS country TEXT;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS major_interests JSONB;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS intended_major TEXT;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS international_status TEXT;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS is_international BOOLEAN;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS education_system TEXT;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS disability_status TEXT;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS iep_active BOOLEAN;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS accommodations JSONB;

-- 1c. Test score variants (code checks sat_score || sat_range || sat)
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS sat_range JSONB;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS act_range JSONB;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS sat TEXT;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS act TEXT;

-- 1d. Activity timestamp for behavioral signals
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMPTZ;


-- ============================================================================
-- SECTION 2: public.user_applications — Add missing columns
-- ============================================================================
-- Written by: ApplicationsService.create(), UnderclassmenExplorePage.jsx
-- The initial schema created the table but lacked these columns.
-- ============================================================================

ALTER TABLE public.user_applications
  ADD COLUMN IF NOT EXISTS school_name TEXT;

ALTER TABLE public.user_applications
  ADD COLUMN IF NOT EXISTS category TEXT;

ALTER TABLE public.user_applications
  ADD COLUMN IF NOT EXISTS admission_probability NUMERIC;

COMMENT ON COLUMN public.user_applications.school_name
  IS 'Denormalized school name for fast reads without join.';

COMMENT ON COLUMN public.user_applications.category
  IS 'Portfolio balance category: reach, match, safety, target.';

COMMENT ON COLUMN public.user_applications.admission_probability
  IS 'Calculated admission probability 0-100.';


-- ============================================================================
-- SECTION 3: college_lists — User-created college lists
-- ============================================================================
-- Used by: CollegeListsService.ts
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.college_lists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  list_type TEXT DEFAULT 'custom',
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_college_lists_user_id ON public.college_lists(user_id);

ALTER TABLE public.college_lists ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Users can view own college lists"
    ON public.college_lists FOR SELECT
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can insert own college lists"
    ON public.college_lists FOR INSERT
    WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can update own college lists"
    ON public.college_lists FOR UPDATE
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can delete own college lists"
    ON public.college_lists FOR DELETE
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;


-- ============================================================================
-- SECTION 4: list_schools — Schools within college lists
-- ============================================================================
-- Used by: SchoolService.ts, CollegeListsService.ts, ContextAssemblerService.ts
-- This is the evolved version of user_schools with list-based organization
-- and smart matching fields.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.list_schools (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  list_id UUID REFERENCES public.college_lists(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  school_id UUID REFERENCES public.schools(id) ON DELETE SET NULL,
  school_name TEXT NOT NULL,

  -- Categorization & status
  category TEXT,                          -- reach, match, safety, target
  application_status TEXT DEFAULT 'not_started',
  status TEXT DEFAULT 'active',
  priority INTEGER DEFAULT 0,
  interest_level TEXT,                    -- high, medium, low

  -- Smart matching data (written by matching algorithm)
  fit_score NUMERIC,
  dimension_scores JSONB,                 -- {academic: 85, financial: 70, ...}
  deal_breakers JSONB,                    -- [{dimension, reason, severity}]
  smart_explanation TEXT,
  median_earnings_10yr INTEGER,

  -- Deadlines
  deadline DATE,
  deadline_type TEXT,                     -- early_decision, early_action, regular, rolling
  decision_date DATE,

  -- User metadata
  notes TEXT,
  tags TEXT[],

  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_list_schools_user_id ON public.list_schools(user_id);
CREATE INDEX IF NOT EXISTS idx_list_schools_list_id ON public.list_schools(list_id);
CREATE INDEX IF NOT EXISTS idx_list_schools_school_id ON public.list_schools(school_id);

ALTER TABLE public.list_schools ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Users can view own list schools"
    ON public.list_schools FOR SELECT
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can insert own list schools"
    ON public.list_schools FOR INSERT
    WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can update own list schools"
    ON public.list_schools FOR UPDATE
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can delete own list schools"
    ON public.list_schools FOR DELETE
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;


-- ============================================================================
-- SECTION 5: list_preferences — User preferences for college lists
-- ============================================================================
-- Used by: CollegeListsService.ts
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.list_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  default_reach_threshold NUMERIC,
  default_match_threshold NUMERIC,
  default_safety_threshold NUMERIC,
  auto_categorize BOOLEAN DEFAULT true,
  show_stats BOOLEAN DEFAULT true,
  preferred_list_view TEXT DEFAULT 'grid',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.list_preferences ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Users can view own list preferences"
    ON public.list_preferences FOR SELECT
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can insert own list preferences"
    ON public.list_preferences FOR INSERT
    WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can update own list preferences"
    ON public.list_preferences FOR UPDATE
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;


-- ============================================================================
-- SECTION 6: school_comparisons — Side-by-side school comparisons
-- ============================================================================
-- Used by: CollegeListsService.ts
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.school_comparisons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  comparison_name TEXT,
  school_ids UUID[],
  comparison_criteria JSONB,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_school_comparisons_user_id ON public.school_comparisons(user_id);

ALTER TABLE public.school_comparisons ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Users can view own comparisons"
    ON public.school_comparisons FOR SELECT
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can insert own comparisons"
    ON public.school_comparisons FOR INSERT
    WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can delete own comparisons"
    ON public.school_comparisons FOR DELETE
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;


-- ============================================================================
-- SECTION 7: school_impressions — ML training data for school interactions
-- ============================================================================
-- Used by: useSchoolImpression.ts
-- Records every school detail view & add-to-list action for ML model training.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.school_impressions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  school_id UUID REFERENCES public.schools(id) ON DELETE SET NULL,
  school_name TEXT,
  match_score INTEGER,
  classification TEXT,
  admission_probability NUMERIC,
  dwell_time_seconds INTEGER DEFAULT 0,
  interaction_type TEXT NOT NULL,         -- detail_view, added, removed, compared
  source TEXT,                            -- search, recommendation, list, etc.
  position INTEGER,                       -- position in list when viewed
  session_id TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_school_impressions_user_id ON public.school_impressions(user_id);
CREATE INDEX IF NOT EXISTS idx_school_impressions_school_id ON public.school_impressions(school_id);
CREATE INDEX IF NOT EXISTS idx_school_impressions_created_at ON public.school_impressions(created_at DESC);

ALTER TABLE public.school_impressions ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Users can view own impressions"
    ON public.school_impressions FOR SELECT
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can insert own impressions"
    ON public.school_impressions FOR INSERT
    WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;


-- ============================================================================
-- SECTION 8: user_settings — User preferences & display settings
-- ============================================================================
-- Used by: SettingsService.ts
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.user_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Display
  theme TEXT DEFAULT 'system',
  language TEXT DEFAULT 'en',
  timezone TEXT DEFAULT 'America/Los_Angeles',
  date_format TEXT DEFAULT 'MM/DD/YYYY',

  -- Notifications
  email_notifications BOOLEAN DEFAULT true,
  push_notifications BOOLEAN DEFAULT false,
  sms_notifications BOOLEAN DEFAULT false,
  deadline_reminders BOOLEAN DEFAULT true,
  reminder_days_before INTEGER DEFAULT 7,
  weekly_digest BOOLEAN DEFAULT true,

  -- Privacy
  profile_visibility TEXT DEFAULT 'private',
  show_test_scores BOOLEAN DEFAULT false,
  show_gpa BOOLEAN DEFAULT false,

  -- Workflow
  auto_save BOOLEAN DEFAULT true,
  auto_save_interval INTEGER DEFAULT 30,
  default_application_type TEXT DEFAULT 'regular_decision',

  -- Dashboard
  dashboard_widgets JSONB DEFAULT '[]'::jsonb,
  show_recommendations BOOLEAN DEFAULT true,
  show_deadlines BOOLEAN DEFAULT true,
  show_progress BOOLEAN DEFAULT true,

  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Users can view own settings"
    ON public.user_settings FOR SELECT
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can insert own settings"
    ON public.user_settings FOR INSERT
    WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can update own settings"
    ON public.user_settings FOR UPDATE
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;


-- ============================================================================
-- SECTION 9: activity_log — Detailed user activity audit trail
-- ============================================================================
-- Used by: SettingsService.ts (separate from user_activities which is simpler)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  metadata JSONB,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activity_log_user_id ON public.activity_log(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_log_created_at ON public.activity_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_log_entity_type ON public.activity_log(user_id, entity_type);

ALTER TABLE public.activity_log ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Users can view own activity log"
    ON public.activity_log FOR SELECT
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can insert own activity log"
    ON public.activity_log FOR INSERT
    WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can delete own activity log"
    ON public.activity_log FOR DELETE
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;


-- ============================================================================
-- SECTION 10: financial_profiles — Detailed financial profile
-- ============================================================================
-- Used by: FinancialAidService.ts
-- Note: This is separate from the simpler user_financial_aid table in the
-- initial schema. This one stores FAFSA/CSS workflow state.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.financial_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  annual_income INTEGER,
  household_size INTEGER,
  num_in_college INTEGER,
  assets INTEGER,
  parent_assets INTEGER,
  calculated_efc INTEGER,
  fafsa_status TEXT DEFAULT 'not_started',
  fafsa_submitted_date DATE,
  css_status TEXT DEFAULT 'not_started',
  css_submitted_date DATE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.financial_profiles ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Users can view own financial profile"
    ON public.financial_profiles FOR SELECT
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can insert own financial profile"
    ON public.financial_profiles FOR INSERT
    WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can update own financial profile"
    ON public.financial_profiles FOR UPDATE
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;


-- ============================================================================
-- SECTION 11: financial_aid_packages — Per-school aid packages
-- ============================================================================
-- Used by: FinancialAidService.ts
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.financial_aid_packages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  school_id UUID REFERENCES public.schools(id) ON DELETE SET NULL,
  total_aid INTEGER,
  grants INTEGER,
  scholarships INTEGER,
  work_study INTEGER,
  loans INTEGER,
  net_price INTEGER,
  accepted BOOLEAN,
  package_date DATE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_financial_aid_packages_user ON public.financial_aid_packages(user_id);

ALTER TABLE public.financial_aid_packages ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Users can view own aid packages"
    ON public.financial_aid_packages FOR SELECT
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can insert own aid packages"
    ON public.financial_aid_packages FOR INSERT
    WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can update own aid packages"
    ON public.financial_aid_packages FOR UPDATE
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can delete own aid packages"
    ON public.financial_aid_packages FOR DELETE
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;


-- ============================================================================
-- SECTION 12: financial_documents — Uploaded financial documents
-- ============================================================================
-- Used by: FinancialAidService.ts
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.financial_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  document_type TEXT NOT NULL,
  document_name TEXT NOT NULL,
  file_url TEXT,
  file_size INTEGER,
  status TEXT DEFAULT 'uploaded',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_financial_documents_user ON public.financial_documents(user_id);

ALTER TABLE public.financial_documents ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Users can view own financial documents"
    ON public.financial_documents FOR SELECT
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can insert own financial documents"
    ON public.financial_documents FOR INSERT
    WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;


-- ============================================================================
-- SECTION 13: financial_deadlines — Financial aid deadlines per school
-- ============================================================================
-- Used by: FinancialAidService.ts
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.financial_deadlines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  school_id UUID REFERENCES public.schools(id) ON DELETE SET NULL,
  deadline_type TEXT NOT NULL,            -- fafsa, css_profile, institutional, etc.
  deadline_date DATE NOT NULL,
  completed BOOLEAN DEFAULT false,
  completed_date DATE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_financial_deadlines_user ON public.financial_deadlines(user_id);

ALTER TABLE public.financial_deadlines ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Users can view own financial deadlines"
    ON public.financial_deadlines FOR SELECT
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can insert own financial deadlines"
    ON public.financial_deadlines FOR INSERT
    WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can update own financial deadlines"
    ON public.financial_deadlines FOR UPDATE
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;


-- ============================================================================
-- SECTION 14: scholarship_applications — Scholarship tracking
-- ============================================================================
-- Used by: ContextAssemblerService.fetchScholarshipContext()
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.scholarship_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scholarship_id UUID REFERENCES public.scholarships(id) ON DELETE SET NULL,
  scholarship_name TEXT NOT NULL,
  amount INTEGER,
  deadline DATE,
  match_score NUMERIC,
  status TEXT DEFAULT 'identified',       -- identified, in_progress, submitted, awarded, denied
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_scholarship_applications_user ON public.scholarship_applications(user_id);
CREATE INDEX IF NOT EXISTS idx_scholarship_applications_match ON public.scholarship_applications(match_score DESC);

ALTER TABLE public.scholarship_applications ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Users can view own scholarship applications"
    ON public.scholarship_applications FOR SELECT
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can insert own scholarship applications"
    ON public.scholarship_applications FOR INSERT
    WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can update own scholarship applications"
    ON public.scholarship_applications FOR UPDATE
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can delete own scholarship applications"
    ON public.scholarship_applications FOR DELETE
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;


-- ============================================================================
-- SECTION 15: essays — Counselor-facing essay view
-- ============================================================================
-- Used by: ContextAssemblerService.fetchEssaysInProgress()
-- Note: ContextAssemblerService queries .from('essays') (not 'user_essays').
-- The 'essays' table includes school_name for denormalized AI context queries.
-- If you prefer to keep only user_essays, create this as a VIEW instead.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.essays (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  application_id UUID REFERENCES public.user_applications(id) ON DELETE SET NULL,
  school_name TEXT,
  essay_type TEXT,
  prompt TEXT,
  content TEXT,
  word_count INTEGER DEFAULT 0,
  status TEXT DEFAULT 'draft',            -- draft, in_progress, writing, revising, complete
  version INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_essays_user_id ON public.essays(user_id);
CREATE INDEX IF NOT EXISTS idx_essays_status ON public.essays(user_id, status);
CREATE INDEX IF NOT EXISTS idx_essays_updated ON public.essays(updated_at DESC);

ALTER TABLE public.essays ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Users can view own essays"
    ON public.essays FOR SELECT
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can insert own essays"
    ON public.essays FOR INSERT
    WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can update own essays"
    ON public.essays FOR UPDATE
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can delete own essays"
    ON public.essays FOR DELETE
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;


-- ============================================================================
-- SECTION 16: beta_signups — Email capture for beta program
-- ============================================================================
-- Used by: EmailCaptureModal.jsx
-- The RLS fix migration (20260129000300) references this table.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.beta_signups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  role TEXT,
  source TEXT,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.beta_signups ENABLE ROW LEVEL SECURITY;

-- Policies are handled by 20260129000300_fix_beta_signups_rls.sql


-- ============================================================================
-- SECTION 17: notifications — In-app notification system
-- ============================================================================
-- Used by: NotificationsService.ts
-- Note: This may already exist if the legacy migration was run.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  priority TEXT DEFAULT 'normal',
  read BOOLEAN DEFAULT false,
  read_at TIMESTAMPTZ,
  sent_via TEXT[] DEFAULT '{}',
  link TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON public.notifications(user_id, read) WHERE read = false;

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Users can view own notifications v2"
    ON public.notifications FOR SELECT
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can insert own notifications v2"
    ON public.notifications FOR INSERT
    WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can update own notifications v2"
    ON public.notifications FOR UPDATE
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can delete own notifications v2"
    ON public.notifications FOR DELETE
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;


-- ============================================================================
-- SECTION 18: schools table — Add missing columns for matching
-- ============================================================================
-- Used by: FinancialAidPage.jsx (in_state_tuition, out_of_state_tuition
-- already exist as tuition_in_state / tuition_out_of_state, but the REST
-- query uses these names — PostgREST will select NULL for non-existent cols)
-- ============================================================================

ALTER TABLE public.schools
  ADD COLUMN IF NOT EXISTS in_state_tuition INTEGER;

ALTER TABLE public.schools
  ADD COLUMN IF NOT EXISTS out_of_state_tuition INTEGER;

ALTER TABLE public.schools
  ADD COLUMN IF NOT EXISTS average_net_price_by_income JSONB;

ALTER TABLE public.schools
  ADD COLUMN IF NOT EXISTS room_and_board INTEGER;

-- Note: tuition_in_state and tuition_out_of_state already exist from initial schema.
-- in_state_tuition and out_of_state_tuition are alternate names used by FinancialAidPage.
-- You may want to populate them: UPDATE schools SET in_state_tuition = tuition_in_state;


-- ============================================================================
-- SECTION 19: Updated_at triggers for new tables
-- ============================================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to all new tables that have updated_at
DO $$ BEGIN
  CREATE TRIGGER set_college_lists_updated_at BEFORE UPDATE ON public.college_lists
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TRIGGER set_list_schools_updated_at BEFORE UPDATE ON public.list_schools
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TRIGGER set_user_settings_updated_at BEFORE UPDATE ON public.user_settings
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TRIGGER set_financial_profiles_updated_at BEFORE UPDATE ON public.financial_profiles
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TRIGGER set_financial_aid_packages_updated_at BEFORE UPDATE ON public.financial_aid_packages
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TRIGGER set_essays_updated_at BEFORE UPDATE ON public.essays
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TRIGGER set_scholarship_applications_updated_at BEFORE UPDATE ON public.scholarship_applications
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TRIGGER set_list_preferences_updated_at BEFORE UPDATE ON public.list_preferences
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;


-- ============================================================================
-- DONE
-- ============================================================================
-- Run this in Supabase Dashboard → SQL Editor.
-- All statements are idempotent (IF NOT EXISTS / IF NOT EXISTS).
-- After running, verify with:
--   SELECT table_name FROM information_schema.tables
--   WHERE table_schema = 'public' ORDER BY table_name;
-- ============================================================================
