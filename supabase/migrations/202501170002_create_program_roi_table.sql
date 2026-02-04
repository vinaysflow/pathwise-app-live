-- Program-Level ROI Table
-- Based on Full ROI Dataset.csv (30,000+ program ROI records)
-- Phase 1: Create schema for program-specific ROI data

CREATE TABLE IF NOT EXISTS program_roi (
  id uuid PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
  
  -- School Identification
  unit_id text NOT NULL,
  institution_name text,
  state text,
  state_fips_code text,
  
  -- Program Identification
  program_cip_code text NOT NULL,
  program_name text,
  program_category text,
  
  -- School Metadata
  control text, -- Public/Private
  carnegie_classification text,
  admissions_rate numeric,
  credential_level integer,
  credential_level_description text,
  cohort_count integer,
  
  -- Cost Data
  annual_net_tuition_cost numeric,
  four_year_net_tuition_cost numeric,
  annual_education_spending numeric,
  four_year_education_spending numeric,
  
  -- Completion Outcomes
  completion_4yr numeric, -- Share who graduate in 4 years
  completion_5yr numeric, -- Share who graduate in 5 years
  completion_6yr numeric, -- Share who graduate in 6 years
  transfer_out_rate numeric,
  still_enrolled_rate numeric,
  no_longer_enrolled_rate numeric,
  
  -- ROI Metrics
  lifetime_roi numeric, -- Lifetime return on investment
  roi_age_positive integer, -- Age at which ROI turns positive
  roi_rank integer, -- Rank of program by ROI
  absolute_earnings_increase numeric,
  percentage_earnings_increase numeric,
  
  -- ROI Scenarios
  roi_5_years numeric, -- ROI if student takes 5 years
  roi_6_years numeric, -- ROI if student takes 6 years
  roi_dropout numeric, -- ROI if student drops out
  roi_weighted numeric, -- ROI weighted by completion outcomes
  roi_based_on_spending numeric, -- ROI based on education spending
  roi_5yr_spending numeric,
  roi_6yr_spending numeric,
  roi_dropout_spending numeric,
  roi_weighted_spending numeric,
  
  -- Earnings by Age (23-64)
  earnings_23_25 numeric,
  earnings_26_28 numeric,
  earnings_29_31 numeric,
  earnings_32_34 numeric,
  earnings_35_37 numeric,
  earnings_38_40 numeric,
  earnings_41_43 numeric,
  earnings_44_46 numeric,
  earnings_47_49 numeric,
  earnings_50_52 numeric,
  earnings_53_55 numeric,
  earnings_56_58 numeric,
  earnings_59_61 numeric,
  earnings_62_64 numeric,
  
  -- Counterfactual Earnings (without degree)
  counterfactual_19_20 numeric,
  counterfactual_21_22 numeric,
  counterfactual_23_24 numeric,
  counterfactual_26_28 numeric,
  counterfactual_29_31 numeric,
  counterfactual_32_34 numeric,
  counterfactual_35_37 numeric,
  counterfactual_38_40 numeric,
  counterfactual_41_43 numeric,
  counterfactual_44_46 numeric,
  counterfactual_47_49 numeric,
  counterfactual_50_52 numeric,
  counterfactual_53_55 numeric,
  counterfactual_56_58 numeric,
  counterfactual_59_61 numeric,
  counterfactual_62_64 numeric,
  
  -- Metadata
  results_available boolean DEFAULT true,
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now()
);

-- Indexes for fast lookups
CREATE INDEX IF NOT EXISTS idx_program_roi_unit_id ON program_roi(unit_id);
CREATE INDEX IF NOT EXISTS idx_program_roi_cip_code ON program_roi(program_cip_code);
CREATE INDEX IF NOT EXISTS idx_program_roi_category ON program_roi(program_category);
CREATE INDEX IF NOT EXISTS idx_program_roi_lifetime_roi ON program_roi(lifetime_roi);
CREATE INDEX IF NOT EXISTS idx_program_roi_state ON program_roi(state);
CREATE INDEX IF NOT EXISTS idx_program_roi_school_program ON program_roi(unit_id, program_cip_code);

-- Foreign key to schools table (if college_scorecard_id exists)
-- Note: This will fail if schools table doesn't have college_scorecard_id column
-- ALTER TABLE program_roi ADD CONSTRAINT fk_program_roi_school 
--   FOREIGN KEY (unit_id) REFERENCES schools(college_scorecard_id);

-- Comments for documentation
COMMENT ON TABLE program_roi IS 'Program-level ROI data from Full ROI Dataset - enables major-specific ROI matching';
COMMENT ON COLUMN program_roi.lifetime_roi IS 'Lifetime return on investment for this program at this school';
COMMENT ON COLUMN program_roi.roi_age_positive IS 'Age at which ROI becomes positive (investment pays off)';
COMMENT ON COLUMN program_roi.program_cip_code IS 'CIP code for program/major (Classification of Instructional Programs)';
