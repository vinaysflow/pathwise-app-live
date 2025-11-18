#!/usr/bin/env node
/**
 * Import Federal Aid Programs with SERVICE ROLE KEY
 * Bypasses RLS to insert directly
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Use SERVICE ROLE KEY to bypass RLS
const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY
);

const federalPrograms = [
  {
    name: 'Federal Pell Grant',
    scholarship_type: 'federal',
    amount_min: 750,
    amount_max: 7395,
    description: 'Grant for undergraduate students with exceptional financial need',
    eligibility_criteria: { income: 'low', need_based: true },
    renewable: true,
    application_url: 'https://studentaid.gov/understand-aid/types/grants/pell',
    requirements: { application: 'FAFSA', need_based: true, merit_based: false },
    categories: ['federal', 'financial-aid', 'need-based']
  },
  {
    name: 'Federal Supplemental Educational Opportunity Grant (FSEOG)',
    scholarship_type: 'federal',
    amount_min: 100,
    amount_max: 4000,
    description: 'Grant for undergraduate students with exceptional financial need',
    eligibility_criteria: { income: 'low', need_based: true },
    renewable: true,
    application_url: 'https://studentaid.gov/understand-aid/types/grants/fseog',
    requirements: { application: 'FAFSA', need_based: true, merit_based: false },
    categories: ['federal', 'financial-aid', 'need-based']
  },
  {
    name: 'Teacher Education Assistance for College and Higher Education (TEACH) Grant',
    scholarship_type: 'federal',
    amount_min: 4000,
    amount_max: 4000,
    description: 'Grant for students who plan to teach in high-need field at low-income school',
    eligibility_criteria: { majors: ['education'], commitment_required: true },
    renewable: true,
    application_url: 'https://studentaid.gov/understand-aid/types/grants/teach',
    requirements: { application: 'FAFSA and TEACH Grant Agreement', need_based: false, merit_based: true },
    categories: ['federal', 'financial-aid', 'teaching']
  },
  {
    name: 'Iraq and Afghanistan Service Grant',
    scholarship_type: 'federal',
    amount_min: 7395,
    amount_max: 7395,
    description: 'Grant for students whose parent or guardian died in Iraq or Afghanistan military service',
    eligibility_criteria: { demographics: ['military-family'], parent_deceased: true },
    renewable: true,
    application_url: 'https://studentaid.gov/understand-aid/types/grants/iraq-afghanistan-service',
    requirements: { application: 'FAFSA', need_based: true, merit_based: false },
    categories: ['federal', 'financial-aid', 'military']
  },
  {
    name: 'Federal Work-Study',
    scholarship_type: 'federal',
    amount_min: null,
    amount_max: null,
    description: 'Work-study program for students with financial need',
    eligibility_criteria: { income: 'low', need_based: true },
    renewable: true,
    application_url: 'https://studentaid.gov/understand-aid/types/work-study',
    requirements: { application: 'FAFSA', need_based: true, merit_based: false },
    categories: ['federal', 'financial-aid', 'work-study']
  },
  {
    name: 'Direct Subsidized Loan',
    scholarship_type: 'federal',
    amount_min: 3500,
    amount_max: 5500,
    description: 'Federal loan for undergraduate students with financial need',
    eligibility_criteria: { income: 'low', need_based: true, type: 'loan' },
    renewable: true,
    application_url: 'https://studentaid.gov/understand-aid/types/loans/subsidized-unsubsidized',
    requirements: { application: 'FAFSA', need_based: true, merit_based: false },
    categories: ['federal', 'loan', 'need-based']
  },
  {
    name: 'Direct Unsubsidized Loan',
    scholarship_type: 'federal',
    amount_min: 5500,
    amount_max: 12500,
    description: 'Federal loan for all students (no need requirement)',
    eligibility_criteria: { type: 'loan' },
    renewable: true,
    application_url: 'https://studentaid.gov/understand-aid/types/loans/subsidized-unsubsidized',
    requirements: { application: 'FAFSA', need_based: false, merit_based: false },
    categories: ['federal', 'loan']
  },
  {
    name: 'Direct PLUS Loan (Parent)',
    scholarship_type: 'federal',
    amount_min: null,
    amount_max: null,
    description: 'Federal loan for parents of dependent undergraduate students',
    eligibility_criteria: { type: 'loan', for_parents: true },
    renewable: true,
    application_url: 'https://studentaid.gov/understand-aid/types/loans/plus',
    requirements: { application: 'FAFSA and PLUS application', need_based: false, merit_based: false },
    categories: ['federal', 'loan', 'parent']
  }
];

async function main() {
  console.log('🎓 IMPORTING FEDERAL AID PROGRAMS (SERVICE ROLE)');
  console.log('='.repeat(80));

  // Check existing
  const { data: existing } = await supabase
    .from('scholarships')
    .select('name')
    .eq('scholarship_type', 'federal');

  const existingNames = new Set(existing?.map(s => s.name) || []);
  console.log(`\nExisting federal scholarships: ${existingNames.size}`);

  let imported = 0;
  let skipped = 0;

  for (const program of federalPrograms) {
    if (existingNames.has(program.name)) {
      console.log(`⏭️  ${program.name} (exists)`);
      skipped++;
      continue;
    }

    const { error } = await supabase
      .from('scholarships')
      .insert(program);

    if (error) {
      console.error(`❌ ${program.name}:`, error.message);
    } else {
      console.log(`✅ ${program.name}`);
      imported++;
    }
  }

  // Verify
  const { count } = await supabase
    .from('scholarships')
    .select('*', { count: 'exact' })
    .eq('scholarship_type', 'federal');

  console.log('\n' + '='.repeat(80));
  console.log(`📊 SUMMARY:`);
  console.log(`  Imported: ${imported}`);
  console.log(`  Skipped:  ${skipped}`);
  console.log(`  Total federal scholarships: ${count}`);

  if (count >= 8) {
    console.log('\n✅ SUCCESS: All 8 federal programs imported!\n');
  } else {
    console.log(`\n⚠️  Expected 8, found ${count}\n`);
  }
}

main().catch(console.error);
