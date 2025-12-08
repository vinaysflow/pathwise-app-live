const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function detailedAudit() {
  console.log('🔬 DETAILED DATA AUDIT\n');

  const { data: schools, error } = await supabase
    .from('schools')
    .select('*')
    .limit(2000);

  if (error) {
    console.error('❌ Error:', error);
    return;
  }

  console.log(`Total schools fetched: ${schools.length}\n`);

  console.log('═══════════════════════════════════════════════════════════');
  console.log('SAMPLE SCHOOLS (first 5):');
  console.log('═══════════════════════════════════════════════════════════\n');

  schools.slice(0, 5).forEach((school, i) => {
    console.log(`[${i + 1}] ${school.name}`);
    console.log(`    Acceptance: ${school.acceptance_rate}`);
    console.log(`    Strengths: ${school.strengths ? JSON.stringify(school.strengths).substring(0, 100) : 'NULL'}`);
    console.log(`    Career Outcomes: ${school.career_outcomes ? JSON.stringify(school.career_outcomes).substring(0, 100) : 'NULL'}`);
    console.log();
  });

  let hasStrengths = 0;
  let hasCareerOutcomes = 0;
  let hasBothData = 0;
  let hasNoData = 0;

  schools.forEach(school => {
    const hasStr = school.strengths && Array.isArray(school.strengths) && school.strengths.length > 0;
    const hasSalary = school.career_outcomes && school.career_outcomes.medianStartingSalary;

    if (hasStr) hasStrengths++;
    if (hasSalary) hasCareerOutcomes++;
    if (hasStr && hasSalary) hasBothData++;
    if (!hasStr && !hasSalary) hasNoData++;
  });

  console.log('═══════════════════════════════════════════════════════════');
  console.log('COMPLETE DATA AUDIT:');
  console.log('═══════════════════════════════════════════════════════════\n');
  console.log(`Total schools: ${schools.length}`);
  console.log(`With strengths: ${hasStrengths} (${((hasStrengths/schools.length)*100).toFixed(1)}%)`);
  console.log(`With career outcomes: ${hasCareerOutcomes} (${((hasCareerOutcomes/schools.length)*100).toFixed(1)}%)`);
  console.log(`With BOTH: ${hasBothData} (${((hasBothData/schools.length)*100).toFixed(1)}%)`);
  console.log(`With NO DATA: ${hasNoData} (${((hasNoData/schools.length)*100).toFixed(1)}%)`);
  console.log();

  const schoolsWithStrengths = schools.filter(s => s.strengths && Array.isArray(s.strengths) && s.strengths.length > 0);
  console.log('═══════════════════════════════════════════════════════════');
  console.log(`SCHOOLS WITH STRENGTHS (${schoolsWithStrengths.length} total):`);
  console.log('═══════════════════════════════════════════════════════════\n');

  schoolsWithStrengths.slice(0, 10).forEach(s => {
    console.log(`${s.name}:`);
    console.log(`  Strengths: [${s.strengths.slice(0, 5).join(', ')}${s.strengths.length > 5 ? '...' : ''}]`);
  });
}

detailedAudit().catch(console.error);
