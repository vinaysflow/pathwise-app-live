-- SURGICAL MIGRATION - Keeps your 1,050 schools intact!
-- This adds missing columns and creates new tables without dropping schools
-- Safe to run even if some tables/columns already exist

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- STEP 1: ADD MISSING COLUMNS TO EXISTING SCHOOLS TABLE
-- ============================================================================
-- Only adds columns if they don't exist - won't break if already there

-- Add UUID id column if needed (most important for foreign keys)
DO $$
BEGIN
  -- Check if id column is text type, if so we need to handle differently
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'schools'
    AND column_name = 'id'
    AND data_type = 'text'
  ) THEN
    -- Add new uuid_id column
    ALTER TABLE schools ADD COLUMN IF NOT EXISTS uuid_id uuid DEFAULT uuid_generate_v4();
    -- Update it to be unique
    UPDATE schools SET uuid_id = uuid_generate_v4() WHERE uuid_id IS NULL;
    -- Make it the primary key
    ALTER TABLE schools DROP CONSTRAINT IF EXISTS schools_pkey;
    ALTER TABLE schools ADD PRIMARY KEY (uuid_id);
    -- Keep old id as reference
    ALTER TABLE schools RENAME COLUMN id TO old_id;
    ALTER TABLE schools RENAME COLUMN uuid_id TO id;
  END IF;
END $$;

-- Add matching algorithm columns
ALTER TABLE schools ADD COLUMN IF NOT EXISTS college_scorecard_id text;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS state_code text;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS type text;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS region text;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS urban_type text;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS setting text;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS size text;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS enrollment integer;

-- Add admissions data
ALTER TABLE schools ADD COLUMN IF NOT EXISTS yield_rate numeric;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS test_optional boolean DEFAULT false;

-- Add test score columns (rename if needed)
ALTER TABLE schools ADD COLUMN IF NOT EXISTS sat_25th integer;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS sat_75th integer;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS sat_25th_reading integer;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS sat_75th_reading integer;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS sat_25th_math integer;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS sat_75th_math integer;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS act_25th integer;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS act_75th integer;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS gpa_25 numeric;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS gpa_75 numeric;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS avg_gpa numeric DEFAULT 3.5;

-- Copy data from old columns if they exist
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'schools' AND column_name = 'sat_lower') THEN
    UPDATE schools SET sat_25th = sat_lower WHERE sat_25th IS NULL;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'schools' AND column_name = 'sat_upper') THEN
    UPDATE schools SET sat_75th = sat_upper WHERE sat_75th IS NULL;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'schools' AND column_name = 'act_lower') THEN
    UPDATE schools SET act_25th = act_lower WHERE act_25th IS NULL;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'schools' AND column_name = 'act_upper') THEN
    UPDATE schools SET act_75th = act_upper WHERE act_75th IS NULL;
  END IF;
END $$;

-- Add financial columns
ALTER TABLE schools ADD COLUMN IF NOT EXISTS tuition integer;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS tuition_in_state integer;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS tuition_out_of_state integer;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS total_cost_of_attendance integer;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS avg_net_price integer;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS average_net_price_by_income jsonb;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS need_blind_admissions boolean;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS merit_aid_available boolean;

-- Copy from old columns if they exist
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'schools' AND column_name = 'total_cost') THEN
    UPDATE schools SET total_cost_of_attendance = total_cost WHERE total_cost_of_attendance IS NULL;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'schools' AND column_name = 'room_and_board') THEN
    -- Calculate total cost if we have tuition + room_and_board
    UPDATE schools
    SET total_cost_of_attendance = tuition + room_and_board
    WHERE total_cost_of_attendance IS NULL
    AND tuition IS NOT NULL
    AND room_and_board IS NOT NULL;
  END IF;
END $$;

-- Add academic columns
ALTER TABLE schools ADD COLUMN IF NOT EXISTS strengths text[];
ALTER TABLE schools ADD COLUMN IF NOT EXISTS programs jsonb;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS student_faculty_ratio text;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS four_year_graduation_rate numeric;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS six_year_graduation_rate numeric;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS retention_rate numeric;

-- Add campus life columns
ALTER TABLE schools ADD COLUMN IF NOT EXISTS culture text[];
ALTER TABLE schools ADD COLUMN IF NOT EXISTS features text[];
ALTER TABLE schools ADD COLUMN IF NOT EXISTS percent_live_on_campus numeric;

-- Add links
ALTER TABLE schools ADD COLUMN IF NOT EXISTS tour text;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS net_price_calculator text;

-- Add outcomes
ALTER TABLE schools ADD COLUMN IF NOT EXISTS career_outcomes jsonb;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS demographics jsonb;

