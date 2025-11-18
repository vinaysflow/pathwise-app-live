-- Add Financial Aid Data Columns to Schools Table
-- Copy ONLY the lines below this comment and paste in Supabase SQL Editor

ALTER TABLE schools ADD COLUMN IF NOT EXISTS median_debt_at_graduation NUMERIC;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS median_earnings_10yr NUMERIC;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS financial_aid_generosity NUMERIC;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS completion_rate_4yr NUMERIC;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS instructional_expenditure_per_fte NUMERIC;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS net_price_0_30k NUMERIC;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS net_price_30_48k NUMERIC;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS net_price_48_75k NUMERIC;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS net_price_75_110k NUMERIC;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS net_price_110k_plus NUMERIC;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS pct_students_pell_grant NUMERIC;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS pct_undergrads_federal_loan NUMERIC;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS zip_code VARCHAR(10);
ALTER TABLE schools ADD COLUMN IF NOT EXISTS gpa_lower NUMERIC;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS gpa_upper NUMERIC;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS average_net_price NUMERIC;
ALTER TABLE schools ADD COLUMN IF NOT EXISTS location VARCHAR(255);

CREATE INDEX IF NOT EXISTS idx_schools_name ON schools(name);
CREATE INDEX IF NOT EXISTS idx_schools_state_code ON schools(state_code);
CREATE INDEX IF NOT EXISTS idx_schools_acceptance_rate ON schools(acceptance_rate);
CREATE INDEX IF NOT EXISTS idx_schools_type ON schools(type);
CREATE INDEX IF NOT EXISTS idx_schools_median_earnings ON schools(median_earnings_10yr);
CREATE INDEX IF NOT EXISTS idx_schools_net_price_0_30k ON schools(net_price_0_30k);
