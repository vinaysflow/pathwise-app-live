-- Import Federal Aid Programs - SAFE VERSION
-- Checks for existing records first, then inserts only if not exists

-- Check if federal scholarships already exist
DO $$
BEGIN
  -- Federal Pell Grant
  IF NOT EXISTS (SELECT 1 FROM scholarships WHERE name = 'Federal Pell Grant') THEN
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
    );
    RAISE NOTICE '✅ Inserted: Federal Pell Grant';
  ELSE
    RAISE NOTICE '⏭️  Skipped: Federal Pell Grant (exists)';
  END IF;

  -- Federal SEOG
  IF NOT EXISTS (SELECT 1 FROM scholarships WHERE name = 'Federal Supplemental Educational Opportunity Grant (FSEOG)') THEN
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
    );
    RAISE NOTICE '✅ Inserted: Federal SEOG';
  ELSE
    RAISE NOTICE '⏭️  Skipped: Federal SEOG (exists)';
  END IF;

  -- TEACH Grant
  IF NOT EXISTS (SELECT 1 FROM scholarships WHERE name = 'Teacher Education Assistance for College and Higher Education (TEACH) Grant') THEN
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
    );
    RAISE NOTICE '✅ Inserted: TEACH Grant';
  ELSE
    RAISE NOTICE '⏭️  Skipped: TEACH Grant (exists)';
  END IF;

  -- Iraq and Afghanistan Service Grant
  IF NOT EXISTS (SELECT 1 FROM scholarships WHERE name = 'Iraq and Afghanistan Service Grant') THEN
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
    );
    RAISE NOTICE '✅ Inserted: Iraq and Afghanistan Service Grant';
  ELSE
    RAISE NOTICE '⏭️  Skipped: Iraq and Afghanistan Service Grant (exists)';
  END IF;

  -- Federal Work-Study
  IF NOT EXISTS (SELECT 1 FROM scholarships WHERE name = 'Federal Work-Study') THEN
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
    );
    RAISE NOTICE '✅ Inserted: Federal Work-Study';
  ELSE
    RAISE NOTICE '⏭️  Skipped: Federal Work-Study (exists)';
  END IF;

  -- Direct Subsidized Loan
  IF NOT EXISTS (SELECT 1 FROM scholarships WHERE name = 'Direct Subsidized Loan') THEN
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
    );
    RAISE NOTICE '✅ Inserted: Direct Subsidized Loan';
  ELSE
    RAISE NOTICE '⏭️  Skipped: Direct Subsidized Loan (exists)';
  END IF;

  -- Direct Unsubsidized Loan
  IF NOT EXISTS (SELECT 1 FROM scholarships WHERE name = 'Direct Unsubsidized Loan') THEN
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
    );
    RAISE NOTICE '✅ Inserted: Direct Unsubsidized Loan';
  ELSE
    RAISE NOTICE '⏭️  Skipped: Direct Unsubsidized Loan (exists)';
  END IF;

  -- Direct PLUS Loan (Parent)
  IF NOT EXISTS (SELECT 1 FROM scholarships WHERE name = 'Direct PLUS Loan (Parent)') THEN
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
    );
    RAISE NOTICE '✅ Inserted: Direct PLUS Loan (Parent)';
  ELSE
    RAISE NOTICE '⏭️  Skipped: Direct PLUS Loan (Parent) (exists)';
  END IF;

END $$;

-- Verify import
SELECT COUNT(*) as federal_count FROM scholarships WHERE scholarship_type = 'federal';

-- Show all federal programs
SELECT name, amount_max, scholarship_type FROM scholarships WHERE scholarship_type = 'federal' ORDER BY name;
