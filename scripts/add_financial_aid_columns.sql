-- Add Financial Aid Data Columns to Schools Table
-- Run this in Supabase SQL Editor before importing data

-- Financial outcomes
ALTER TABLE schools ADD COLUMN IF NOT EXISTS median_debt_at_graduation NUMERIC;
COMMENT ON COLUMN schools.median_debt_at_graduation IS 'Median debt at graduation for completers';

ALTER TABLE schools ADD COLUMN IF NOT EXISTS median_earnings_10yr NUMERIC;
COMMENT ON COLUMN schools.median_earnings_10yr IS 'Median earnings 10 years after entry';

ALTER TABLE schools ADD COLUMN IF NOT EXISTS financial_aid_generosity NUMERIC;
COMMENT ON COLUMN schools.financial_aid_generosity IS 'Financial aid generosity score (0-100)';

ALTER TABLE schools ADD COLUMN IF NOT EXISTS completion_rate_4yr NUMERIC;
COMMENT ON COLUMN schools.completion_rate_4yr IS '4-year completion rate (150% time)';

ALTER TABLE schools ADD COLUMN IF NOT EXISTS instructional_expenditure_per_fte NUMERIC;
COMMENT ON COLUMN schools.instructional_expenditure_per_fte IS 'Instructional spending per full-time equivalent student';

-- Income-based net prices (for personalized cost estimates)
ALTER TABLE schools ADD COLUMN IF NOT EXISTS net_price_0_30k NUMERIC;
COMMENT ON COLUMN schools.net_price_0_30k IS 'Average net price for families earning $0-30k';

ALTER TABLE schools ADD COLUMN IF NOT EXISTS net_price_30_48k NUMERIC;
COMMENT ON COLUMN schools.net_price_30_48k IS 'Average net price for families earning $30-48k';

ALTER TABLE schools ADD COLUMN IF NOT EXISTS net_price_48_75k NUMERIC;
COMMENT ON COLUMN schools.net_price_48_75k IS 'Average net price for families earning $48-75k';

ALTER TABLE schools ADD COLUMN IF NOT EXISTS net_price_75_110k NUMERIC;
COMMENT ON COLUMN schools.net_price_75_110k IS 'Average net price for families earning $75-110k';

ALTER TABLE schools ADD COLUMN IF NOT EXISTS net_price_110k_plus NUMERIC;
COMMENT ON COLUMN schools.net_price_110k_plus IS 'Average net price for families earning $110k+';

-- Student body characteristics
ALTER TABLE schools ADD COLUMN IF NOT EXISTS pct_students_pell_grant NUMERIC;
COMMENT ON COLUMN schools.pct_students_pell_grant IS 'Percentage of undergrads receiving Pell Grants';

ALTER TABLE schools ADD COLUMN IF NOT EXISTS pct_undergrads_federal_loan NUMERIC;
COMMENT ON COLUMN schools.pct_undergrads_federal_loan IS 'Percentage of undergrads with federal loans';

-- Location data
ALTER TABLE schools ADD COLUMN IF NOT EXISTS zip_code VARCHAR(10);
COMMENT ON COLUMN schools.zip_code IS 'School ZIP code';

-- GPA bounds (if not already present)
ALTER TABLE schools ADD COLUMN IF NOT EXISTS gpa_lower NUMERIC;
COMMENT ON COLUMN schools.gpa_lower IS 'GPA 25th percentile';

ALTER TABLE schools ADD COLUMN IF NOT EXISTS gpa_upper NUMERIC;
COMMENT ON COLUMN schools.gpa_upper IS 'GPA 75th percentile';

-- Average net price (general)
ALTER TABLE schools ADD COLUMN IF NOT EXISTS average_net_price NUMERIC;
COMMENT ON COLUMN schools.average_net_price IS 'Average net price (all students)';

-- Location string (City, State)
ALTER TABLE schools ADD COLUMN IF NOT EXISTS location VARCHAR(255);
COMMENT ON COLUMN schools.location IS 'City, State formatted location';

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_schools_name ON schools(name);
CREATE INDEX IF NOT EXISTS idx_schools_state_code ON schools(state_code);
CREATE INDEX IF NOT EXISTS idx_schools_acceptance_rate ON schools(acceptance_rate);
CREATE INDEX IF NOT EXISTS idx_schools_type ON schools(type);
CREATE INDEX IF NOT EXISTS idx_schools_median_earnings ON schools(median_earnings_10yr);
CREATE INDEX IF NOT EXISTS idx_schools_net_price_0_30k ON schools(net_price_0_30k);

-- Verify columns were added
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'schools'
  AND column_name IN (
    'median_debt_at_graduation',
    'median_earnings_10yr',
    'financial_aid_generosity',
    'completion_rate_4yr',
    'net_price_0_30k',
    'net_price_30_48k',
    'net_price_48_75k',
    'net_price_75_110k',
    'net_price_110k_plus',
    'pct_students_pell_grant',
    'pct_undergrads_federal_loan'
  )
ORDER BY column_name;
