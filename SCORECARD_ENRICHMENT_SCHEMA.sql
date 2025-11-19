-- College Scorecard Data Enrichment - Schema Changes
-- Phase 1: Financial Data (Critical)
-- Phase 2: Student Outcomes (Critical)

-- Run this in Supabase SQL Editor to add new columns

ALTER TABLE schools
-- Phase 1: Financial Data
ADD COLUMN IF NOT EXISTS net_price_public DECIMAL(10, 2),
ADD COLUMN IF NOT EXISTS net_price_private DECIMAL(10, 2),
ADD COLUMN IF NOT EXISTS net_price_0_30k DECIMAL(10, 2),      -- $0-30K family income
ADD COLUMN IF NOT EXISTS net_price_30_48k DECIMAL(10, 2),     -- $30K-48K
ADD COLUMN IF NOT EXISTS net_price_48_75k DECIMAL(10, 2),     -- $48K-75K
ADD COLUMN IF NOT EXISTS net_price_75_110k DECIMAL(10, 2),    -- $75K-110K
ADD COLUMN IF NOT EXISTS net_price_110k_plus DECIMAL(10, 2),  -- $110K+
ADD COLUMN IF NOT EXISTS tuition_in_state DECIMAL(10, 2),
ADD COLUMN IF NOT EXISTS tuition_out_of_state DECIMAL(10, 2),
ADD COLUMN IF NOT EXISTS cost_of_attendance DECIMAL(10, 2),

-- Phase 2: Student Outcomes
ADD COLUMN IF NOT EXISTS graduation_rate DECIMAL(5, 4),       -- 6-year completion rate (0.0-1.0)
ADD COLUMN IF NOT EXISTS retention_rate DECIMAL(5, 4),        -- 1st year retention (0.0-1.0)
ADD COLUMN IF NOT EXISTS pct_with_federal_loans DECIMAL(5, 4); -- % receiving federal loans (0.0-1.0)

-- Add comments for documentation
COMMENT ON COLUMN schools.net_price_public IS 'Average net price for public schools (all income levels)';
COMMENT ON COLUMN schools.net_price_private IS 'Average net price for private schools (all income levels)';
COMMENT ON COLUMN schools.net_price_0_30k IS 'Net price for families earning $0-$30,000';
COMMENT ON COLUMN schools.net_price_30_48k IS 'Net price for families earning $30,001-$48,000';
COMMENT ON COLUMN schools.net_price_48_75k IS 'Net price for families earning $48,001-$75,000';
COMMENT ON COLUMN schools.net_price_75_110k IS 'Net price for families earning $75,001-$110,000';
COMMENT ON COLUMN schools.net_price_110k_plus IS 'Net price for families earning $110,001+';
COMMENT ON COLUMN schools.tuition_in_state IS 'In-state tuition and fees (annual)';
COMMENT ON COLUMN schools.tuition_out_of_state IS 'Out-of-state tuition and fees (annual)';
COMMENT ON COLUMN schools.cost_of_attendance IS 'Total cost of attendance (tuition + room + board + books + fees)';
COMMENT ON COLUMN schools.graduation_rate IS 'Completion rate within 150% time (6 years for 4-year degree)';
COMMENT ON COLUMN schools.retention_rate IS 'First-year retention rate (full-time students)';
COMMENT ON COLUMN schools.pct_with_federal_loans IS 'Percentage of students receiving federal student loans';

-- Field Mappings from College Scorecard:
-- NPT4_PUB -> net_price_public
-- NPT4_PRIV -> net_price_private
-- NPT41_PUB/PRIV -> net_price_0_30k (use public if available, else private)
-- NPT42_PUB/PRIV -> net_price_30_48k
-- NPT43_PUB/PRIV -> net_price_48_75k
-- NPT44_PUB/PRIV -> net_price_75_110k
-- NPT45_PUB/PRIV -> net_price_110k_plus
-- TUITIONFEE_IN -> tuition_in_state
-- TUITIONFEE_OUT -> tuition_out_of_state
-- COSTT4_A -> cost_of_attendance
-- C150_4 -> graduation_rate
-- RET_FT4 -> retention_rate
-- PCTFLOAN -> pct_with_federal_loans
