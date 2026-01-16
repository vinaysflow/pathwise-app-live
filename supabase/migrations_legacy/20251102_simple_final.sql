-- SIMPLE MIGRATION - Just Works
-- Creates 3 tables + enables RLS where possible

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- CREATE 3 MISSING TABLES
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
-- CREATE INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_user_scholarships_user ON public.user_scholarships(user_id);
CREATE INDEX IF NOT EXISTS idx_user_scholarships_scholarship ON public.user_scholarships(scholarship_id);
CREATE INDEX IF NOT EXISTS idx_scholarships_deadline ON public.scholarships(deadline);
CREATE INDEX IF NOT EXISTS idx_users_profile_completed ON public.users(profile_completed);

-- ============================================================================
-- ENABLE RLS ON NEW TABLES
-- ============================================================================

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scholarships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_scholarships ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- ENABLE RLS ON EXISTING TABLES (one by one, ignore errors)
-- ============================================================================

DO $$ BEGIN ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY; EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE public.list_schools ENABLE ROW LEVEL SECURITY; EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE public.college_lists ENABLE ROW LEVEL SECURITY; EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE public.school_comparisons ENABLE ROW LEVEL SECURITY; EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE public.recommendations ENABLE ROW LEVEL SECURITY; EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE public.financial_aid_packages ENABLE ROW LEVEL SECURITY; EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE public.activity_log ENABLE ROW LEVEL SECURITY; EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY; EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY; EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE public.data_exports ENABLE ROW LEVEL SECURITY; EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE public.data_imports ENABLE ROW LEVEL SECURITY; EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE public.data_sync_log ENABLE ROW LEVEL SECURITY; EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- ============================================================================
-- CREATE RLS POLICIES (ignore duplicates)
-- ============================================================================

-- Users
DO $$ BEGIN CREATE POLICY "Users can view own profile" ON public.users FOR SELECT USING (auth.uid() = id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "Users can update own profile" ON public.users FOR UPDATE USING (auth.uid() = id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "Users can insert own profile" ON public.users FOR INSERT WITH CHECK (auth.uid() = id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Scholarships (public)
DO $$ BEGIN CREATE POLICY "Anyone can view scholarships" ON public.scholarships FOR SELECT TO public USING (true); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- User_scholarships (private)
DO $$ BEGIN CREATE POLICY "Users can view own scholarships" ON public.user_scholarships FOR SELECT USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "Users can insert own scholarships" ON public.user_scholarships FOR INSERT WITH CHECK (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "Users can update own scholarships" ON public.user_scholarships FOR UPDATE USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "Users can delete own scholarships" ON public.user_scholarships FOR DELETE USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Schools (public)
DO $$ BEGIN CREATE POLICY "Anyone can view schools" ON public.schools FOR SELECT TO public USING (true); EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- List_schools (private)
DO $$ BEGIN CREATE POLICY "Users can manage own saved schools" ON public.list_schools FOR ALL USING (auth.uid() = user_id); EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- College_lists (private)
DO $$ BEGIN CREATE POLICY "Users can manage own college lists" ON public.college_lists FOR ALL USING (auth.uid() = user_id); EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- School_comparisons (private)
DO $$ BEGIN CREATE POLICY "Users can manage own comparisons" ON public.school_comparisons FOR ALL USING (auth.uid() = user_id); EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- Recommendations (private)
DO $$ BEGIN CREATE POLICY "Users can manage own recommendations" ON public.recommendations FOR ALL USING (auth.uid() = user_id); EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- Financial_aid_packages (private)
DO $$ BEGIN CREATE POLICY "Users can manage own financial aid" ON public.financial_aid_packages FOR ALL USING (auth.uid() = user_id); EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- Activity_log (private)
DO $$ BEGIN CREATE POLICY "Users can view own activity" ON public.activity_log FOR SELECT USING (auth.uid() = user_id); EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "Users can insert own activity" ON public.activity_log FOR INSERT WITH CHECK (auth.uid() = user_id); EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- Notifications (private)
DO $$ BEGIN CREATE POLICY "Users can manage own notifications" ON public.notifications FOR ALL USING (auth.uid() = user_id); EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- Notification_preferences (private)
DO $$ BEGIN CREATE POLICY "Users can manage own notification preferences" ON public.notification_preferences FOR ALL USING (auth.uid() = user_id); EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- Data_exports (private)
DO $$ BEGIN CREATE POLICY "Users can manage own exports" ON public.data_exports FOR ALL USING (auth.uid() = user_id); EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- Data_imports (private)
DO $$ BEGIN CREATE POLICY "Users can manage own imports" ON public.data_imports FOR ALL USING (auth.uid() = user_id); EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- Data_sync_log (private)
DO $$ BEGIN CREATE POLICY "Users can view own sync log" ON public.data_sync_log FOR SELECT USING (auth.uid() = user_id); EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- ============================================================================
-- SEED SCHOLARSHIPS
-- ============================================================================

INSERT INTO public.scholarships (name, organization, amount_min, amount_max, deadline, eligibility_criteria, description, essay_required, effort_level, estimated_hours, categories, scholarship_type) VALUES
('Gates Scholarship', 'Gates Foundation', 20000, 100000, '2025-09-15', '{"gpa_min": 3.3, "demographics": ["minority"]}', 'Full scholarship for high-achieving minority students.', true, 'high', 8, ARRAY['academic', 'need-based'], 'national'),
('Coca-Cola Scholars', 'Coca-Cola Foundation', 20000, 20000, '2025-10-31', '{"gpa_min": 3.0}', 'Merit-based scholarship for leadership.', true, 'high', 6, ARRAY['academic'], 'national'),
('Dell Scholars', 'Dell Foundation', 20000, 20000, '2025-12-01', '{"gpa_min": 2.4}', 'For students with financial need.', true, 'medium', 4, ARRAY['need-based'], 'national'),
('QuestBridge', 'QuestBridge', 0, 200000, '2025-09-27', '{"gpa_min": 3.5}', 'Full four-year scholarships.', true, 'high', 12, ARRAY['need-based'], 'national'),
('Jack Kent Cooke', 'Jack Kent Cooke Foundation', 40000, 40000, '2025-11-15', '{"gpa_min": 3.5}', 'For high-achieving students.', true, 'high', 10, ARRAY['academic'], 'national')
ON CONFLICT DO NOTHING;

-- Done! Tables created, RLS enabled where possible, scholarships seeded.
