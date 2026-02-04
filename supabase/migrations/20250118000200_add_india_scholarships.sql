-- Add India-specific scholarships to scholarships table
-- Note: Assumes scholarships table already exists with columns:
-- id, name, organization, amount_min, amount_max, deadline, etc.

-- Add columns if they don't exist
ALTER TABLE scholarships
  ADD COLUMN IF NOT EXISTS organization text,
  ADD COLUMN IF NOT EXISTS amount_min integer,
  ADD COLUMN IF NOT EXISTS amount_max integer,
  ADD COLUMN IF NOT EXISTS deadline date,
  ADD COLUMN IF NOT EXISTS application_opens date,
  ADD COLUMN IF NOT EXISTS eligibility_criteria jsonb,
  ADD COLUMN IF NOT EXISTS requirements text[],
  ADD COLUMN IF NOT EXISTS essay_required boolean,
  ADD COLUMN IF NOT EXISTS estimated_hours integer,
  ADD COLUMN IF NOT EXISTS effort_level text,
  ADD COLUMN IF NOT EXISTS categories text[],
  ADD COLUMN IF NOT EXISTS scholarship_type text,
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS website_url text,
  ADD COLUMN IF NOT EXISTS specifically_for_india boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS for_international_students boolean DEFAULT false;

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_scholarships_india ON scholarships(specifically_for_india, for_international_students);

-- Insert India-specific scholarships
-- Note: These are example scholarships. In production, you would load from a CSV or API.

INSERT INTO scholarships (
  name,
  organization,
  amount_min,
  amount_max,
  deadline,
  application_opens,
  eligibility_criteria,
  requirements,
  essay_required,
  estimated_hours,
  effort_level,
  categories,
  scholarship_type,
  description,
  website_url,
  specifically_for_india,
  for_international_students
) VALUES
(
  'Fulbright-Nehru Master''s Fellowships',
  'USIEF (United States-India Educational Foundation)',
  40000,
  60000,
  '2025-06-01',
  '2025-02-01',
  '{"citizenship": ["India"], "age_limit": 30, "academic_requirements": ["Bachelor''s degree", "Minimum 55% marks"], "financial_need": false}'::jsonb,
  to_jsonb(ARRAY['Online application', 'Academic transcripts', '3 recommendation letters', 'Statement of purpose']),
  true,
  20,
  'high',
  ARRAY['merit', 'fellowship', 'graduate'],
  'national',
  'Fully funded master''s degree fellowships for Indian students to study in the US.',
  'https://www.usief.org.in',
  true,
  true
),
(
  'Tata Scholarship (Cornell University)',
  'Tata Education and Development Trust',
  20000,
  30000,
  NULL,
  NULL,
  '{"citizenship": ["India"], "academic_requirements": ["Admitted to Cornell University", "Financial need"], "financial_need": true}'::jsonb,
  to_jsonb(ARRAY['Cornell admission', 'Financial aid application']),
  false,
  5,
  'low',
  ARRAY['institutional', 'need-based'],
  'institutional',
  'Annual scholarship for Indian students at Cornell University.',
  'https://www.cornell.edu',
  true,
  true
),
(
  'Inlaks Shivdasani Foundation Scholarships',
  'Inlaks Shivdasani Foundation',
  80000,
  120000,
  '2025-03-31',
  '2025-01-01',
  '{"citizenship": ["India"], "age_limit": 30, "academic_requirements": ["Strong academic record", "Bachelor''s degree"]}'::jsonb,
  to_jsonb(ARRAY['Application form', 'Academic transcripts', 'Recommendation letters']),
  true,
  15,
  'high',
  ARRAY['merit', 'fellowship'],
  'foundation',
  'Prestigious scholarships for Indian students pursuing graduate studies abroad.',
  'https://www.inlaksfoundation.org',
  true,
  true
),
(
  'Aga Khan Foundation International Scholarship',
  'Aga Khan Foundation',
  30000,
  50000,
  '2025-03-31',
  '2025-01-01',
  '{"citizenship": ["India", "Bangladesh", "Pakistan"], "academic_requirements": ["Strong academic record"], "financial_need": true}'::jsonb,
  to_jsonb(ARRAY['Application form', 'Academic transcripts', 'Admission letter']),
  true,
  12,
  'medium',
  ARRAY['merit', 'need-based'],
  'foundation',
  'Merit and need-based scholarships for outstanding students from select countries.',
  'https://www.akdn.org',
  true,
  true
),
(
  'Narotam Sekhsaria Foundation Scholarships',
  'Narotam Sekhsaria Foundation',
  50000,
  80000,
  '2025-03-15',
  '2025-01-01',
  '{"citizenship": ["India"], "age_limit": 30, "academic_requirements": ["Strong academic record", "Bachelor''s degree"]}'::jsonb,
  to_jsonb(ARRAY['Application form', 'Academic transcripts', 'Recommendation letters']),
  true,
  15,
  'high',
  ARRAY['merit', 'leadership'],
  'foundation',
  'Merit-based scholarships for Indian students pursuing postgraduate studies.',
  'https://www.nsfoundation.co.in',
  true,
  true
),
(
  'JN Tata Endowment Scholarship',
  'JN Tata Endowment',
  10000,
  25000,
  '2025-03-15',
  '2025-01-01',
  '{"citizenship": ["India"], "age_limit": 45, "academic_requirements": ["Strong academic record"]}'::jsonb,
  to_jsonb(ARRAY['Application form', 'Academic transcripts', 'Admission letter']),
  true,
  10,
  'medium',
  ARRAY['merit'],
  'foundation',
  'Loan scholarships for Indian students pursuing higher studies abroad.',
  'https://www.jntataendowment.org',
  true,
  true
)
ON CONFLICT DO NOTHING;

-- Skip if already exists

-- Comments
COMMENT ON COLUMN scholarships.specifically_for_india IS 'True if scholarship is specifically for Indian students';
COMMENT ON COLUMN scholarships.for_international_students IS 'True if scholarship is open to international students';
