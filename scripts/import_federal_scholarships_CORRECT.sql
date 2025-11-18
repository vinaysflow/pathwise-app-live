-- Import Federal Aid Programs - CORRECT VERSION
-- Run this in Supabase SQL Editor
-- Fixed: eligibility_criteria and requirements are JSONB, not TEXT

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
  'Grant for undergraduate students with exceptional financial need',
  '{"income": "low", "need_based": true}'::jsonb,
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
  'Grant for undergraduate students with exceptional financial need',
  '{"income": "low", "need_based": true}'::jsonb,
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
  'Grant for students who plan to teach in high-need field at low-income school',
  '{"majors": ["education"], "commitment_required": true}'::jsonb,
  true,
  'https://studentaid.gov/understand-aid/types/grants/teach',
  '{"application": "FAFSA and TEACH Grant Agreement", "need_based": false, "merit_based": true}'::jsonb,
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
  'Grant for students whose parent or guardian died in Iraq or Afghanistan military service',
  '{"demographics": ["military-family"], "parent_deceased": true}'::jsonb,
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
  'Work-study program for students with financial need',
  '{"income": "low", "need_based": true}'::jsonb,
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
  'Federal loan for undergraduate students with financial need',
  '{"income": "low", "need_based": true, "type": "loan"}'::jsonb,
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
  'Federal loan for all students (no need requirement)',
  '{"type": "loan"}'::jsonb,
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
  'Federal loan for parents of dependent undergraduate students',
  '{"type": "loan", "for_parents": true}'::jsonb,
  true,
  'https://studentaid.gov/understand-aid/types/loans/plus',
  '{"application": "FAFSA and PLUS application", "need_based": false, "merit_based": false}'::jsonb,
  ARRAY['federal', 'loan', 'parent']
) ON CONFLICT (name) DO NOTHING;

-- Verify import
SELECT COUNT(*) as federal_count FROM scholarships WHERE scholarship_type = 'federal';

-- Show imported programs
SELECT name, amount_max, scholarship_type FROM scholarships WHERE scholarship_type = 'federal' ORDER BY name;
