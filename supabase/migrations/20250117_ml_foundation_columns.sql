-- ML Foundation: Add columns to user_applications for ML training data
-- Phase 1, Task 1.4: Store match scores with applications

-- Add columns for storing match context when application is created
ALTER TABLE user_applications
ADD COLUMN IF NOT EXISTS match_score_at_add integer,
ADD COLUMN IF NOT EXISTS classification_at_add text,
ADD COLUMN IF NOT EXISTS algorithm_version text DEFAULT 'v1.0';

-- Add index for faster ML queries
CREATE INDEX IF NOT EXISTS idx_applications_match_score ON user_applications(match_score_at_add);
CREATE INDEX IF NOT EXISTS idx_applications_classification ON user_applications(classification_at_add);
CREATE INDEX IF NOT EXISTS idx_applications_algorithm_version ON user_applications(algorithm_version);

-- Add comment for documentation
COMMENT ON COLUMN user_applications.match_score_at_add IS 'Match score at time of adding to applications (0-100)';
COMMENT ON COLUMN user_applications.classification_at_add IS 'School classification at time of adding (reach/match/safety)';
COMMENT ON COLUMN user_applications.algorithm_version IS 'Version of matching algorithm used (for ML model training)';
