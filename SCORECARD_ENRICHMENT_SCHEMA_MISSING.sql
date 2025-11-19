-- Add only the MISSING columns (some already exist from previous import)

ALTER TABLE schools
ADD COLUMN IF NOT EXISTS net_price_public DECIMAL(10, 2),
ADD COLUMN IF NOT EXISTS net_price_private DECIMAL(10, 2),
ADD COLUMN IF NOT EXISTS cost_of_attendance DECIMAL(10, 2),
ADD COLUMN IF NOT EXISTS graduation_rate DECIMAL(5, 4),
ADD COLUMN IF NOT EXISTS pct_with_federal_loans DECIMAL(5, 4);

-- Add comments
COMMENT ON COLUMN schools.net_price_public IS 'Average net price for public schools (NPT4_PUB)';
COMMENT ON COLUMN schools.net_price_private IS 'Average net price for private schools (NPT4_PRIV)';
COMMENT ON COLUMN schools.cost_of_attendance IS 'Total cost of attendance - COSTT4_A';
COMMENT ON COLUMN schools.graduation_rate IS 'Completion rate within 150% time (6 years) - C150_4';
COMMENT ON COLUMN schools.pct_with_federal_loans IS 'Percentage receiving federal loans - PCTFLOAN';

-- Note: These fields already exist from previous import:
-- - net_price_0_30k (NPT41_PUB/PRIV)
-- - net_price_30_48k (NPT42_PUB/PRIV)
-- - net_price_48_75k (NPT43_PUB/PRIV)
-- - net_price_75_110k (NPT44_PUB/PRIV)
-- - net_price_110k_plus (NPT45_PUB/PRIV)
-- - tuition_in_state (TUITIONFEE_IN)
-- - tuition_out_of_state (TUITIONFEE_OUT)
-- - retention_rate (RET_FT4)
