-- =====================================================
-- COMPONENT #48: DATA MANAGEMENT SYSTEM - DATABASE SCHEMA
-- =====================================================
-- Run this in Supabase Dashboard → SQL Editor → New Query
-- =====================================================

-- Data exports table
CREATE TABLE IF NOT EXISTS data_exports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL,
  export_type TEXT NOT NULL, -- 'full', 'schools', 'applications', 'recommendations'
  format TEXT NOT NULL, -- 'json', 'csv', 'pdf'
  file_url TEXT,
  file_size INTEGER,
  status TEXT DEFAULT 'pending', -- 'pending', 'processing', 'completed', 'failed'
  expires_at TIMESTAMPTZ,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_data_exports_user ON data_exports(user_id);
CREATE INDEX IF NOT EXISTS idx_data_exports_created ON data_exports(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_data_exports_status ON data_exports(status);

-- Data imports table
CREATE TABLE IF NOT EXISTS data_imports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL,
  import_type TEXT NOT NULL,
  source TEXT, -- 'common_app', 'coalition', 'csv', 'manual'
  status TEXT DEFAULT 'pending',
  records_total INTEGER DEFAULT 0,
  records_imported INTEGER DEFAULT 0,
  records_failed INTEGER DEFAULT 0,
  error_log JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_data_imports_user ON data_imports(user_id);
CREATE INDEX IF NOT EXISTS idx_data_imports_status ON data_imports(status);

-- Data sync log
CREATE TABLE IF NOT EXISTS data_sync_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL,
  sync_type TEXT NOT NULL,
  direction TEXT, -- 'push', 'pull', 'bidirectional'
  status TEXT,
  records_synced INTEGER DEFAULT 0,
  conflicts INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sync_log_user ON data_sync_log(user_id);
CREATE INDEX IF NOT EXISTS idx_sync_log_created ON data_sync_log(created_at DESC);

-- Enable Row Level Security
ALTER TABLE data_exports ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_imports ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_sync_log ENABLE ROW LEVEL SECURITY;

-- RLS Policies for data_exports
CREATE POLICY "Users can view their own data exports"
  ON data_exports FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own data exports"
  ON data_exports FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own data exports"
  ON data_exports FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for data_imports
CREATE POLICY "Users can view their own data imports"
  ON data_imports FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own data imports"
  ON data_imports FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- RLS Policies for data_sync_log
CREATE POLICY "Users can view their own sync log"
  ON data_sync_log FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own sync log entries"
  ON data_sync_log FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- =====================================================
-- COMPLETE! Run this entire script in Supabase SQL Editor
-- Expected result: "Success. No rows returned"
-- =====================================================
