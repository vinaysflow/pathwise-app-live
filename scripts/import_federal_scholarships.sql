-- Import Federal Aid Programs
-- Run this in Supabase SQL Editor to add 8 federal programs

-- Federal Pell Grant
INSERT INTO scholarships (
  name, scholarship_type, amount_min, amount_max,
  description, eligibility_criteria, renewable, application_url,
  requirements, categories
) VALUES (
  'Federal Pell Grant',
  'federal',
  750,
  7395,
  'Grant - Undergraduate students with exceptional financial need',
  'Undergraduate students with exceptional financial need',
  true,
  'https://studentaid.gov/understand-aid/types/grants/pell',
  '{"application": "FAFSA", "need_based": true, "merit_based": false}'::jsonb,
  ARRAY['federal', 'financial-aid', 'need-based']
) ON CONFLICT (name) DO NOTHING;

-- Federal SEOG
INSERT INTO scholarships (
  name, scholarship_type, amount_min, amount_max,
  description, eligibility_criteria, renewable, application_url,
  requirements, categories
) VALUES (
  'Federal Supplemental Educational Opportunity Grant (FSEOG)',
  'federal',
  100,
  4000,
  'Grant - Undergraduate students with exceptional financial need',
  'Undergraduate students with exceptional financial need',
  true,
  'https://studentaid.gov/understand-aid/types/grants/fseog',
  '{"application": "FAFSA", "need_based": true, "merit_based": false}'::jsonb,
  ARRAY['federal', 'financial-aid', 'need-based']
) ON CONFLICT (name) DO NOTHING;

-- TEACH Grant
INSERT INTO scholarships (
  name, scholarship_type, amount_min, amount_max,
  description, eligibility_criteria, renewable, application_url,
  requirements, categories
) VALUES (
  'Teacher Education Assistance for College and Higher Education (TEACH) Grant',
  'federal',
  4000,
  4000,
  'Grant - Students who plan to teach in high-need field at low-income school',
  'Students who plan to teach in high-need field at low-income school',
  true,
  'https://studentaid.gov/understand-aid/types/grants/teach',
  '{"application": "FAFSA + TEACH Grant Agreement", "need_based": false, "merit_based": true}'::jsonb,
  ARRAY['federal', 'financial-aid', 'teaching']
) ON CONFLICT (name) DO NOTHING;

-- Iraq and Afghanistan Service Grant
INSERT INTO scholarships (
  name, scholarship_type, amount_min, amount_max,
  description, eligibility_criteria, renewable, application_url,
  requirements, categories
) VALUES (
  'Iraq and Afghanistan Service Grant',
  'federal',
  7395,
  7395,
  'Grant - Students whose parent/guardian died in Iraq or Afghanistan military service',
  'Students whose parent/guardian died in Iraq or Afghanistan military service',
  true,
  'https://studentaid.gov/understand-aid/types/grants/iraq-afghanistan-service',
  '{"application": "FAFSA", "need_based": true, "merit_based": false}'::jsonb,
  ARRAY['federal', 'financial-aid', 'military']
) ON CONFLICT (name) DO NOTHING;

-- Federal Work-Study
INSERT INTO scholarships (
  name, scholarship_type, amount_min, amount_max,
  description, eligibility_criteria, renewable, application_url,
  requirements, categories
) VALUES (
  'Federal Work-Study',
  'federal',
  NULL,
  NULL,
  'Work-Study - Students with financial need',
  'Students with financial need',
  true,
  'https://studentaid.gov/understand-aid/types/work-study',
  '{"application": "FAFSA", "need_based": true, "merit_based": false}'::jsonb,
  ARRAY['federal', 'financial-aid', 'work-study']
) ON CONFLICT (name) DO NOTHING;

-- Direct Subsidized Loan
INSERT INTO scholarships (
  name, scholarship_type, amount_min, amount_max,
  description, eligibility_criteria, renewable, application_url,
  requirements, categories
) VALUES (
  'Direct Subsidized Loan',
  'federal',
  3500,
  5500,
  'Loan - Undergraduate students with financial need',
  'Undergraduate students with financial need',
  true,
  'https://studentaid.gov/understand-aid/types/loans/subsidized-unsubsidized',
  '{"application": "FAFSA", "need_based": true, "merit_based": false}'::jsonb,
  ARRAY['federal', 'loan', 'need-based']
) ON CONFLICT (name) DO NOTHING;

-- Direct Unsubsidized Loan
INSERT INTO scholarships (
  name, scholarship_type, amount_min, amount_max,
  description, eligibility_criteria, renewable, application_url,
  requirements, categories
) VALUES (
  'Direct Unsubsidized Loan',
  'federal',
  5500,
  12500,
  'Loan - All students (no need requirement)',
  'All students (no need requirement)',
  true,
  'https://studentaid.gov/understand-aid/types/loans/subsidized-unsubsidized',
  '{"application": "FAFSA", "need_based": false, "merit_based": false}'::jsonb,
  ARRAY['federal', 'loan']
) ON CONFLICT (name) DO NOTHING;

-- Direct PLUS Loan (Parent)
INSERT INTO scholarships (
  name, scholarship_type, amount_min, amount_max,
  description, eligibility_criteria, renewable, application_url,
  requirements, categories
) VALUES (
  'Direct PLUS Loan (Parent)',
  'federal',
  NULL,
  NULL,
  'Loan - Parents of dependent undergraduate students',
  'Parents of dependent undergraduate students',
  true,
  'https://studentaid.gov/understand-aid/types/loans/plus',
  '{"application": "FAFSA + PLUS application", "need_based": false, "merit_based": false}'::jsonb,
  ARRAY['federal', 'loan', 'parent']
) ON CONFLICT (name) DO NOTHING;

-- Verify import
SELECT COUNT(*) as federal_count FROM scholarships WHERE scholarship_type = 'federal';

-- Show imported programs
SELECT name, amount_max, scholarship_type FROM scholarships WHERE scholarship_type = 'federal' ORDER BY name;