-- Add metadata
ALTER TABLE schools ADD COLUMN IF NOT EXISTS data_source text;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS data_completeness numeric;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS last_updated timestamp;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS created_at timestamp DEFAULT now();

-- Copy majors to programs if exists
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'schools' AND column_name = 'majors') THEN
    UPDATE schools SET programs = majors WHERE programs IS NULL;
  END IF;
END $$;

-- ============================================================================
-- STEP 2: CREATE USERS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.users (
  id uuid REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email text,
  full_name text,

  -- Profile info
  grade text,
  gpa numeric(3,2),
  sat_score integer,
  act_score integer,
  high_school text,
  graduation_year integer,

  -- Preferences
  location_preferences text[],
  school_size_preference text,
  setting_preference text,
  distance_preference text,

  -- Interests
  intended_majors text[],
  extracurriculars jsonb,
  academic_interests text,
  career_goals text,

  -- Compliance (COPPA/FERPA)
  age_verified boolean DEFAULT false,
  age_verified_date timestamp,
  grade_level text,
  consent_accepted boolean DEFAULT false,
  consent_date timestamp,

  -- Status
  profile_completed boolean DEFAULT false,
  profile_completed_at timestamp,

  -- Timestamps
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now()
);

-- ============================================================================
-- STEP 3: CREATE USER_SCHOOLS TABLE (saved schools)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_schools (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  school_id uuid REFERENCES public.schools(id) ON DELETE CASCADE NOT NULL,

  -- Match data
  match_score integer,
  match_breakdown jsonb,

  -- Categorization
  category text,

  -- User notes
  notes text,
  visited boolean DEFAULT false,
  visit_date date,
  interest_level text,

  -- Timestamps
  added_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now(),

  UNIQUE(user_id, school_id)
);

-- ============================================================================
-- STEP 4: CREATE SCHOLARSHIPS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.scholarships (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  name text NOT NULL,
  organization text,

  -- Award info
  amount_min integer,
  amount_max integer,
  renewable boolean DEFAULT false,
  renewable_years integer,

  -- Deadlines
  deadline date,
  application_opens date,

  -- Requirements
  eligibility_criteria jsonb,
  requirements jsonb,
  essay_required boolean DEFAULT false,

  -- Links
  application_url text,
  website text,

  -- Description
  description text,
  tags text[],

  -- Metadata
  created_at timestamp DEFAULT now(),
  last_updated timestamp
);

-- ============================================================================
-- STEP 5: CREATE USER_SCHOLARSHIPS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_scholarships (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  scholarship_id uuid REFERENCES public.scholarships(id) ON DELETE CASCADE NOT NULL,

  -- Match data
  match_score integer,
  eligible boolean,
  ineligible_reasons text[],

  -- Application status
  application_status text DEFAULT 'not_started',

  -- Tracking
  saved_at timestamp DEFAULT now(),
  applied_at timestamp,
  submitted_at timestamp,
  result_date timestamp,
  result_status text,
  amount_awarded integer,

  -- Notes
  notes text,

  UNIQUE(user_id, scholarship_id)
);

-- ============================================================================
-- STEP 6: CREATE REMAINING TABLES
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.user_applications (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  school_id uuid REFERENCES public.schools(id) ON DELETE CASCADE NOT NULL,
  application_type text,
  status text DEFAULT 'not_started',
  deadline date,
  submitted_date date,
  decision_date date,
  progress_percentage integer DEFAULT 0,
  common_app_complete boolean DEFAULT false,
  coalition_app_complete boolean DEFAULT false,
  supplemental_essays_complete boolean DEFAULT false,
  recommendations_complete boolean DEFAULT false,
  test_scores_sent boolean DEFAULT false,
  transcripts_sent boolean DEFAULT false,
  css_profile_complete boolean DEFAULT false,
  fafsa_complete boolean DEFAULT false,
  fee_paid boolean DEFAULT false,
  fee_waiver_applied boolean DEFAULT false,
  essay_prompts jsonb,
  required_recommendations integer DEFAULT 0,
  optional_recommendations integer DEFAULT 0,
  financial_aid_package jsonb,
  aid_amount_offered integer,
  net_cost integer,
  admitted boolean,
  decision_plan text,
  deposit_paid boolean DEFAULT false,
  deposit_deadline date,
  notes text,
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now(),
  UNIQUE(user_id, school_id)
);

CREATE TABLE IF NOT EXISTS public.user_essays (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  application_id uuid REFERENCES public.user_applications(id) ON DELETE CASCADE,
  essay_type text,
  prompt text NOT NULL,
  word_limit integer,
  content text,
  word_count integer DEFAULT 0,
  character_count integer DEFAULT 0,
  status text DEFAULT 'not_started',
  version integer DEFAULT 1,
  feedback jsonb,
  reviewed_by text[],
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now(),
  completed_at timestamp
);

