-- PathWise Database Schema
-- Complete database structure for college application tracking
-- Run this in Supabase Dashboard → SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- USERS TABLE (extends Supabase auth.users)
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
-- SCHOOLS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.schools (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  college_scorecard_id text UNIQUE,
  name text NOT NULL,
  city text,
  state text,
  state_code text,
  type text,
  region text,
  urban_type text,
  setting text,
  size text,
  enrollment integer,

  -- Admissions
  acceptance_rate numeric,
  yield_rate numeric,
  test_optional boolean DEFAULT false,

  -- Test Scores
  sat_25th integer,
  sat_75th integer,
  sat_25th_reading integer,
  sat_75th_reading integer,
  sat_25th_math integer,
  sat_75th_math integer,
  act_25th integer,
  act_75th integer,
  gpa_25 numeric,
  gpa_75 numeric,
  avg_gpa numeric DEFAULT 3.5,

  -- Financial
  tuition integer,
  tuition_in_state integer,
  tuition_out_of_state integer,
  total_cost_of_attendance integer,
  avg_net_price integer,
  average_net_price_by_income jsonb,
  need_blind_admissions boolean,
  merit_aid_available boolean,

  -- Academic
  ranking integer,
  strengths text[],
  programs jsonb,
  student_faculty_ratio text,
  four_year_graduation_rate numeric,
  six_year_graduation_rate numeric,
  retention_rate numeric,

  -- Campus Life
  culture text[],
  features text[],
  percent_live_on_campus numeric,

  -- Links
  website text,
  tour text,
  net_price_calculator text,

  -- Outcomes
  career_outcomes jsonb,
  demographics jsonb,

  -- Metadata
  data_source text,
  data_completeness numeric,
  last_updated timestamp,
  created_at timestamp DEFAULT now()
);

-- ============================================================================
-- USER_SCHOOLS TABLE (saved schools list)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_schools (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  school_id uuid REFERENCES public.schools(id) ON DELETE CASCADE NOT NULL,

  -- Match data
  match_score integer,
  match_breakdown jsonb, -- Store individual dimension scores

  -- Categorization
  category text, -- 'safety', 'target', 'reach'

  -- User notes
  notes text,
  visited boolean DEFAULT false,
  visit_date date,

  -- Interest tracking
  interest_level text, -- 'high', 'medium', 'low'

  -- Timestamps
  added_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now(),

  UNIQUE(user_id, school_id)
);

-- ============================================================================
-- SCHOLARSHIPS TABLE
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
-- USER_SCHOLARSHIPS TABLE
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
  application_status text DEFAULT 'not_started', -- 'not_started', 'in_progress', 'submitted', 'awarded', 'denied'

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
-- USER_APPLICATIONS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_applications (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  school_id uuid REFERENCES public.schools(id) ON DELETE CASCADE NOT NULL,

  -- Application info
  application_type text, -- 'early_decision', 'early_action', 'regular_decision', 'rolling'
  status text DEFAULT 'not_started', -- 'not_started', 'in_progress', 'submitted', 'accepted', 'deferred', 'waitlisted', 'rejected'
  deadline date,
  submitted_date date,
  decision_date date,

  -- Progress tracking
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

  -- Documents
  essay_prompts jsonb,
  required_recommendations integer DEFAULT 0,
  optional_recommendations integer DEFAULT 0,

  -- Financial aid
  financial_aid_package jsonb,
  aid_amount_offered integer,
  net_cost integer,

  -- Decision
  admitted boolean,
  decision_plan text, -- 'attending', 'considering', 'declined'
  deposit_paid boolean DEFAULT false,
  deposit_deadline date,

  -- Notes
  notes text,

  -- Timestamps
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now(),

  UNIQUE(user_id, school_id)
);

-- ============================================================================
-- USER_ESSAYS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_essays (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  application_id uuid REFERENCES public.user_applications(id) ON DELETE CASCADE,

  -- Essay details
  essay_type text, -- 'personal_statement', 'supplemental', 'why_school', 'why_major', etc.
  prompt text NOT NULL,
  word_limit integer,

  -- Content
  content text,
  word_count integer DEFAULT 0,
  character_count integer DEFAULT 0,

  -- Status
  status text DEFAULT 'not_started', -- 'not_started', 'draft', 'revising', 'complete'
  version integer DEFAULT 1,

  -- Feedback
  feedback jsonb,
  reviewed_by text[],

  -- Timestamps
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now(),
  completed_at timestamp
);

