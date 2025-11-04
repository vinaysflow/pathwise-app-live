-- =====================================================
-- COMPONENT #44: FINANCIAL AID SYSTEM - DATABASE SCHEMA
-- =====================================================
-- Run this in Supabase Dashboard → SQL Editor → New Query
-- =====================================================

-- Financial profiles table
CREATE TABLE IF NOT EXISTS financial_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID,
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
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_financial_profiles_user ON financial_profiles(user_id);

-- Financial aid packages table
CREATE TABLE IF NOT EXISTS financial_aid_packages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID,
  school_id UUID REFERENCES schools(id),
  total_aid INTEGER,
  grants INTEGER,
  scholarships INTEGER,
  work_study INTEGER,
  loans INTEGER,
  net_price INTEGER,
  package_date DATE,
  accepted BOOLEAN DEFAULT false,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_aid_packages_user ON financial_aid_packages(user_id);
CREATE INDEX IF NOT EXISTS idx_aid_packages_school ON financial_aid_packages(school_id);

-- Financial documents table
CREATE TABLE IF NOT EXISTS financial_documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID,
  document_type TEXT NOT NULL,
  document_name TEXT NOT NULL,
  file_url TEXT,
  file_size INTEGER,
  upload_date DATE DEFAULT CURRENT_DATE,
  status TEXT DEFAULT 'pending',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_financial_docs_user ON financial_documents(user_id);
CREATE INDEX IF NOT EXISTS idx_financial_docs_type ON financial_documents(document_type);

-- Financial deadlines table
CREATE TABLE IF NOT EXISTS financial_deadlines (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID,
  school_id UUID REFERENCES schools(id),
  deadline_type TEXT NOT NULL,
  deadline_date DATE NOT NULL,
  completed BOOLEAN DEFAULT false,
  completed_date DATE,
  notes TEXT,
  reminder_sent BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_financial_deadlines_user ON financial_deadlines(user_id);
CREATE INDEX IF NOT EXISTS idx_financial_deadlines_date ON financial_deadlines(deadline_date);

-- Enable Row Level Security
ALTER TABLE financial_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_aid_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_deadlines ENABLE ROW LEVEL SECURITY;

-- RLS Policies (Users can only access their own data)
CREATE POLICY "Users can view their own financial profile"
  ON financial_profiles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own financial profile"
  ON financial_profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own financial profile"
  ON financial_profiles FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own aid packages"
  ON financial_aid_packages FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own aid packages"
  ON financial_aid_packages FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own aid packages"
  ON financial_aid_packages FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own aid packages"
  ON financial_aid_packages FOR DELETE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own financial documents"
  ON financial_documents FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own financial documents"
  ON financial_documents FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own financial documents"
  ON financial_documents FOR DELETE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own financial deadlines"
  ON financial_deadlines FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own financial deadlines"
  ON financial_deadlines FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own financial deadlines"
  ON financial_deadlines FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own financial deadlines"
  ON financial_deadlines FOR DELETE
  USING (auth.uid() = user_id);

-- Auto-update triggers
CREATE TRIGGER update_financial_profiles_updated_at
  BEFORE UPDATE ON financial_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_financial_aid_packages_updated_at
  BEFORE UPDATE ON financial_aid_packages
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- COMPLETE! Run this entire script in Supabase SQL Editor
-- Expected result: "Success. No rows returned"
-- =====================================================
