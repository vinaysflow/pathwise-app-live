-- Add Enriched Data Fields from College Scorecard
-- Generated: 2025-11-13

-- Add missing columns for enriched data
ALTER TABLE IF EXISTS public.schools
  ADD COLUMN IF NOT EXISTS locale text,                        -- City, Suburb, Town, Rural
  ADD COLUMN IF NOT EXISTS carnegie_size_setting text,         -- Combined size + setting
  ADD COLUMN IF NOT EXISTS religious_affiliation text,         -- Catholic, Jewish, None, etc.
  ADD COLUMN IF NOT EXISTS pell_grant_rate numeric,            -- % students on Pell grants
  ADD COLUMN IF NOT EXISTS median_family_income integer,       -- Student median family income
  ADD COLUMN IF NOT EXISTS first_generation_share numeric,     -- % first-generation students
  ADD COLUMN IF NOT EXISTS part_time_share numeric,            -- % part-time students
  ADD COLUMN IF NOT EXISTS over_23_share numeric,              -- % students over 23
  ADD COLUMN IF NOT EXISTS women_share numeric,                -- % women
  ADD COLUMN IF NOT EXISTS veteran_share numeric,              -- % veterans

  -- Earnings data (separate columns for easier querying)
  ADD COLUMN IF NOT EXISTS median_earnings_6_yrs integer,      -- 6 years after entry
  ADD COLUMN IF NOT EXISTS median_earnings_8_yrs integer,      -- 8 years after entry
  ADD COLUMN IF NOT EXISTS median_earnings_10_yrs integer,     -- 10 years after entry

  -- Loan/debt data
  ADD COLUMN IF NOT EXISTS median_debt_completers integer,     -- Median debt for graduates
  ADD COLUMN IF NOT EXISTS three_year_repayment_rate numeric,  -- % repaying loans after 3 years
  ADD COLUMN IF NOT EXISTS default_rate numeric;               -- Loan default rate

-- Create indexes for common queries
CREATE INDEX IF NOT EXISTS idx_schools_locale ON public.schools(locale);
CREATE INDEX IF NOT EXISTS idx_schools_religious_affiliation ON public.schools(religious_affiliation);
CREATE INDEX IF NOT EXISTS idx_schools_pell_grant_rate ON public.schools(pell_grant_rate);
CREATE INDEX IF NOT EXISTS idx_schools_median_earnings_10_yrs ON public.schools(median_earnings_10_yrs);

-- Add comments for documentation
COMMENT ON COLUMN public.schools.locale IS 'Campus setting: City, Suburb, Town, or Rural';
COMMENT ON COLUMN public.schools.programs IS 'JSONB: Major percentages (engineering, cs, business, etc.)';
COMMENT ON COLUMN public.schools.demographics IS 'JSONB: Race/ethnicity breakdown, gender balance';
COMMENT ON COLUMN public.schools.career_outcomes IS 'JSONB: Employment rates, salary by major';
COMMENT ON COLUMN public.schools.average_net_price_by_income IS 'JSONB: Real cost by income bracket';
