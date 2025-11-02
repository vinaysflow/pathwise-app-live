-- MINIMAL SAFE MIGRATION - Only touches tables that exist
-- Adds 3 missing tables + enables RLS on existing tables safely

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- STEP 1: CREATE MISSING TABLE - users
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.users (
  id uuid REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email text,
  full_name text,
  grade text,
  gpa numeric(3,2),
  sat_score integer,
  act_score integer,
  high_school text,
  graduation_year integer,
  location_preferences text[],
  school_size_preference text,
  setting_preference text,
  distance_preference text,
  intended_majors text[],
  extracurriculars jsonb,
  academic_interests text,
  career_goals text,
  age_verified boolean DEFAULT false,
  age_verified_date timestamp,
  grade_level text,
  consent_accepted boolean DEFAULT false,
  consent_date timestamp,
  profile_completed boolean DEFAULT false,
  profile_completed_at timestamp,
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now()
);

-- ============================================================================
-- STEP 2: CREATE MISSING TABLE - scholarships
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.scholarships (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  name text NOT NULL,
  organization text,
  amount_min integer,
  amount_max integer,
  renewable boolean DEFAULT false,
  renewable_years integer,
  deadline date,
  application_opens date,
  eligibility_criteria jsonb,
  requirements jsonb,
  essay_required boolean DEFAULT false,
  effort_level text,
  estimated_hours integer,
  application_url text,
  website text,
  description text,
  tags text[],
  categories text[],
  scholarship_type text,
  created_at timestamp DEFAULT now(),
  last_updated timestamp
);

-- ============================================================================
-- STEP 3: CREATE MISSING TABLE - user_scholarships
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_scholarships (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  scholarship_id uuid REFERENCES public.scholarships(id) ON DELETE CASCADE NOT NULL,
  match_score integer,
  eligible boolean,
  ineligible_reasons text[],
  application_status text DEFAULT 'not_started',
  saved_at timestamp DEFAULT now(),
  applied_at timestamp,
  submitted_at timestamp,
  result_date timestamp,
  result_status text,
  amount_awarded integer,
  notes text,
  UNIQUE(user_id, scholarship_id)
);

-- ============================================================================
-- STEP 4: CREATE INDEXES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_user_scholarships_user ON public.user_scholarships(user_id);
CREATE INDEX IF NOT EXISTS idx_user_scholarships_scholarship ON public.user_scholarships(scholarship_id);
CREATE INDEX IF NOT EXISTS idx_scholarships_deadline ON public.scholarships(deadline);
CREATE INDEX IF NOT EXISTS idx_scholarships_type ON public.scholarships(scholarship_type);
CREATE INDEX IF NOT EXISTS idx_users_profile_completed ON public.users(profile_completed);
CREATE INDEX IF NOT EXISTS idx_users_grade ON public.users(grade);

-- ============================================================================
-- STEP 5: ENABLE RLS ON NEW TABLES
-- ============================================================================
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scholarships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_scholarships ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- STEP 6: SAFELY ENABLE RLS ON EXISTING TABLES (only if they exist)
-- ============================================================================
DO $$
DECLARE
  table_name text;
  existing_tables text[] := ARRAY[
    'schools',
    'list_schools',
    'college_lists',
    'school_comparisons',
    'recommendations',
    'financial_aid_packages',
    'activity_log',
    'notifications',
    'notification_preferences',
    'data_exports',
    'data_imports',
    'data_sync_log'
  ];
BEGIN
  FOREACH table_name IN ARRAY existing_tables
  LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = table_name
    ) THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
      RAISE NOTICE 'Enabled RLS on: %', table_name;
    ELSE
      RAISE NOTICE 'Table does not exist, skipping: %', table_name;
    END IF;
  END LOOP;
END $$;

-- ============================================================================
-- STEP 7: CREATE RLS POLICIES FOR NEW TABLES
-- ============================================================================

