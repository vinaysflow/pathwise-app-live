-- =====================================================
-- COMPONENT #45: RECOMMENDATIONS SYSTEM - DATABASE SCHEMA
-- =====================================================
-- Run this in Supabase Dashboard → SQL Editor → New Query
-- =====================================================

-- Recommenders table (teachers, counselors, etc.)
CREATE TABLE IF NOT EXISTS recommenders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL, -- 'teacher', 'counselor', 'other'
  subject TEXT,
  title TEXT,
  relationship TEXT,
  years_known DECIMAL,
  phone TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_recommenders_user ON recommenders(user_id);
CREATE INDEX IF NOT EXISTS idx_recommenders_role ON recommenders(role);

-- Recommendations table (tracks each recommendation)
CREATE TABLE IF NOT EXISTS recommendations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID,
  school_id UUID REFERENCES schools(id),
  recommender_id UUID REFERENCES recommenders(id) ON DELETE CASCADE,
  recommendation_type TEXT NOT NULL, -- 'teacher', 'counselor', 'additional'
  status TEXT DEFAULT 'not_requested', -- 'not_requested', 'requested', 'in_progress', 'submitted', 'waived'
  requested_date DATE,
  deadline DATE,
  submitted_date DATE,
  submission_method TEXT, -- 'common_app', 'coalition', 'direct', 'naviance'
  waived BOOLEAN DEFAULT true,
  notes TEXT,
  reminder_sent BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_recommendations_user ON recommendations(user_id);
CREATE INDEX IF NOT EXISTS idx_recommendations_school ON recommendations(school_id);
CREATE INDEX IF NOT EXISTS idx_recommendations_recommender ON recommendations(recommender_id);
CREATE INDEX IF NOT EXISTS idx_recommendations_status ON recommendations(status);
CREATE INDEX IF NOT EXISTS idx_recommendations_deadline ON recommendations(deadline);

-- Recommendation requirements by school
CREATE TABLE IF NOT EXISTS recommendation_requirements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  school_id UUID REFERENCES schools(id),
  teacher_recs_required INTEGER DEFAULT 2,
  counselor_rec_required BOOLEAN DEFAULT true,
  additional_recs_allowed INTEGER DEFAULT 1,
  subject_requirements TEXT[], -- e.g., ['math', 'english']
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rec_requirements_school ON recommendation_requirements(school_id);

-- Recommendation templates
CREATE TABLE IF NOT EXISTS recommendation_templates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID,
  template_name TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  template_type TEXT, -- 'initial_request', 'reminder', 'thank_you'
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rec_templates_user ON recommendation_templates(user_id);
CREATE INDEX IF NOT EXISTS idx_rec_templates_type ON recommendation_templates(template_type);

-- Enable Row Level Security
ALTER TABLE recommenders ENABLE ROW LEVEL SECURITY;
ALTER TABLE recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE recommendation_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE recommendation_templates ENABLE ROW LEVEL SECURITY;

-- RLS Policies for recommenders
CREATE POLICY "Users can view their own recommenders"
  ON recommenders FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own recommenders"
  ON recommenders FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own recommenders"
  ON recommenders FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own recommenders"
  ON recommenders FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for recommendations
CREATE POLICY "Users can view their own recommendations"
  ON recommendations FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own recommendations"
  ON recommendations FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own recommendations"
  ON recommendations FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own recommendations"
  ON recommendations FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for recommendation_requirements (public read)
CREATE POLICY "Recommendation requirements are viewable by everyone"
  ON recommendation_requirements FOR SELECT
  USING (true);

-- RLS Policies for recommendation_templates
CREATE POLICY "Users can view their own templates"
  ON recommendation_templates FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own templates"
  ON recommendation_templates FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own templates"
  ON recommendation_templates FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own templates"
  ON recommendation_templates FOR DELETE
  USING (auth.uid() = user_id);

-- Auto-update triggers
CREATE TRIGGER update_recommenders_updated_at
  BEFORE UPDATE ON recommenders
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_recommendations_updated_at
  BEFORE UPDATE ON recommendations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- COMPLETE! Run this entire script in Supabase SQL Editor
-- Expected result: "Success. No rows returned"
-- =====================================================
