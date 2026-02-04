-- Visa Tracking Table
-- For Indian international students to track F-1 visa process

CREATE TABLE IF NOT EXISTS visa_tracking (
  id uuid PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- SEVIS Information
  sevis_id text,
  
  -- I-20 Status
  i20_status text DEFAULT 'not_requested' CHECK (i20_status IN ('not_requested', 'requested', 'issued', 'received')),
  i20_request_date timestamp,
  i20_issue_date timestamp,
  i20_receive_date timestamp,
  
  -- Visa Status
  visa_status text DEFAULT 'not_applied' CHECK (visa_status IN ('not_applied', 'applied', 'interview_scheduled', 'approved', 'rejected')),
  visa_application_date timestamp,
  visa_interview_date timestamp,
  visa_decision_date timestamp,
  
  -- School Information
  school_id text,
  school_name text,
  
  -- Financial Documentation
  financial_docs_submitted boolean DEFAULT false,
  financial_docs_date timestamp,
  
  -- Notes
  notes text,
  
  -- Timestamps
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_visa_tracking_user_id ON visa_tracking(user_id);
CREATE INDEX IF NOT EXISTS idx_visa_tracking_sevis_id ON visa_tracking(sevis_id);
CREATE INDEX IF NOT EXISTS idx_visa_tracking_school_id ON visa_tracking(school_id);

-- RLS Policies
ALTER TABLE visa_tracking ENABLE ROW LEVEL SECURITY;

-- Users can only see their own visa tracking
CREATE POLICY "Users can view own visa tracking"
  ON visa_tracking FOR SELECT
  USING (auth.uid() = user_id);

-- Users can insert their own visa tracking
CREATE POLICY "Users can insert own visa tracking"
  ON visa_tracking FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own visa tracking
CREATE POLICY "Users can update own visa tracking"
  ON visa_tracking FOR UPDATE
  USING (auth.uid() = user_id);

-- Comments
COMMENT ON TABLE visa_tracking IS 'Tracks F-1 visa process for international students';
COMMENT ON COLUMN visa_tracking.sevis_id IS 'SEVIS ID assigned by school';
COMMENT ON COLUMN visa_tracking.i20_status IS 'Status of I-20 form (required for F-1 visa)';