-- Users policies
DO $$ BEGIN
  CREATE POLICY "Users can view own profile" ON public.users
    FOR SELECT USING (auth.uid() = id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can update own profile" ON public.users
    FOR UPDATE USING (auth.uid() = id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can insert own profile" ON public.users
    FOR INSERT WITH CHECK (auth.uid() = id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Scholarships (public read)
DO $$ BEGIN
  CREATE POLICY "Anyone can view scholarships" ON public.scholarships
    FOR SELECT TO public USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- User_scholarships (private)
DO $$ BEGIN
  CREATE POLICY "Users can view own scholarships" ON public.user_scholarships
    FOR SELECT USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can insert own scholarships" ON public.user_scholarships
    FOR INSERT WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can update own scholarships" ON public.user_scholarships
    FOR UPDATE USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can delete own scholarships" ON public.user_scholarships
    FOR DELETE USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============================================================================
-- STEP 8: CREATE RLS POLICIES FOR EXISTING TABLES (safely)
-- ============================================================================

-- Schools (public read)
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'schools') THEN
    CREATE POLICY "Anyone can view schools" ON public.schools
      FOR SELECT TO public USING (true);
  END IF;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- List_schools (private - user's saved schools)
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'list_schools') THEN
    CREATE POLICY "Users can view own saved schools" ON public.list_schools
      FOR SELECT USING (auth.uid() = user_id);
  END IF;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'list_schools') THEN
    CREATE POLICY "Users can manage own saved schools" ON public.list_schools
      FOR ALL USING (auth.uid() = user_id);
  END IF;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- College_lists (private)
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'college_lists') THEN
    CREATE POLICY "Users can manage own college lists" ON public.college_lists
      FOR ALL USING (auth.uid() = user_id);
  END IF;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- School_comparisons (private)
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'school_comparisons') THEN
    CREATE POLICY "Users can manage own comparisons" ON public.school_comparisons
      FOR ALL USING (auth.uid() = user_id);
  END IF;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Recommendations (private)
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'recommendations') THEN
    CREATE POLICY "Users can manage own recommendations" ON public.recommendations
      FOR ALL USING (auth.uid() = user_id);
  END IF;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Financial_aid_packages (private)
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'financial_aid_packages') THEN
    CREATE POLICY "Users can manage own financial aid" ON public.financial_aid_packages
      FOR ALL USING (auth.uid() = user_id);
  END IF;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Activity_log (private)
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'activity_log') THEN
    CREATE POLICY "Users can view own activity" ON public.activity_log
      FOR SELECT USING (auth.uid() = user_id);
  END IF;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'activity_log') THEN
    CREATE POLICY "Users can insert own activity" ON public.activity_log
      FOR INSERT WITH CHECK (auth.uid() = user_id);
  END IF;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Notifications (private)
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'notifications') THEN
    CREATE POLICY "Users can manage own notifications" ON public.notifications
      FOR ALL USING (auth.uid() = user_id);
  END IF;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Notification_preferences (private)
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'notification_preferences') THEN
    CREATE POLICY "Users can manage own notification preferences" ON public.notification_preferences
      FOR ALL USING (auth.uid() = user_id);
  END IF;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Data_exports (private)
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'data_exports') THEN
    CREATE POLICY "Users can manage own exports" ON public.data_exports
      FOR ALL USING (auth.uid() = user_id);
  END IF;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Data_imports (private)
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'data_imports') THEN
    CREATE POLICY "Users can manage own imports" ON public.data_imports
      FOR ALL USING (auth.uid() = user_id);
  END IF;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Data_sync_log (private)
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'data_sync_log') THEN
    CREATE POLICY "Users can view own sync log" ON public.data_sync_log
      FOR SELECT USING (auth.uid() = user_id);
  END IF;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'data_sync_log') THEN
    CREATE POLICY "Users can insert own sync log" ON public.data_sync_log
      FOR INSERT WITH CHECK (auth.uid() = user_id);
  END IF;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============================================================================
-- STEP 9: SEED 5 SCHOLARSHIPS
-- ============================================================================
INSERT INTO public.scholarships (name, organization, amount_min, amount_max, deadline, eligibility_criteria, description, essay_required, effort_level, estimated_hours, categories, scholarship_type) VALUES
('Gates Scholarship', 'Gates Foundation', 20000, 100000, '2025-09-15', '{"gpa_min": 3.3, "demographics": ["minority"], "majors": ["STEM", "Education", "Health Sciences"]}', 'Full scholarship for high-achieving minority students pursuing STEM, education, or health sciences.', true, 'high', 8, ARRAY['academic', 'need-based', 'diversity'], 'national'),
('Coca-Cola Scholars', 'Coca-Cola Foundation', 20000, 20000, '2025-10-31', '{"gpa_min": 3.0, "leadership": true}', 'Merit-based scholarship for students demonstrating leadership and academic achievement.', true, 'high', 6, ARRAY['academic', 'leadership'], 'national'),
('Dell Scholars', 'Dell Foundation', 20000, 20000, '2025-12-01', '{"gpa_min": 2.4, "financial_need": true}', 'For students with financial need who demonstrate determination to succeed.', true, 'medium', 4, ARRAY['need-based', 'first-gen'], 'national'),
('QuestBridge National College Match', 'QuestBridge', 0, 200000, '2025-09-27', '{"income_max": 65000, "gpa_min": 3.5}', 'Full four-year scholarships to top colleges for high-achieving low-income students.', true, 'high', 12, ARRAY['need-based', 'academic'], 'national'),
('Jack Kent Cooke Foundation', 'Jack Kent Cooke Foundation', 40000, 40000, '2025-11-15', '{"gpa_min": 3.5, "income_max": 95000}', 'For high-achieving students with financial need.', true, 'high', 10, ARRAY['academic', 'need-based'], 'national')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- SUCCESS!
-- ============================================================================
-- Check what was done:
SELECT
  tablename,
  CASE WHEN rowsecurity THEN '🛡️  RLS Enabled' ELSE '❌ RLS Disabled' END as rls_status
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;
