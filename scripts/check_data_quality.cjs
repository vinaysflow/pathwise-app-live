const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function auditDataQuality() {
  console.log('📊 Starting Data Quality Audit...\n');

  const { data: schools, error } = await supabase
    .from('schools')
    .select('id, name, acceptance_rate, strengths, career_outcomes, enrollment, type');

  if (error) {
    console.error('❌ Error:', error.message);
    return;
  }

  console.log(`Total schools: ${schools.length}\n`);

  let hasStrengths = 0;
  let hasCareerOutcomes = 0;
  let hasBothData = 0;
  let hasNoData = 0;
  let isElite = 0;
  let hasEnrollment = 0;

  const strengthsExamples = [];
  const noDataExamples = [];
  const eliteExamples = [];

  schools.forEach(school => {
    const strengthsArray = school.strengths;
    const careerData = school.career_outcomes;
    const acceptanceRate = school.acceptance_rate;

    const normalizedRate = acceptanceRate > 1 ? acceptanceRate / 100 : acceptanceRate;

    const hasStr = strengthsArray && Array.isArray(strengthsArray) && strengthsArray.length > 0;
    const hasSalary = careerData && careerData.medianStartingSalary;
    const isEliteSchool = normalizedRate && normalizedRate < 0.15;

    if (hasStr) {
      hasStrengths++;
      if (strengthsExamples.length < 5) {
        strengthsExamples.push({ name: school.name, strengths: strengthsArray.slice(0, 3) });
      }
    }

    if (hasSalary) hasCareerOutcomes++;
    if (hasStr && hasSalary) hasBothData++;
    if (!hasStr && !hasSalary) {
      hasNoData++;
      if (noDataExamples.length < 10 && !isEliteSchool) {
        noDataExamples.push(school.name);
      }
    }

    if (isEliteSchool) {
      isElite++;
      if (eliteExamples.length < 10) {
        eliteExamples.push({ name: school.name, acceptance: (normalizedRate * 100).toFixed(1) + '%' });
      }
    }

    if (school.enrollment && school.enrollment > 2000) {
      hasEnrollment++;
    }
  });

  console.log('═══════════════════════════════════════════════════════════');
  console.log('                   DATA QUALITY SUMMARY');
  console.log('═══════════════════════════════════════════════════════════\n');

  console.log('📚 Schools with STRENGTHS data:');
  console.log(`   ${hasStrengths} schools (${((hasStrengths/schools.length)*100).toFixed(1)}%)`);
  console.log('   Examples:');
  strengthsExamples.forEach(ex => {
    console.log(`     - ${ex.name}: [${ex.strengths.join(', ')}...]`);
  });
  console.log();

  console.log('💰 Schools with CAREER OUTCOMES:');
  console.log(`   ${hasCareerOutcomes} schools (${((hasCareerOutcomes/schools.length)*100).toFixed(1)}%)`);
  console.log();

  console.log('✅ Schools with BOTH:');
  console.log(`   ${hasBothData} schools (${((hasBothData/schools.length)*100).toFixed(1)}%)`);
  console.log();

  console.log('❌ Schools with NO DATA:');
  console.log(`   ${hasNoData} schools (${((hasNoData/schools.length)*100).toFixed(1)}%)`);
  console.log('   Examples:');
  noDataExamples.slice(0, 5).forEach(name => console.log(`     - ${name}`));
  console.log();

  console.log('🎯 ELITE schools (< 15% acceptance):');
  console.log(`   ${isElite} schools (${((isElite/schools.length)*100).toFixed(1)}%)`);
  console.log('   Examples:');
  eliteExamples.slice(0, 5).forEach(ex => console.log(`     - ${ex.name}: ${ex.acceptance}`));
  console.log();

  console.log('═══════════════════════════════════════════════════════════');
  console.log('                THRESHOLD RECOMMENDATION');
  console.log('═══════════════════════════════════════════════════════════\n');

  const pctWithStrengths = (hasStrengths / schools.length) * 100;

  console.log('Current: BASE=7, FULL=10\n');

  if (pctWithStrengths < 30) {
    console.log(`⚠️  WARNING: Only ${pctWithStrengths.toFixed(1)}% have strengths`);
    console.log('   Suggested: BASE=5, FULL=7\n');
  } else if (pctWithStrengths < 50) {
    console.log(`⚠️  CAUTION: ${pctWithStrengths.toFixed(1)}% have strengths`);
    console.log('   Suggested: BASE=6, FULL=8\n');
  } else {
    console.log(`✅ GOOD: ${pctWithStrengths.toFixed(1)}% have strengths`);
    console.log('   BASE=7, FULL=10 reasonable\n');
  }

  const estimated = isElite + Math.round((hasBothData + hasStrengths - hasBothData) * 0.4);
  console.log('Expected passing with BASE=7, FULL=10:');
  console.log(`  Elite: ${isElite}`);
  console.log(`  With data: ~${Math.round((hasBothData + hasStrengths) * 0.4)}`);
  console.log(`  TOTAL: ~${estimated} schools\n`);
}

auditDataQuality().catch(console.error);