-- ============================================================================
-- USER_RECOMMENDATIONS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_recommendations (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,

  -- Recommender info
  recommender_name text NOT NULL,
  recommender_email text NOT NULL,
  recommender_title text,
  recommender_relationship text, -- 'teacher', 'counselor', 'coach', etc.
  subject_taught text,

  -- Schools using this recommendation
  schools text[],
  application_ids uuid[],

  -- Status
  status text DEFAULT 'not_requested', -- 'not_requested', 'requested', 'submitted', 'sent'
  requested_date date,
  submitted_date date,
  deadline date,

  -- Tracking token for recommender portal (future feature)
  token text UNIQUE,

  -- Notes
  notes text,

  -- Timestamps
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now()
);

-- ============================================================================
-- USER_ACTIVITIES TABLE (activity log)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_activities (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,

  -- Activity details
  activity_type text NOT NULL, -- 'school_added', 'scholarship_saved', 'essay_completed', etc.
  activity_category text, -- 'schools', 'scholarships', 'applications', 'essays'
  description text,

  -- Related entities
  related_id uuid,
  metadata jsonb,

  -- Timestamp
  created_at timestamp DEFAULT now()
);

-- ============================================================================
-- USER_FINANCIAL_AID TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_financial_aid (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,

  -- Family finances
  parent_income integer,
  student_income integer,
  parent_assets integer,
  student_assets integer,
  family_size integer,
  siblings_in_college integer,

  -- Calculated
  efc integer, -- Expected Family Contribution

  -- Status
  fafsa_completed boolean DEFAULT false,
  fafsa_submission_date date,
  css_profile_completed boolean DEFAULT false,
  css_profile_submission_date date,

  -- Notes
  notes text,

  -- Timestamps
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now(),

  UNIQUE(user_id)
);

-- ============================================================================
-- USER_TEST_SCORES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_test_scores (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,

  -- Test info
  test_type text NOT NULL, -- 'SAT', 'ACT', 'SAT_SUBJECT', 'AP', 'IB'
  test_date date,

  -- SAT scores
  sat_reading integer,
  sat_math integer,
  sat_total integer,
  sat_essay_reading integer,
  sat_essay_analysis integer,
  sat_essay_writing integer,

  -- ACT scores
  act_english integer,
  act_math integer,
  act_reading integer,
  act_science integer,
  act_composite integer,
  act_writing integer,

  -- Subject test / AP / IB
  subject text,
  score text,

  -- Superscoring
  is_superscore boolean DEFAULT false,
  superscore_value integer,

  -- Sent to schools
  sent_to_schools text[],

  -- Timestamps
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now()
);

-- ============================================================================
-- MILESTONES TABLE (deadlines and tasks)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_milestones (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,

  -- Milestone details
  title text NOT NULL,
  description text,
  milestone_type text, -- 'deadline', 'task', 'reminder'
  category text, -- 'application', 'essay', 'test', 'financial_aid', 'general'

  -- Related entities
  application_id uuid REFERENCES public.user_applications(id) ON DELETE CASCADE,
  school_id uuid REFERENCES public.schools(id) ON DELETE CASCADE,

  -- Dates
  due_date date,
  reminder_date date,

  -- Status
  status text DEFAULT 'pending', -- 'pending', 'in_progress', 'completed', 'overdue'
  completed_at timestamp,

  -- Priority
  priority text DEFAULT 'medium', -- 'low', 'medium', 'high', 'critical'

  -- Notes
  notes text,

  -- Timestamps
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now()
);

-- ============================================================================
-- INDEXES for performance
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
-- ENABLE ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_scholarships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_essays ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_financial_aid ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_test_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_milestones ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- RLS POLICIES - Users can only access their own data
-- ============================================================================

-- Users table policies
CREATE POLICY "Users can view own profile" ON public.users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.users
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON public.users
  FOR INSERT WITH CHECK (auth.uid() = id);

-- User_schools policies
CREATE POLICY "Users can view own schools" ON public.user_schools
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own schools" ON public.user_schools
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own schools" ON public.user_schools
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own schools" ON public.user_schools
  FOR DELETE USING (auth.uid() = user_id);

-- User_scholarships policies
CREATE POLICY "Users can view own scholarships" ON public.user_scholarships
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own scholarships" ON public.user_scholarships
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own scholarships" ON public.user_scholarships
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own scholarships" ON public.user_scholarships
  FOR DELETE USING (auth.uid() = user_id);

-- User_applications policies
CREATE POLICY "Users can view own applications" ON public.user_applications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own applications" ON public.user_applications
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own applications" ON public.user_applications
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own applications" ON public.user_applications
  FOR DELETE USING (auth.uid() = user_id);

-- User_essays policies
CREATE POLICY "Users can view own essays" ON public.user_essays
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own essays" ON public.user_essays
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own essays" ON public.user_essays
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own essays" ON public.user_essays
  FOR DELETE USING (auth.uid() = user_id);

