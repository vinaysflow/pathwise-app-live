-- Fix State Scholarship Restrictions
-- Add missing "states" field to eligibility_criteria for all state scholarships

-- California scholarships
UPDATE scholarships
SET eligibility_criteria = jsonb_set(
  COALESCE(eligibility_criteria, '{}'::jsonb),
  '{states}',
  '["CA"]'::jsonb
)
WHERE scholarship_type = 'state'
AND (name ILIKE '%Cal Grant%' OR name ILIKE '%California%' OR name ILIKE '%Golden State%' OR name ILIKE '%Middle Class%');

-- Arizona scholarships
UPDATE scholarships
SET eligibility_criteria = jsonb_set(
  COALESCE(eligibility_criteria, '{}'::jsonb),
  '{states}',
  '["AZ"]'::jsonb
)
WHERE scholarship_type = 'state'
AND name ILIKE '%Arizona%';

-- Colorado scholarships
UPDATE scholarships
SET eligibility_criteria = jsonb_set(
  COALESCE(eligibility_criteria, '{}'::jsonb),
  '{states}',
  '["CO"]'::jsonb
)
WHERE scholarship_type = 'state'
AND name ILIKE '%Colorado%';

-- Florida scholarships
UPDATE scholarships
SET eligibility_criteria = jsonb_set(
  COALESCE(eligibility_criteria, '{}'::jsonb),
  '{states}',
  '["FL"]'::jsonb
)
WHERE scholarship_type = 'state'
AND name ILIKE '%Florida%';

-- Georgia scholarships
UPDATE scholarships
SET eligibility_criteria = jsonb_set(
  COALESCE(eligibility_criteria, '{}'::jsonb),
  '{states}',
  '["GA"]'::jsonb
)
WHERE scholarship_type = 'state'
AND name ILIKE '%Georgia%';

-- Illinois scholarships
UPDATE scholarships
SET eligibility_criteria = jsonb_set(
  COALESCE(eligibility_criteria, '{}'::jsonb),
  '{states}',
  '["IL"]'::jsonb
)
WHERE scholarship_type = 'state'
AND name ILIKE '%Illinois%';

-- Michigan scholarships
UPDATE scholarships
SET eligibility_criteria = jsonb_set(
  COALESCE(eligibility_criteria, '{}'::jsonb),
  '{states}',
  '["MI"]'::jsonb
)
WHERE scholarship_type = 'state'
AND name ILIKE '%Michigan%';

-- New York scholarships
UPDATE scholarships
SET eligibility_criteria = jsonb_set(
  COALESCE(eligibility_criteria, '{}'::jsonb),
  '{states}',
  '["NY"]'::jsonb
)
WHERE scholarship_type = 'state'
AND (name ILIKE '%NY%' OR name ILIKE '%New York%' OR name ILIKE '%Excelsior%' OR name ILIKE '%TAP%');

-- Texas scholarships
UPDATE scholarships
SET eligibility_criteria = jsonb_set(
  COALESCE(eligibility_criteria, '{}'::jsonb),
  '{states}',
  '["TX"]'::jsonb
)
WHERE scholarship_type = 'state'
AND (name ILIKE '%Texas%' OR name ILIKE '%TEXAS%');

-- Pennsylvania scholarships
UPDATE scholarships
SET eligibility_criteria = jsonb_set(
  COALESCE(eligibility_criteria, '{}'::jsonb),
  '{states}',
  '["PA"]'::jsonb
)
WHERE scholarship_type = 'state'
AND name ILIKE '%Pennsylvania%';

-- Ohio scholarships
UPDATE scholarships
SET eligibility_criteria = jsonb_set(
  COALESCE(eligibility_criteria, '{}'::jsonb),
  '{states}',
  '["OH"]'::jsonb
)
WHERE scholarship_type = 'state'
AND name ILIKE '%Ohio%';

-- North Carolina scholarships
UPDATE scholarships
SET eligibility_criteria = jsonb_set(
  COALESCE(eligibility_criteria, '{}'::jsonb),
  '{states}',
  '["NC"]'::jsonb
)
WHERE scholarship_type = 'state'
AND name ILIKE '%North Carolina%';

-- Verify fix
SELECT
  name,
  eligibility_criteria->>'states' as states,
  scholarship_type
FROM scholarships
WHERE scholarship_type = 'state'
ORDER BY name
LIMIT 30;

-- Count fixed scholarships
SELECT
  COUNT(*) as total_state_scholarships,
  COUNT(CASE WHEN eligibility_criteria->'states' IS NOT NULL THEN 1 END) as with_state_restriction,
  COUNT(CASE WHEN eligibility_criteria->'states' IS NULL THEN 1 END) as still_missing
FROM scholarships
WHERE scholarship_type = 'state';
