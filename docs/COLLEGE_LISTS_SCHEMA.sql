-- =====================================================
-- COMPONENT #46: COLLEGE LISTS SYSTEM - DATABASE SCHEMA
-- =====================================================
-- Run this in Supabase Dashboard → SQL Editor → New Query
-- =====================================================

-- College lists table (main list container)
CREATE TABLE IF NOT EXISTS college_lists (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  list_type TEXT, -- 'reach', 'match', 'safety', 'preferred', 'custom'
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_college_lists_user ON college_lists(user_id);
CREATE INDEX IF NOT EXISTS idx_college_lists_type ON college_lists(list_type);
CREATE INDEX IF NOT EXISTS idx_college_lists_active ON college_lists(is_active);

-- List schools table (schools within lists with metadata)
CREATE TABLE IF NOT EXISTS list_schools (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  list_id UUID REFERENCES college_lists(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  school_id UUID REFERENCES schools(id),
  school_name TEXT NOT NULL,
  category TEXT, -- 'reach', 'match', 'safety'
  application_status TEXT DEFAULT 'not_started', -- 'not_started', 'in_progress', 'submitted', 'accepted', 'rejected', 'deferred', 'waitlisted'
  priority INTEGER DEFAULT 0, -- 1-5 star rating
  interest_level INTEGER DEFAULT 0, -- 1-10 scale
  notes TEXT,
  tags TEXT[], -- ['early_action', 'scholarship', 'visited', etc.]
  deadline DATE,
  decision_date DATE,
  added_date TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_list_schools_list ON list_schools(list_id);
CREATE INDEX IF NOT EXISTS idx_list_schools_user ON list_schools(user_id);
CREATE INDEX IF NOT EXISTS idx_list_schools_school ON list_schools(school_id);
CREATE INDEX IF NOT EXISTS idx_list_schools_category ON list_schools(category);
CREATE INDEX IF NOT EXISTS idx_list_schools_status ON list_schools(application_status);
CREATE INDEX IF NOT EXISTS idx_list_schools_deadline ON list_schools(deadline);

-- School comparisons table (side-by-side comparisons)
CREATE TABLE IF NOT EXISTS school_comparisons (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL,
  comparison_name TEXT NOT NULL,
  school_ids UUID[], -- Array of school IDs being compared
  comparison_criteria JSONB, -- Custom comparison fields
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_school_comparisons_user ON school_comparisons(user_id);

-- List preferences table (user preferences for list management)
CREATE TABLE IF NOT EXISTS list_preferences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE NOT NULL,
  default_reach_threshold DECIMAL DEFAULT 0.30, -- <30% acceptance rate = reach
  default_match_threshold DECIMAL DEFAULT 0.50, -- 30-50% acceptance rate = match
  default_safety_threshold DECIMAL DEFAULT 1.00, -- >50% acceptance rate = safety
  auto_categorize BOOLEAN DEFAULT true,
  show_stats BOOLEAN DEFAULT true,
  preferred_list_view TEXT DEFAULT 'grid', -- 'grid', 'list', 'kanban'
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_list_preferences_user ON list_preferences(user_id);

-- Enable Row Level Security
ALTER TABLE college_lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE list_schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE school_comparisons ENABLE ROW LEVEL SECURITY;
ALTER TABLE list_preferences ENABLE ROW LEVEL SECURITY;

-- RLS Policies for college_lists
CREATE POLICY "Users can view their own college lists"
  ON college_lists FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own college lists"
  ON college_lists FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own college lists"
  ON college_lists FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own college lists"
  ON college_lists FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for list_schools
CREATE POLICY "Users can view their own list schools"
  ON list_schools FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own list schools"
  ON list_schools FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own list schools"
  ON list_schools FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own list schools"
  ON list_schools FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for school_comparisons
CREATE POLICY "Users can view their own school comparisons"
  ON school_comparisons FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own school comparisons"
  ON school_comparisons FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own school comparisons"
  ON school_comparisons FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own school comparisons"
  ON school_comparisons FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for list_preferences
CREATE POLICY "Users can view their own list preferences"
  ON list_preferences FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own list preferences"
  ON list_preferences FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own list preferences"
  ON list_preferences FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own list preferences"
  ON list_preferences FOR DELETE
  USING (auth.uid() = user_id);

-- Auto-update triggers
CREATE TRIGGER update_college_lists_updated_at
  BEFORE UPDATE ON college_lists
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_list_schools_updated_at
  BEFORE UPDATE ON list_schools
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_list_preferences_updated_at
  BEFORE UPDATE ON list_preferences
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- COMPLETE! Run this entire script in Supabase SQL Editor
-- Expected result: "Success. No rows returned"
-- =====================================================