CREATE TABLE IF NOT EXISTS public.user_recommendations (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  recommender_name text NOT NULL,
  recommender_email text NOT NULL,
  recommender_title text,
  recommender_relationship text,
  subject_taught text,
  schools text[],
  application_ids uuid[],
  status text DEFAULT 'not_requested',
  requested_date date,
  submitted_date date,
  deadline date,
  token text UNIQUE,
  notes text,
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_activities (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  activity_type text NOT NULL,
  activity_category text,
  description text,
  related_id uuid,
  metadata jsonb,
  created_at timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_financial_aid (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  parent_income integer,
  student_income integer,
  parent_assets integer,
  student_assets integer,
  family_size integer,
  siblings_in_college integer,
  efc integer,
  fafsa_completed boolean DEFAULT false,
  fafsa_submission_date date,
  css_profile_completed boolean DEFAULT false,
  css_profile_submission_date date,
  notes text,
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now(),
  UNIQUE(user_id)
);

CREATE TABLE IF NOT EXISTS public.user_test_scores (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  test_type text NOT NULL,
  test_date date,
  sat_reading integer,
  sat_math integer,
  sat_total integer,
  sat_essay_reading integer,
  sat_essay_analysis integer,
  sat_essay_writing integer,
  act_english integer,
  act_math integer,
  act_reading integer,
  act_science integer,
  act_composite integer,
  act_writing integer,
  subject text,
  score text,
  is_superscore boolean DEFAULT false,
  superscore_value integer,
  sent_to_schools text[],
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_milestones (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  description text,
  milestone_type text,
  category text,
  application_id uuid REFERENCES public.user_applications(id) ON DELETE CASCADE,
  school_id uuid REFERENCES public.schools(id) ON DELETE CASCADE,
  due_date date,
  reminder_date date,
  status text DEFAULT 'pending',
  completed_at timestamp,
  priority text DEFAULT 'medium',
  notes text,
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now()
);

-- ============================================================================
-- STEP 7: CREATE INDEXES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_user_schools_user ON public.user_schools(user_id);
CREATE INDEX IF NOT EXISTS idx_user_schools_school ON public.user_schools(school_id);
CREATE INDEX IF NOT EXISTS idx_user_scholarships_user ON public.user_scholarships(user_id);
CREATE INDEX IF NOT EXISTS idx_user_scholarships_scholarship ON public.user_scholarships(scholarship_id);
CREATE INDEX IF NOT EXISTS idx_user_applications_user ON public.user_applications(user_id);
CREATE INDEX IF NOT EXISTS idx_user_applications_school ON public.user_applications(school_id);
CREATE INDEX IF NOT EXISTS idx_user_essays_user ON public.user_essays(user_id);
CREATE INDEX IF NOT EXISTS idx_user_essays_application ON public.user_essays(application_id);
CREATE INDEX IF NOT EXISTS idx_user_recommendations_user ON public.user_recommendations(user_id);
CREATE INDEX IF NOT EXISTS idx_user_activities_user ON public.user_activities(user_id);
CREATE INDEX IF NOT EXISTS idx_user_milestones_user ON public.user_milestones(user_id);
CREATE INDEX IF NOT EXISTS idx_schools_name ON public.schools(name);
CREATE INDEX IF NOT EXISTS idx_schools_state ON public.schools(state);
CREATE INDEX IF NOT EXISTS idx_scholarships_deadline ON public.scholarships(deadline);
CREATE INDEX IF NOT EXISTS idx_user_applications_status ON public.user_applications(status);
CREATE INDEX IF NOT EXISTS idx_user_applications_deadline ON public.user_applications(deadline);

-- ============================================================================
-- STEP 8: ENABLE ROW LEVEL SECURITY
-- ============================================================================
ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scholarships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_scholarships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_essays ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_financial_aid ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_test_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_milestones ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- STEP 9: CREATE RLS POLICIES (only if they don't exist)
-- ============================================================================

-- Public read for schools
DO $$ BEGIN
  CREATE POLICY "Anyone can view schools" ON public.schools FOR SELECT TO public USING (true);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Users policies
DO $$ BEGIN
  CREATE POLICY "Users can view own profile" ON public.users FOR SELECT USING (auth.uid() = id);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Users can update own profile" ON public.users FOR UPDATE USING (auth.uid() = id);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Users can insert own profile" ON public.users FOR INSERT WITH CHECK (auth.uid() = id);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- User_schools policies
DO $$ BEGIN
  CREATE POLICY "Users can view own schools" ON public.user_schools FOR SELECT USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Users can insert own schools" ON public.user_schools FOR INSERT WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Users can update own schools" ON public.user_schools FOR UPDATE USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Users can delete own schools" ON public.user_schools FOR DELETE USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Public read for scholarships
DO $$ BEGIN
  CREATE POLICY "Anyone can view scholarships" ON public.scholarships FOR SELECT TO public USING (true);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- User_scholarships policies
DO $$ BEGIN
  CREATE POLICY "Users can view own scholarships" ON public.user_scholarships FOR SELECT USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Users can insert own scholarships" ON public.user_scholarships FOR INSERT WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Users can update own scholarships" ON public.user_scholarships FOR UPDATE USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Users can delete own scholarships" ON public.user_scholarships FOR DELETE USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Similar policies for other user tables (applications, essays, etc.)
-- Using same pattern - only create if doesn't exist

DO $$ BEGIN CREATE POLICY "Users can view own applications" ON public.user_applications FOR SELECT USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "Users can insert own applications" ON public.user_applications FOR INSERT WITH CHECK (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "Users can update own applications" ON public.user_applications FOR UPDATE USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "Users can delete own applications" ON public.user_applications FOR DELETE USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE POLICY "Users can view own essays" ON public.user_essays FOR SELECT USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "Users can insert own essays" ON public.user_essays FOR INSERT WITH CHECK (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "Users can update own essays" ON public.user_essays FOR UPDATE USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "Users can delete own essays" ON public.user_essays FOR DELETE USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE POLICY "Users can view own recommendations" ON public.user_recommendations FOR SELECT USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "Users can insert own recommendations" ON public.user_recommendations FOR INSERT WITH CHECK (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "Users can update own recommendations" ON public.user_recommendations FOR UPDATE USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "Users can delete own recommendations" ON public.user_recommendations FOR DELETE USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE POLICY "Users can view own activities" ON public.user_activities FOR SELECT USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "Users can insert own activities" ON public.user_activities FOR INSERT WITH CHECK (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE POLICY "Users can view own financial aid" ON public.user_financial_aid FOR SELECT USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "Users can insert own financial aid" ON public.user_financial_aid FOR INSERT WITH CHECK (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "Users can update own financial aid" ON public.user_financial_aid FOR UPDATE USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE POLICY "Users can view own test scores" ON public.user_test_scores FOR SELECT USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "Users can insert own test scores" ON public.user_test_scores FOR INSERT WITH CHECK (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "Users can update own test scores" ON public.user_test_scores FOR UPDATE USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "Users can delete own test scores" ON public.user_test_scores FOR DELETE USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE POLICY "Users can view own milestones" ON public.user_milestones FOR SELECT USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "Users can insert own milestones" ON public.user_milestones FOR INSERT WITH CHECK (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "Users can update own milestones" ON public.user_milestones FOR UPDATE USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "Users can delete own milestones" ON public.user_milestones FOR DELETE USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============================================================================
-- STEP 10: SEED 5 SCHOLARSHIPS
-- ============================================================================
INSERT INTO public.scholarships (name, organization, amount_min, amount_max, deadline, eligibility_criteria, description, essay_required) VALUES
('Gates Scholarship', 'Gates Foundation', 20000, 100000, '2025-09-15', '{"gpa_min": 3.3, "majors": ["STEM", "Education", "Health Sciences"], "demographics": ["minority"]}', 'Full scholarship for high-achieving minority students pursuing STEM, education, or health sciences.', true),
('Coca-Cola Scholars', 'Coca-Cola Foundation', 20000, 20000, '2025-10-31', '{"gpa_min": 3.0, "leadership": true}', 'Merit-based scholarship for students demonstrating leadership and academic achievement.', true),
('Dell Scholars', 'Dell Foundation', 20000, 20000, '2025-12-01', '{"gpa_min": 2.4, "financial_need": true}', 'For students with financial need who demonstrate determination to succeed.', true),
('QuestBridge National College Match', 'QuestBridge', 0, 200000, '2025-09-27', '{"income_max": 65000, "gpa_min": 3.5}', 'Full four-year scholarships to top colleges for high-achieving low-income students.', true),
('Jack Kent Cooke Foundation', 'Jack Kent Cooke Foundation', 40000, 40000, '2025-11-15', '{"gpa_min": 3.5, "income_max": 95000}', 'For high-achieving students with financial need.', true)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- SUCCESS!
-- ============================================================================
-- Your 1,050 schools are intact with new columns added
-- All user tables created
-- 5 scholarships seeded
-- RLS enabled and secured
-- Ready for Phase B testing!
