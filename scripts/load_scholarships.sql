-- ============================================================================
-- SCHOLARSHIP DATA
-- Generated from ScholarshipDatabase.ts
-- Total scholarships: 142
-- Generated at: 2025-11-02T19:24:46.006Z
-- ============================================================================

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '3845ca7b-0272-4f6b-b701-19fb8a420703',
  'Gates Millennium Scholars Program',
  25000,
  25000,
  '2026-09-15',
  true,
  4,
  'high',
  8,
  'https://www.gmsp.org/apply',
  '{"gpa":3.3,"demographics":["urm","first-gen"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['academic', 'need-based', 'diversity'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'f6cac8bb-a3d7-4302-b2b3-d5cc592b5dc7',
  'Coca-Cola Scholars Program',
  20000,
  20000,
  '2026-10-31',
  false,
  1,
  'high',
  6,
  'https://www.coca-colascholarsfoundation.org/',
  '{"gpa":3,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['academic', 'leadership'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '8e138d65-0b40-4ae0-b9a1-97ecac4d8aa7',
  'Jack Kent Cooke Foundation College Scholarship',
  40000,
  40000,
  '2026-09-15',
  true,
  4,
  'high',
  12,
  'https://www.jkcf.org/',
  '{"gpa":3.5,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['academic', 'need-based'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'e36903ba-5efd-45bf-b3f6-f5c9636f0681',
  'Google Lime Scholarship',
  10000,
  10000,
  '2026-12-15',
  true,
  1,
  'medium',
  4,
  'https://www.google.com/scholarships/',
  '{"gpa":3,"demographics":["disability"],"majors":["Computer Science","Engineering","Technology"],"income":"any"}'::jsonb,
  ARRAY['stem', 'diversity'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'a5cf1943-2e64-4369-b30c-8723519b7188',
  'Society of Women Engineers Scholarship',
  5000,
  5000,
  '2026-02-15',
  true,
  4,
  'medium',
  3,
  'https://swe.org/scholarships/',
  '{"gpa":3,"demographics":["female"],"majors":["Engineering"],"income":"any"}'::jsonb,
  ARRAY['stem', 'diversity'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '47d5e885-9411-42bc-9c71-575c91af4180',
  'AFCEA STEM Major Scholarship',
  5000,
  5000,
  '2026-03-15',
  false,
  1,
  'low',
  2,
  'https://www.afcea.org/scholarships',
  '{"gpa":3,"demographics":["all"],"majors":["Engineering","Computer Science","Mathematics","Physics"],"income":"any"}'::jsonb,
  ARRAY['stem'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '29908d38-8a75-41d9-9396-8351d421a48e',
  'Hispanic Scholarship Fund',
  5000,
  5000,
  '2026-03-30',
  true,
  4,
  'medium',
  3,
  'https://www.hsf.net/',
  '{"gpa":3,"demographics":["hispanic"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['diversity', 'academic'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'ed0f3273-3014-4f66-b879-a879966b5736',
  'United Negro College Fund Scholarship',
  5000,
  5000,
  '2026-04-15',
  true,
  4,
  'medium',
  3,
  'https://uncf.org/scholarships',
  '{"gpa":2.5,"demographics":["african_american"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['diversity', 'academic'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '3437c482-91cc-4a0a-b171-153d8abd6223',
  'Scholastic Art & Writing Awards',
  10000,
  10000,
  '2026-01-10',
  false,
  1,
  'high',
  8,
  'https://www.artandwriting.org/',
  '{"gpa":0,"demographics":["all"],"majors":["Arts","Writing","English"],"income":"any"}'::jsonb,
  ARRAY['arts', 'creative'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '79ac5311-e489-4b25-8bf1-7d5468acdbf7',
  'Niche $500 No Essay Scholarship',
  500,
  500,
  '2026-06-30',
  false,
  1,
  'low',
  0.1,
  'https://www.niche.com/colleges/scholarships/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['quick-win'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '4f073bd5-7d5c-4b6b-af80-8ce8256b6435',
  'Unigo $10K Scholarship',
  10000,
  10000,
  '2026-12-31',
  false,
  1,
  'low',
  0.5,
  'https://www.unigo.com/scholarships',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['quick-win'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'a9990432-170d-402f-99c8-e671c0171a93',
  'NCAA Division I Athletic Scholarship',
  30000,
  30000,
  '2026-11-01',
  true,
  4,
  'high',
  20,
  'https://www.ncaa.org/sports/2015/6/9/scholarships.aspx',
  '{"gpa":2.3,"demographics":["all"],"majors":["all"],"athletic":true,"income":"any"}'::jsonb,
  ARRAY['athletic'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '8d17b5fc-31e3-4909-beaa-28a298aca197',
  'American Association of Colleges of Nursing Scholarship',
  3000,
  3000,
  '2026-04-01',
  false,
  1,
  'medium',
  3,
  'https://www.aacnnursing.org/students/financial-aid',
  '{"gpa":3.25,"demographics":["all"],"majors":["Nursing"],"income":"any"}'::jsonb,
  ARRAY['career-specific'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '3e1f4534-1648-4379-abb9-6636d647feeb',
  'AICPA Accounting Scholarship',
  5000,
  5000,
  '2026-03-01',
  true,
  3,
  'medium',
  4,
  'https://www.aicpa.org/membership/join/scholarships.html',
  '{"gpa":3,"demographics":["all"],"majors":["Accounting","Business"],"income":"any"}'::jsonb,
  ARRAY['career-specific'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'ec06af49-d0b9-4ccb-86a1-88cb70e227fe',
  'Prudential Spirit of Community Award',
  5000,
  5000,
  '2026-11-01',
  false,
  1,
  'high',
  6,
  'https://spirit.prudential.com/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"service":true,"income":"any"}'::jsonb,
  ARRAY['community-service', 'leadership'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '9eb63446-4219-4e15-b923-0e5014f9b1e6',
  'Astronaut Scholarship Foundation',
  15000,
  15000,
  '2026-02-28',
  false,
  1,
  'high',
  10,
  'https://www.astronautscholarship.org/',
  '{"gpa":3.5,"demographics":["all"],"majors":["Engineering","Physics","Mathematics","Computer Science"],"income":"any"}'::jsonb,
  ARRAY['stem', 'academic'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '300a966b-8f65-4c70-8311-64a65f500323',
  'Davidson Fellows Scholarship',
  50000,
  50000,
  '2026-02-13',
  false,
  1,
  'high',
  15,
  'https://www.davidsongifted.org/fellows-scholarship',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['stem', 'research'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'e7d72cd7-211a-4c57-977b-225c13c4fea4',
  'Barry Goldwater Scholarship',
  7500,
  7500,
  '2026-01-27',
  false,
  1,
  'high',
  12,
  'https://goldwaterscholarship.gov/',
  '{"gpa":3.8,"demographics":["all"],"majors":["Biology","Chemistry","Physics","Mathematics","Engineering"],"income":"any"}'::jsonb,
  ARRAY['stem', 'research', 'academic'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'a7f25771-d35f-4a5d-8fdc-61dd632ba718',
  'Amazon Future Engineer Scholarship',
  40000,
  40000,
  '2026-01-26',
  true,
  4,
  'high',
  6,
  'https://www.amazonfutureengineer.com/scholarships',
  '{"gpa":3,"demographics":["all"],"majors":["Computer Science","Software Engineering"],"income":"any"}'::jsonb,
  ARRAY['stem', 'technology'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '1d10f584-960f-4fab-9688-4061bc38869e',
  'DECA Scholarship',
  5000,
  5000,
  '2026-03-15',
  false,
  1,
  'medium',
  4,
  'https://www.deca.org/high-school-programs/scholarships/',
  '{"gpa":3,"demographics":["all"],"majors":["Business","Marketing","Finance"],"income":"any"}'::jsonb,
  ARRAY['business', 'leadership'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '14d9bf73-ab82-435e-a935-4c52000726c9',
  'FBLA-PBL Scholarship',
  3000,
  3000,
  '2026-03-01',
  false,
  1,
  'medium',
  3,
  'https://www.fbla-pbl.org/awards/scholarships/',
  '{"gpa":3,"demographics":["all"],"majors":["Business","Management","Entrepreneurship"],"income":"any"}'::jsonb,
  ARRAY['business', 'leadership'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '1137fa9b-fc78-4704-8ce0-29dbf5592a95',
  'YoungArts Scholarship',
  10000,
  10000,
  '2026-10-14',
  false,
  1,
  'high',
  20,
  'https://www.youngarts.org/',
  '{"gpa":0,"demographics":["all"],"majors":["Fine Arts","Music","Theater","Dance","Writing"],"income":"any"}'::jsonb,
  ARRAY['arts', 'portfolio'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '4c3ffe02-aaef-41fd-a677-c3053cbd7483',
  'Cal Grant A',
  12570,
  12570,
  '2026-03-02',
  true,
  4,
  'low',
  2,
  'https://www.csac.ca.gov/cal-grants',
  '{"gpa":3,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '1b27a533-5548-4d1e-abd2-b6f6d606dc56',
  'Cal Grant B',
  1648,
  1648,
  '2026-03-02',
  true,
  4,
  'low',
  2,
  'https://www.csac.ca.gov/cal-grants',
  '{"gpa":2,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'dcc5860e-9d3d-452b-8676-d5b123d6bf7f',
  'Golden State Seal Merit Diploma Scholarship',
  2000,
  2000,
  '2026-03-01',
  false,
  1,
  'low',
  1,
  'https://www.cde.ca.gov/ta/tg/gw/goldenstate.asp',
  '{"gpa":3,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '0f3c256f-fc93-410d-804c-2f0e31fb23c6',
  'TEXAS Grant',
  5000,
  5000,
  '2026-01-15',
  true,
  4,
  'low',
  2,
  'https://www.thecb.state.tx.us/texas-grant',
  '{"gpa":2.5,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'ab699d0b-3e6d-4e94-9f5d-948f4d1444e5',
  'Texas Top 10% Scholarship',
  3000,
  3000,
  '2026-02-01',
  false,
  1,
  'low',
  1,
  'https://www.thecb.state.tx.us/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'f25aac25-1fcd-4201-8117-174ce9195f85',
  'Excelsior Scholarship (NY)',
  5500,
  5500,
  '2026-06-30',
  true,
  4,
  'low',
  2,
  'https://www.hesc.ny.gov/pay-for-college/apply-for-financial-aid/nys-grants-scholarships-awards/the-excelsior-scholarship.html',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"medium"}'::jsonb,
  ARRAY['state', 'tuition-free'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'b909ebf4-f150-4607-81d4-5e97b2399ec2',
  'Tuition Assistance Program (NY)',
  5665,
  5665,
  '2026-06-30',
  true,
  4,
  'low',
  2,
  'https://www.hesc.ny.gov/pay-for-college/apply-for-financial-aid/nys-grants-scholarships-awards/tuition-assistance-program-tap.html',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'ec33d36c-a63a-437d-ade6-e54238f8efa9',
  'Florida Bright Futures Academic Scholars',
  6500,
  6500,
  '2026-08-31',
  true,
  4,
  'low',
  2,
  'https://www.floridastudentfinancialaidsg.org/SAPHome/SAPHome',
  '{"gpa":3.5,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'c596236c-6523-4406-937a-e4b8ca379464',
  'Florida Bright Futures Medallion Scholars',
  4500,
  4500,
  '2026-08-31',
  true,
  4,
  'low',
  2,
  'https://www.floridastudentfinancialaidsg.org/SAPHome/SAPHome',
  '{"gpa":3,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'c6330e21-7bd3-4c6e-9212-b47aac800bf0',
  'Harvard Financial Aid Initiative',
  25000,
  25000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://college.harvard.edu/financial-aid',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'a77e5a28-2296-44ac-86fc-02c14f9df204',
  'Stanford Financial Aid',
  30000,
  30000,
  '2026-02-15',
  true,
  4,
  'low',
  NULL,
  'https://financialaid.stanford.edu/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'd1d2aa45-2438-4acb-a05b-8b0ed1252b53',
  'Yale Scholarship',
  28000,
  28000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://finaid.yale.edu/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'b45919e0-ceba-46f2-978f-adf0954ecc7d',
  'Princeton Grant',
  32000,
  32000,
  '2026-02-01',
  true,
  4,
  'low',
  NULL,
  'https://finaid.princeton.edu/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '11f1a7f2-7d42-4c10-9655-d6bc3e6412a0',
  'UCLA Regents Scholarship',
  8000,
  8000,
  '2026-03-02',
  true,
  4,
  'medium',
  3,
  'https://www.financialaid.ucla.edu/scholarships/regents-scholarship',
  '{"gpa":4,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '09983a8c-790f-4807-9d91-1efe70789de7',
  'UC Berkeley Regents Scholarship',
  8500,
  8500,
  '2026-03-02',
  true,
  4,
  'medium',
  3,
  'https://financialaid.berkeley.edu/types-of-aid-at-berkeley/scholarships/regents-and-chancellors-scholarship',
  '{"gpa":4,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'e0b176e4-d4eb-4cf1-8558-612eebb1cc73',
  'NSF Graduate Research Fellowship',
  34000,
  34000,
  '2026-10-24',
  true,
  3,
  'high',
  15,
  'https://www.nsfgrfp.org/',
  '{"gpa":3.5,"demographics":["all"],"majors":["STEM"],"income":"any"}'::jsonb,
  ARRAY['stem', 'research', 'graduate'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'f19ef57f-4318-4c94-b3cf-f106b2c16359',
  'Soroptimist Live Your Dream Award',
  10000,
  10000,
  '2026-11-15',
  false,
  1,
  'medium',
  5,
  'https://www.soroptimist.org/awards/live-your-dream-awards.html',
  '{"gpa":0,"demographics":["women"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['diversity', 'women'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'b7a6e2e3-86f3-48c1-8901-f6978181c5e2',
  'Coca-Cola Scholars Foundation',
  20000,
  20000,
  '2026-10-31',
  false,
  1,
  'high',
  12,
  'https://www.coca-colascholarsfoundation.org/',
  '{"gpa":3,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['leadership', 'community-service'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'b1bc25f8-dd0c-4210-b3f5-f7339014e3d8',
  'Ronald McDonald House Charities Scholarship',
  100000,
  100000,
  '2026-01-17',
  false,
  1,
  'high',
  8,
  'https://www.rmhc.org/scholarships',
  '{"gpa":2.7,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['community-service', 'need-based'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '6c56e30b-7b75-4f68-8fef-5126d5056290',
  'Cal Grant C',
  4000,
  4000,
  '2026-03-02',
  true,
  2,
  'low',
  2,
  'https://www.csac.ca.gov/cal-grants',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '48f9eafd-0b3e-4452-9df1-d1d3b38b2251',
  'Middle Class Scholarship (CA)',
  8000,
  8000,
  '2026-03-02',
  true,
  4,
  'low',
  2,
  'https://www.csac.ca.gov/middle-class-scholarship',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"medium"}'::jsonb,
  ARRAY['state', 'middle-class'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '7a5692cc-1530-4545-becb-850068f0989a',
  'Texas Tech Merit Scholarship',
  4000,
  4000,
  '2026-02-01',
  true,
  4,
  'low',
  2,
  'https://www.ttu.edu/',
  '{"gpa":3.5,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '3c3aaeeb-949b-4320-a142-a2f2a62488c6',
  'Texas Public Education Grant',
  3000,
  3000,
  '2026-01-15',
  true,
  4,
  'low',
  2,
  'https://www.thecb.state.tx.us/',
  '{"gpa":2,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '636978ab-fe39-4c05-9644-e7b2d846f9d4',
  'New York Merit Scholarship',
  5000,
  5000,
  '2026-06-30',
  true,
  4,
  'low',
  2,
  'https://www.hesc.ny.gov/',
  '{"gpa":3,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '13265330-3b2d-45ff-9f44-33f9ca2b73e6',
  'New York Achievement Scholarship',
  2500,
  2500,
  '2026-06-30',
  false,
  1,
  'low',
  2,
  'https://www.hesc.ny.gov/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'ded63cbf-c916-48ea-a2f5-c4482046fa3a',
  'Florida Student Assistance Grant',
  2000,
  2000,
  '2026-08-31',
  true,
  4,
  'low',
  2,
  'https://www.floridastudentfinancialaidsg.org/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '2f869e54-02e1-4f59-aebf-a326257e7062',
  'Florida Merit Scholarship',
  3000,
  3000,
  '2026-08-31',
  false,
  1,
  'low',
  2,
  'https://www.floridastudentfinancialaidsg.org/',
  '{"gpa":3,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'd927ac93-e600-4501-bdb8-85643dcbff83',
  'Illinois MAP Grant',
  5000,
  5000,
  '2026-03-01',
  true,
  4,
  'low',
  2,
  'https://www.isac.org/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '8e0e1e1a-1677-495d-8524-298d07eb2c5a',
  'Illinois Merit Scholarship',
  4000,
  4000,
  '2026-03-01',
  true,
  4,
  'low',
  2,
  'https://www.isac.org/',
  '{"gpa":3,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '1a860b54-0a7f-4cf2-b9fd-1cf1c7f10f0b',
  'Pennsylvania State Grant',
  4000,
  4000,
  '2026-05-01',
  true,
  4,
  'low',
  2,
  'https://www.pheaa.org/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '8686e38c-fd5e-40fb-a3d3-4d348555c530',
  'Pennsylvania Merit Scholarship',
  3000,
  3000,
  '2026-05-01',
  false,
  1,
  'low',
  2,
  'https://www.pheaa.org/',
  '{"gpa":3,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'a19b27bf-969c-4c21-9137-6c65a4a99c48',
  'Ohio College Opportunity Grant',
  2500,
  2500,
  '2026-02-15',
  true,
  4,
  'low',
  2,
  'https://www.ohiohighered.org/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '4419625c-df19-4086-9143-f92f2599363a',
  'Ohio Merit Scholarship',
  2000,
  2000,
  '2026-02-15',
  false,
  1,
  'low',
  2,
  'https://www.ohiohighered.org/',
  '{"gpa":3,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '466f7e71-cee5-4c83-82f6-c5ab537a333e',
  'Michigan Tuition Incentive Program',
  3000,
  3000,
  '2026-06-30',
  true,
  2,
  'low',
  2,
  'https://www.michigan.gov/mistudentaid',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'aca1a1d5-a414-4809-bb22-56da6d3cc047',
  'Michigan Merit Scholarship',
  2500,
  2500,
  '2026-06-30',
  false,
  1,
  'low',
  2,
  'https://www.michigan.gov/mistudentaid',
  '{"gpa":3,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '5fed6837-bf73-43e5-a7f0-0d77bfde0ab4',
  'Columbia Financial Aid',
  26000,
  26000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://financialaid.columbia.edu/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'bc1733f4-d6ba-4a9f-842c-977d42c1b589',
  'Brown Financial Aid',
  24000,
  24000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://financialaid.brown.edu/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '53ba39b3-e207-424d-b019-a7b2b49fa28a',
  'Cornell Financial Aid',
  22000,
  22000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://finaid.cornell.edu/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '27be27b3-7068-4c0b-b1e4-b75ce8694a94',
  'Dartmouth Financial Aid',
  23000,
  23000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://financialaid.dartmouth.edu/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '63834bfb-ea88-405c-8ad9-bbc404dd1d33',
  'University of Pennsylvania Financial Aid',
  25000,
  25000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://finaid.upenn.edu/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '7fa7da35-63e4-4bf2-8be4-9fce34beeef4',
  'UC San Diego Regents Scholarship',
  7500,
  7500,
  '2026-03-02',
  true,
  4,
  'medium',
  3,
  'https://finaid.ucsd.edu/',
  '{"gpa":4,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'f7331139-e883-4b32-8837-57ba2d5a15e2',
  'UC Santa Barbara Regents Scholarship',
  7000,
  7000,
  '2026-03-02',
  true,
  4,
  'medium',
  3,
  'https://finaid.sa.ucsb.edu/',
  '{"gpa":4,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'd9747243-4b05-4eab-9fa2-e84f6abb493b',
  'UC Davis Regents Scholarship',
  6500,
  6500,
  '2026-03-02',
  true,
  4,
  'medium',
  3,
  'https://financialaid.ucdavis.edu/',
  '{"gpa":4,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '219f70ae-7d92-4b8c-9b99-4bb35d524537',
  'UC Irvine Regents Scholarship',
  6000,
  6000,
  '2026-03-02',
  true,
  4,
  'medium',
  3,
  'https://ofas.uci.edu/',
  '{"gpa":4,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '8eef17d1-ea1f-42dd-aa8f-086d4ca2a0dd',
  'UC Santa Cruz Regents Scholarship',
  5500,
  5500,
  '2026-03-02',
  true,
  4,
  'medium',
  3,
  'https://financialaid.ucsc.edu/',
  '{"gpa":4,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '90e0b269-48a1-42ce-b65f-d2e0e6141e80',
  'MIT Financial Aid',
  28000,
  28000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://sfs.mit.edu/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '6f56f027-9c26-4eb0-90da-0f525a5844da',
  'Caltech Financial Aid',
  27000,
  27000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://www.finaid.caltech.edu/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '7d020e79-f5f5-4a65-90d7-d7efa5d60fbb',
  'Duke Financial Aid',
  24000,
  24000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://financialaid.duke.edu/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '5d4685f3-f5cc-4947-b63b-f24a9e2cd0b5',
  'Northwestern Financial Aid',
  23000,
  23000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://www.northwestern.edu/financial-aid/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '6ef56093-347e-45a0-b642-ca726ed855a9',
  'Vanderbilt Financial Aid',
  22000,
  22000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://financialaid.vanderbilt.edu/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'e72d66f7-3ee5-4cb6-b118-9cf244ac339f',
  'Jackie Robinson Foundation Scholarship',
  30000,
  30000,
  '2026-02-01',
  true,
  4,
  'high',
  8,
  'https://www.jackierobinson.org/',
  '{"gpa":3,"demographics":["minority"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['diversity', 'leadership'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '611956ea-ec79-4a39-bbf7-91d6be10cf96',
  'Ronald McDonald House Charities Scholarship',
  100000,
  100000,
  '2026-01-17',
  false,
  1,
  'high',
  8,
  'https://www.rmhc.org/scholarships',
  '{"gpa":2.7,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['community-service', 'need-based'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '150fac72-f195-4d74-81c2-e81ae55d2675',
  'UNCF Scholarship',
  25000,
  25000,
  '2026-03-01',
  true,
  4,
  'medium',
  5,
  'https://uncf.org/scholarships',
  '{"gpa":2.5,"demographics":["minority"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['diversity', 'need-based'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '11dbded6-c315-44f7-bf62-8e83d3e643c8',
  'Hispanic Scholarship Fund',
  15000,
  15000,
  '2026-02-15',
  false,
  1,
  'medium',
  4,
  'https://www.hsf.net/',
  '{"gpa":3,"demographics":["hispanic"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['diversity', 'merit'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '1bd0b6b2-14eb-410c-96eb-5ae1c5a178c8',
  'Asian Pacific Fund Scholarship',
  8000,
  8000,
  '2026-03-01',
  false,
  1,
  'medium',
  4,
  'https://www.asianpacificfund.org/',
  '{"gpa":3,"demographics":["asian"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['diversity', 'merit'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '685e51d6-f67e-4bd7-97bf-3181baa6e635',
  'Native American Scholarship Fund',
  12000,
  12000,
  '2026-04-01',
  true,
  2,
  'medium',
  5,
  'https://www.nasf.org/',
  '{"gpa":2.5,"demographics":["native_american"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['diversity', 'need-based'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'f4f33344-007d-4b70-98d8-6bdef5290950',
  'LGBTQ Scholarship Fund',
  10000,
  10000,
  '2026-05-01',
  false,
  1,
  'medium',
  4,
  'https://www.lgbtqfund.org/',
  '{"gpa":3,"demographics":["lgbtq"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['diversity', 'merit'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'b6f6f62e-fd45-4ccb-9ac2-3f3bed224cac',
  'First Generation College Student Scholarship',
  15000,
  15000,
  '2026-03-15',
  true,
  2,
  'medium',
  5,
  'https://www.firstgen.org/',
  '{"gpa":3,"demographics":["first_generation"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['diversity', 'need-based'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '687b798b-fd43-4b10-807f-33df8c3a97ef',
  'Military Dependent Scholarship',
  20000,
  20000,
  '2026-04-30',
  true,
  4,
  'low',
  2,
  'https://www.militaryscholarship.org/',
  '{"gpa":2.5,"demographics":["military_dependent"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['military', 'merit'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '08aa7dbb-38f6-4e43-9f28-d7a3505229dd',
  'Veteran Scholarship Fund',
  25000,
  25000,
  '2026-06-01',
  true,
  4,
  'low',
  2,
  'https://www.veteranscholarship.org/',
  '{"gpa":2,"demographics":["veteran"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['military', 'need-based'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'e7756639-67b2-4258-bed2-b54f30de5173',
  'Foster Care Scholarship',
  18000,
  18000,
  '2026-05-15',
  true,
  4,
  'low',
  3,
  'https://www.fostercarescholarship.org/',
  '{"gpa":2.5,"demographics":["foster_care"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['diversity', 'need-based'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '10e5c331-10f0-402f-8832-26d515d325c8',
  'Single Parent Scholarship',
  12000,
  12000,
  '2026-04-01',
  true,
  2,
  'medium',
  4,
  'https://www.singleparentscholarship.org/',
  '{"gpa":2.5,"demographics":["single_parent"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['diversity', 'need-based'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '45ee7379-df22-492c-9266-0ed997e95f95',
  'Disability Scholarship Fund',
  15000,
  15000,
  '2026-03-30',
  true,
  2,
  'medium',
  4,
  'https://www.disabilityscholarship.org/',
  '{"gpa":2.5,"demographics":["disabled"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['diversity', 'need-based'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '54e754a4-0190-46fe-9151-a230081035dd',
  'Rural Student Scholarship',
  10000,
  10000,
  '2026-04-15',
  false,
  1,
  'medium',
  4,
  'https://www.ruralstudentscholarship.org/',
  '{"gpa":3,"demographics":["rural"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['diversity', 'merit'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'c68e126c-6549-4838-9b5a-b6d6e5046e54',
  'Urban Education Scholarship',
  8000,
  8000,
  '2026-05-01',
  false,
  1,
  'medium',
  4,
  'https://www.urbaneducation.org/',
  '{"gpa":3,"demographics":["urban"],"majors":["Education"],"income":"any"}'::jsonb,
  ARRAY['career-specific', 'merit'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'c072a68f-b5ef-4b56-a682-82ba2fb9299e',
  'Environmental Science Scholarship',
  12000,
  12000,
  '2026-04-30',
  true,
  2,
  'high',
  6,
  'https://www.envscholarship.org/',
  '{"gpa":3.2,"demographics":["all"],"majors":["Environmental Science","Biology","Chemistry"],"income":"any"}'::jsonb,
  ARRAY['stem', 'environmental'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '0611e541-c384-456d-b55f-8618f0fc8adc',
  'Journalism Excellence Scholarship',
  10000,
  10000,
  '2026-03-01',
  false,
  1,
  'high',
  8,
  'https://www.journalism.org/',
  '{"gpa":3,"demographics":["all"],"majors":["Journalism","Communications","English"],"income":"any"}'::jsonb,
  ARRAY['career-specific', 'merit'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '3814dfd4-f255-4688-9b95-db427120799f',
  'Psychology Research Scholarship',
  15000,
  15000,
  '2026-04-15',
  true,
  2,
  'high',
  8,
  'https://www.psychscholarship.org/',
  '{"gpa":3.5,"demographics":["all"],"majors":["Psychology","Neuroscience"],"income":"any"}'::jsonb,
  ARRAY['stem', 'research'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '76712aac-b7bf-4ff7-9e41-5817cd9dc50a',
  'Social Work Scholarship',
  8000,
  8000,
  '2026-05-01',
  true,
  2,
  'medium',
  5,
  'https://www.socialwork.org/',
  '{"gpa":3,"demographics":["all"],"majors":["Social Work","Sociology"],"income":"any"}'::jsonb,
  ARRAY['career-specific', 'community-service'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '0b40491f-dd74-4e27-a7c0-0ceb7e4bb8c3',
  'Public Health Scholarship',
  12000,
  12000,
  '2026-04-01',
  true,
  2,
  'high',
  6,
  'https://www.publichealth.org/',
  '{"gpa":3.2,"demographics":["all"],"majors":["Public Health","Health Sciences"],"income":"any"}'::jsonb,
  ARRAY['stem', 'healthcare'],
  'national'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '4c5fabc7-2067-46ea-bc6f-1f41367f3c35',
  'Wisconsin HEAB Grant',
  3000,
  3000,
  '2026-03-01',
  true,
  4,
  'low',
  2,
  'https://www.heab.wisconsin.gov/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '5a7a7caa-c7fb-4fd7-9db7-423b2ab38d07',
  'Wisconsin Merit Scholarship',
  2500,
  2500,
  '2026-03-01',
  false,
  1,
  'low',
  2,
  'https://www.heab.wisconsin.gov/',
  '{"gpa":3,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '711932c6-7e75-4c20-8277-6b19868cfcf1',
  'Minnesota State Grant',
  4000,
  4000,
  '2026-04-01',
  true,
  4,
  'low',
  2,
  'https://www.ohe.state.mn.us/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '06ab8908-0372-4afd-b388-6ddcd2942a3b',
  'Minnesota Merit Scholarship',
  3000,
  3000,
  '2026-04-01',
  false,
  1,
  'low',
  2,
  'https://www.ohe.state.mn.us/',
  '{"gpa":3,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '9a7821a9-6613-417e-94e9-c76975a5fe78',
  'Arizona State Grant',
  2500,
  2500,
  '2026-03-01',
  true,
  4,
  'low',
  2,
  'https://www.azgrants.az.gov/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '1e9c9036-b7c7-409d-b531-7651e24c91c5',
  'Arizona Merit Scholarship',
  2000,
  2000,
  '2026-03-01',
  false,
  1,
  'low',
  2,
  'https://www.azgrants.az.gov/',
  '{"gpa":3,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '69180f2c-bedc-4133-ad62-eba413f43a67',
  'Georgia HEAF Grant',
  3500,
  3500,
  '2026-04-01',
  true,
  4,
  'low',
  2,
  'https://www.gafutures.org/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'cbc0a588-c4ba-4144-a7b7-4bfcfe5d2917',
  'Georgia Merit Scholarship',
  3000,
  3000,
  '2026-04-01',
  false,
  1,
  'low',
  2,
  'https://www.gafutures.org/',
  '{"gpa":3,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'd0a08c51-b761-482b-8662-6d93d1012836',
  'North Carolina Need Grant',
  3000,
  3000,
  '2026-03-01',
  true,
  4,
  'low',
  2,
  'https://www.cfnc.org/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '10ad4f27-b9d3-48ad-a098-dc36c208fb64',
  'North Carolina Merit Scholarship',
  2500,
  2500,
  '2026-03-01',
  false,
  1,
  'low',
  2,
  'https://www.cfnc.org/',
  '{"gpa":3,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'bf2e1629-fab2-408a-9146-95c0600558ac',
  'Virginia Tuition Assistance Grant',
  4000,
  4000,
  '2026-07-31',
  true,
  4,
  'low',
  2,
  'https://www.schev.edu/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['state', 'merit'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'ecc92798-936c-4b2e-afea-1aef47150ada',
  'Virginia Merit Scholarship',
  3000,
  3000,
  '2026-07-31',
  false,
  1,
  'low',
  2,
  'https://www.schev.edu/',
  '{"gpa":3,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'a322cd32-9f2d-4eb7-8864-2c16f4c702a5',
  'Washington State Grant',
  5000,
  5000,
  '2026-06-30',
  true,
  4,
  'low',
  2,
  'https://www.wsac.wa.gov/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '78a84c95-44c9-4e77-bb5d-aa9dff5fd8e4',
  'Washington Merit Scholarship',
  4000,
  4000,
  '2026-06-30',
  false,
  1,
  'low',
  2,
  'https://www.wsac.wa.gov/',
  '{"gpa":3,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '74f594f2-3660-4a71-bc54-cd8bff3a9540',
  'Oregon Opportunity Grant',
  3500,
  3500,
  '2026-06-30',
  true,
  4,
  'low',
  2,
  'https://www.oregonstudentaid.gov/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '016da48e-b0ce-473b-b784-6fefe6310ac1',
  'Oregon Merit Scholarship',
  3000,
  3000,
  '2026-06-30',
  false,
  1,
  'low',
  2,
  'https://www.oregonstudentaid.gov/',
  '{"gpa":3,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'd25afa8d-c5b7-4a25-a231-36f09c092a63',
  'Colorado Student Grant',
  3000,
  3000,
  '2026-04-01',
  true,
  4,
  'low',
  2,
  'https://www.colorado.gov/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '26ed1b71-87c6-4539-83b2-09bdfb3bb91d',
  'Colorado Merit Scholarship',
  2500,
  2500,
  '2026-04-01',
  false,
  1,
  'low',
  2,
  'https://www.colorado.gov/',
  '{"gpa":3,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'a777fd2b-2516-4def-af77-7ceb0b334b69',
  'Nevada State Grant',
  2500,
  2500,
  '2026-04-01',
  true,
  4,
  'low',
  2,
  'https://www.nevada.edu/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '3e2a376a-7481-4149-b4ca-81a137d8f1b6',
  'Nevada Merit Scholarship',
  2000,
  2000,
  '2026-04-01',
  false,
  1,
  'low',
  2,
  'https://www.nevada.edu/',
  '{"gpa":3,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'dd2933bd-67c4-4d48-8d55-9df0d6a5e7ff',
  'Utah State Grant',
  3000,
  3000,
  '2026-04-01',
  true,
  4,
  'low',
  2,
  'https://www.utah.edu/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '56b753c1-493d-4637-8e5e-cbc4be9e7edb',
  'Utah Merit Scholarship',
  2500,
  2500,
  '2026-04-01',
  false,
  1,
  'low',
  2,
  'https://www.utah.edu/',
  '{"gpa":3,"demographics":["all"],"majors":["all"],"income":"any"}'::jsonb,
  ARRAY['merit', 'state'],
  'state'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '772998d0-d6a1-48cf-bcc2-7844a882b411',
  'Rice Financial Aid',
  25000,
  25000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://financialaid.rice.edu/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'b954644f-c1c3-4b04-9d90-5835225baa3f',
  'Washington University Financial Aid',
  24000,
  24000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://financialaid.wustl.edu/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'da475b84-4a6a-47d4-b0c6-5825d463ee49',
  'Emory Financial Aid',
  23000,
  23000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://financialaid.emory.edu/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '0cac458d-0f15-427a-9f8f-651833233890',
  'Georgetown Financial Aid',
  26000,
  26000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://finaid.georgetown.edu/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'ec3c7969-afeb-4d1b-84cd-b740a1ee45a3',
  'Carnegie Mellon Financial Aid',
  25000,
  25000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://www.cmu.edu/finaid/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '56c59ca4-741f-451d-8555-9fa8a39e32c1',
  'Johns Hopkins Financial Aid',
  27000,
  27000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://finaid.jhu.edu/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'e82a3248-386d-49d2-94a2-bd9b9befa6f1',
  'University of Chicago Financial Aid',
  28000,
  28000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://financialaid.uchicago.edu/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'a66060b2-87a9-432b-97cd-0716d5bc6411',
  'Northwestern Financial Aid',
  24000,
  24000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://www.northwestern.edu/financial-aid/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '5255466a-586e-4c05-9b39-9cc990ba89cf',
  'Vanderbilt Financial Aid',
  23000,
  23000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://financialaid.vanderbilt.edu/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '0afbe9ad-7dc3-47c2-8c5c-2a84d0ece515',
  'Wake Forest Financial Aid',
  22000,
  22000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://financialaid.wfu.edu/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '4b8bb535-7ed6-49ca-a779-11ae304ec88e',
  'Tufts Financial Aid',
  24000,
  24000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://students.tufts.edu/student-services/financial-services',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '05d38b03-b5f5-447a-926c-ec2556065638',
  'Boston University Financial Aid',
  23000,
  23000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://www.bu.edu/finaid/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '6e795429-d4ba-4597-bbf8-0c3d635e1a85',
  'NYU Financial Aid',
  25000,
  25000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://www.nyu.edu/admissions/financial-aid-and-scholarships.html',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '080ecddb-fcd5-4ecd-866a-d38f20e3be59',
  'USC Financial Aid',
  26000,
  26000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://financialaid.usc.edu/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'a49996d5-6474-4761-a90a-5bbf7bbae87a',
  'Notre Dame Financial Aid',
  25000,
  25000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://financialaid.nd.edu/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '8b5c0054-0579-4d1f-8880-0767821cb6cd',
  'Williams Financial Aid',
  24000,
  24000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://financialaid.williams.edu/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'b46a2861-94ef-4fb5-ace9-294c137cd901',
  'Amherst Financial Aid',
  23000,
  23000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://www.amherst.edu/offices/financial-aid',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'a8da8aa7-db45-4776-b789-7f2974138d34',
  'Swarthmore Financial Aid',
  24000,
  24000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://www.swarthmore.edu/financial-aid',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'b8b739b7-4609-4325-91e1-0f5f3bfeec2a',
  'Wellesley Financial Aid',
  25000,
  25000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://www.wellesley.edu/financialaid',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '8517076d-a90d-427d-bc1f-89af1c44729f',
  'Middlebury Financial Aid',
  24000,
  24000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://www.middlebury.edu/offices/financial-aid',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '67240108-f74d-4cbc-a0c2-a0846d9f8ef2',
  'Bowdoin Financial Aid',
  23000,
  23000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://www.bowdoin.edu/financial-aid/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '2a8fceec-5d37-426f-a003-9e8fccb38945',
  'Pomona Financial Aid',
  25000,
  25000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://www.pomona.edu/financial-aid',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'fc230a53-ed91-4ba1-a2f0-7f4a1f46fdcd',
  'Claremont McKenna Financial Aid',
  24000,
  24000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://www.cmc.edu/financial-aid',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '7baf1625-3ce3-4a0c-9a8f-01a2827bf544',
  'Harvey Mudd Financial Aid',
  25000,
  25000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://www.hmc.edu/financial-aid/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '6962a55a-8882-4743-a45f-8fb68ac64254',
  'Scripps Financial Aid',
  24000,
  24000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://www.scrippscollege.edu/financial-aid/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'a28b9420-cf7f-47af-9e86-62197b039b59',
  'Pitzer Financial Aid',
  23000,
  23000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://www.pitzer.edu/financial-aid/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  'd24f18ec-03e0-4d12-ac66-cfd2f7541eef',
  'Reed Financial Aid',
  24000,
  24000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://www.reed.edu/financial-aid/',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '08f5161f-fc64-4993-baff-1310da7ea834',
  'Grinnell Financial Aid',
  23000,
  23000,
  '2026-03-01',
  true,
  4,
  'low',
  NULL,
  'https://www.grinnell.edu/financial-aid',
  '{"gpa":0,"demographics":["all"],"majors":["all"],"income":"low"}'::jsonb,
  ARRAY['need-based', 'school-specific'],
  'school-specific'
);

-- ============================================================================
-- END OF SCHOLARSHIP DATA (142 scholarships inserted)
-- ============================================================================