-- User_recommendations policies
CREATE POLICY "Users can view own recommendations" ON public.user_recommendations
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own recommendations" ON public.user_recommendations
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own recommendations" ON public.user_recommendations
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own recommendations" ON public.user_recommendations
  FOR DELETE USING (auth.uid() = user_id);

-- User_activities policies
CREATE POLICY "Users can view own activities" ON public.user_activities
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own activities" ON public.user_activities
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- User_financial_aid policies
CREATE POLICY "Users can view own financial aid" ON public.user_financial_aid
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own financial aid" ON public.user_financial_aid
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own financial aid" ON public.user_financial_aid
  FOR UPDATE USING (auth.uid() = user_id);

-- User_test_scores policies
CREATE POLICY "Users can view own test scores" ON public.user_test_scores
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own test scores" ON public.user_test_scores
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own test scores" ON public.user_test_scores
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own test scores" ON public.user_test_scores
  FOR DELETE USING (auth.uid() = user_id);

-- User_milestones policies
CREATE POLICY "Users can view own milestones" ON public.user_milestones
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own milestones" ON public.user_milestones
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own milestones" ON public.user_milestones
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own milestones" ON public.user_milestones
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================================================
-- PUBLIC READ POLICIES - Schools and Scholarships
-- ============================================================================
ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scholarships ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view schools" ON public.schools
  FOR SELECT TO public USING (true);

CREATE POLICY "Anyone can view scholarships" ON public.scholarships
  FOR SELECT TO public USING (true);

-- ============================================================================
-- SEED DATA - Sample Schools
-- ============================================================================
INSERT INTO public.schools (name, city, state, state_code, type, enrollment, acceptance_rate, tuition_in_state, tuition_out_of_state, avg_net_price, sat_25th, sat_75th, act_25th, act_75th, gpa_25, gpa_75, size, setting) VALUES
('Stanford University', 'Stanford', 'California', 'CA', 'private', 17000, 0.04, 58416, 58416, 18000, 1470, 1570, 33, 35, 3.9, 4.0, 'medium', 'suburban'),
('MIT', 'Cambridge', 'Massachusetts', 'MA', 'private', 11500, 0.04, 57986, 57986, 20000, 1510, 1570, 34, 36, 3.9, 4.0, 'small', 'urban'),
('Harvard University', 'Cambridge', 'Massachusetts', 'MA', 'private', 23000, 0.03, 57261, 57261, 18000, 1460, 1580, 33, 35, 3.9, 4.0, 'medium', 'urban'),
('UC Berkeley', 'Berkeley', 'California', 'CA', 'public', 42000, 0.15, 14300, 45000, 20000, 1330, 1530, 29, 35, 3.87, 4.0, 'large', 'urban'),
('UCLA', 'Los Angeles', 'California', 'CA', 'public', 44500, 0.12, 13200, 43000, 17000, 1290, 1520, 27, 34, 3.89, 4.0, 'large', 'urban')
ON CONFLICT (college_scorecard_id) DO NOTHING;

-- ============================================================================
-- SEED DATA - Sample Scholarships
-- ============================================================================
INSERT INTO public.scholarships (name, organization, amount_min, amount_max, deadline, eligibility_criteria, description, essay_required) VALUES
('Gates Scholarship', 'Gates Foundation', 20000, 100000, '2025-09-15', '{"gpa_min": 3.3, "majors": ["STEM", "Education", "Health Sciences"], "demographics": ["minority"]}', 'Full scholarship for high-achieving minority students pursuing STEM, education, or health sciences.', true),
('Coca-Cola Scholars', 'Coca-Cola Foundation', 20000, 20000, '2025-10-31', '{"gpa_min": 3.0, "leadership": true}', 'Merit-based scholarship for students demonstrating leadership and academic achievement.', true),
('Dell Scholars', 'Dell Foundation', 20000, 20000, '2025-12-01', '{"gpa_min": 2.4, "financial_need": true}', 'For students with financial need who demonstrate determination to succeed.', true),
('QuestBridge National College Match', 'QuestBridge', 0, 200000, '2025-09-27', '{"income_max": 65000, "gpa_min": 3.5}', 'Full four-year scholarships to top colleges for high-achieving low-income students.', true),
('Jack Kent Cooke Foundation', 'Jack Kent Cooke Foundation', 40000, 40000, '2025-11-15', '{"gpa_min": 3.5, "income_max": 95000}', 'For high-achieving students with financial need.', true)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- DONE!
-- ============================================================================
-- Run this entire file in Supabase Dashboard → SQL Editor
-- Then check: Database → Tables to verify all tables were created
