-- Add latitude and longitude columns for geographic fit scoring
-- Source: College Scorecard API (school.latitude, school.longitude)

ALTER TABLE schools
  ADD COLUMN IF NOT EXISTS latitude NUMERIC,
  ADD COLUMN IF NOT EXISTS longitude NUMERIC;

COMMENT ON COLUMN schools.latitude IS 'School latitude from College Scorecard';
COMMENT ON COLUMN schools.longitude IS 'School longitude from College Scorecard';
