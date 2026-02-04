-- Goal-Oriented Planning: User Goals Table
-- Includes confidence tracking and fallback support

CREATE TABLE IF NOT EXISTS user_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Goal Definition
  target_school_id TEXT,
  target_school_name TEXT NOT NULL,
  target_major TEXT, -- Can be JSON array for multiple majors
  priority TEXT CHECK (priority IN ('dream', 'target', 'safety')),
  application_deadline DATE,
  
  -- Goal Metadata
  grade_when_set TEXT NOT NULL,
  country TEXT NOT NULL CHECK (country IN ('US', 'India')),
  is_locked BOOLEAN DEFAULT false,
  is_primary BOOLEAN DEFAULT false,
  
  -- Requirements (JSONB - with confidence tracking)
  -- Structure: { academic: { targetGPA, targetSAT, targetACT, ... }, testPrep: {...}, confidence, source, ... }
  requirements JSONB,
  
  -- Gap Analysis (JSONB - with confidence tracking)
  -- Structure: { academic: { gpaGap, satGap, ... }, timeline: {...}, confidence, source, ... }
  gaps JSONB,
  
  -- Action Plan (JSONB - confidence-aware)
  -- Structure: { items: [...], confidence, source, note }
  action_plan JSONB,
  
  -- Progress Tracking (JSONB)
  -- Structure: { currentGPA, currentSAT, milestonesCompleted, lastUpdated, completionPercentage }
  progress JSONB,
  
  -- Version tracking
  version INTEGER DEFAULT 1,
  previous_goal_id UUID REFERENCES user_goals(id),
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_user_goals_user_id ON user_goals(user_id);
CREATE INDEX idx_user_goals_primary ON user_goals(user_id, is_primary) WHERE is_primary = true;
CREATE INDEX idx_user_goals_school ON user_goals(target_school_id);
CREATE INDEX idx_user_goals_country ON user_goals(country);

-- RLS Policies
ALTER TABLE user_goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own goals"
  ON user_goals FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own goals"
  ON user_goals FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own goals"
  ON user_goals FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own goals"
  ON user_goals FOR DELETE
  USING (auth.uid() = user_id);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_user_goals_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update updated_at
CREATE TRIGGER update_user_goals_updated_at
  BEFORE UPDATE ON user_goals
  FOR EACH ROW
  EXECUTE FUNCTION update_user_goals_updated_at();
