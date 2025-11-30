-- Fix Acceptance Rates - Multiply by 100 for incorrectly stored schools
--
-- Problem: Schools like Harvard, MIT, Princeton have rates stored as 0.00035 (0.035%)
-- when they should be 0.035 (3.5%)
--
-- This fixes by multiplying all rates < 0.01 by 100

-- First, check what will be updated
SELECT 
  name, 
  acceptance_rate as current_rate,
  (acceptance_rate * 100) as current_percent,
  (acceptance_rate * 100 * 100) as fixed_percent
FROM schools
WHERE acceptance_rate < 0.01
  AND acceptance_rate IS NOT NULL
ORDER BY acceptance_rate
LIMIT 20;

-- Then run the update
UPDATE schools
SET acceptance_rate = acceptance_rate * 100
WHERE acceptance_rate < 0.01
  AND acceptance_rate IS NOT NULL;

-- Verify the fix worked
SELECT 
  name, 
  acceptance_rate,
  (acceptance_rate * 100) as percent
FROM schools
WHERE name IN (
  'Harvard University',
  'Stanford University', 
  'Massachusetts Institute of Technology',
  'Princeton University',
  'Columbia University in the City of New York',
  'Fresno Pacific University',
  'Occidental College'
)
ORDER BY acceptance_rate;
