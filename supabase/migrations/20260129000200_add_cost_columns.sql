-- Add missing cost columns to schools table
-- These columns will store additional cost data from College Scorecard API

ALTER TABLE schools
  ADD COLUMN IF NOT EXISTS books_supplies NUMERIC,
  ADD COLUMN IF NOT EXISTS other_expenses NUMERIC;

-- Add comments for documentation
COMMENT ON COLUMN schools.room_and_board IS 'Annual room and board cost (on-campus)';
COMMENT ON COLUMN schools.books_supplies IS 'Estimated annual cost of books and supplies';
COMMENT ON COLUMN schools.other_expenses IS 'Other annual expenses (personal, transportation, etc.)';

-- Note: room_and_board column already exists, just needs to be populated
