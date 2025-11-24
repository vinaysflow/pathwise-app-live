-- Migration: Add Inferred Admission Data Columns
-- Purpose: Store estimated GPA/SAT data for schools missing real admission data
-- Date: 2025-11-24

-- Add inferred data columns
ALTER TABLE schools
ADD COLUMN IF NOT EXISTS gpa_25_inferred NUMERIC(3,2),
ADD COLUMN IF NOT EXISTS gpa_75_inferred NUMERIC(3,2),
ADD COLUMN IF NOT EXISTS sat_25th_inferred INTEGER,
ADD COLUMN IF NOT EXISTS sat_75th_inferred INTEGER,
ADD COLUMN IF NOT EXISTS inference_confidence NUMERIC(3,2),
ADD COLUMN IF NOT EXISTS inference_source VARCHAR(100),
ADD COLUMN IF NOT EXISTS inference_date TIMESTAMP,
ADD COLUMN IF NOT EXISTS similar_school_count INTEGER;

-- Add comments for documentation
COMMENT ON COLUMN schools.gpa_25_inferred IS 'Estimated 25th percentile GPA based on similar schools';
COMMENT ON COLUMN schools.gpa_75_inferred IS 'Estimated 75th percentile GPA based on similar schools';
COMMENT ON COLUMN schools.sat_25th_inferred IS 'Estimated 25th percentile SAT based on similar schools';
COMMENT ON COLUMN schools.sat_75th_inferred IS 'Estimated 75th percentile SAT based on similar schools';
COMMENT ON COLUMN schools.inference_confidence IS 'Confidence score (0.0-1.0) for inferred data quality';
COMMENT ON COLUMN schools.inference_source IS 'Method used for inference (e.g., similar_schools, national_average)';
COMMENT ON COLUMN schools.inference_date IS 'Timestamp when inference was generated';
COMMENT ON COLUMN schools.similar_school_count IS 'Number of similar schools used for inference';

-- Create index for finding schools with missing data (for inference generation)
CREATE INDEX IF NOT EXISTS idx_schools_missing_admission_data
ON schools (acceptance_rate, school_type)
WHERE gpa_25 IS NULL AND sat_25th IS NULL;

-- Create index for finding schools with inferred data (for monitoring)
CREATE INDEX IF NOT EXISTS idx_schools_with_inferred_data
ON schools (inference_confidence)
WHERE gpa_25_inferred IS NOT NULL;

-- Verify schema changes
SELECT
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'schools'
AND column_name LIKE '%inferred%'
ORDER BY ordinal_position;
