-- Add demonstrated_interest_importance column to schools table.
-- Maps directly to CDS Section C7 response categories.
-- ~25% of US colleges rate demonstrated interest as "moderate" to "considerable"
-- importance in admissions decisions.

ALTER TABLE schools
  ADD COLUMN IF NOT EXISTS demonstrated_interest_importance TEXT
    DEFAULT 'unknown'
    CHECK (demonstrated_interest_importance IN (
      'very_important', 'important', 'considered', 'not_considered', 'unknown'
    ));

COMMENT ON COLUMN schools.demonstrated_interest_importance
  IS 'CDS Section C7: Level of importance of demonstrated interest in admissions decisions';
