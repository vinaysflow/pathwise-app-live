const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function correctAudit() {
  console.log('🔬 CORRECTED DATA AUDIT\n');

  const { data: schools } = await supabase
    .from('schools')
    .select('*')
    .limit(2000);

  console.log(`Total schools: ${schools.length}\n`);

  let hasStrengths = 0;
  let hasCareerOutcomes = 0;
  let hasBothData = 0;
  let hasNoData = 0;
  let isElite = 0;

  const strengthsExamples = [];
  const careerExamples = [];
  const eliteExamples = [];

  schools.forEach(school => {
    const acceptanceRate = school.acceptance_rate;
    const normalizedRate = acceptanceRate > 1 ? acceptanceRate / 100 : acceptanceRate;

    // CORRECT CHECK: strengths is an OBJECT, not array
    const hasStr = school.strengths &&
                   typeof school.strengths === 'object' &&
                   school.strengths !== null &&
                   Object.keys(school.strengths).length > 0;

    const hasSalary = school.career_outcomes &&
                      school.career_outcomes.medianStartingSalary;

    const isEliteSchool = normalizedRate && normalizedRate < 0.15;

    if (hasStr) {
      hasStrengths++;
      if (strengthsExamples.length < 5) {
        const keys = Object.keys(school.strengths);
        strengthsExamples.push({
          name: school.name,
          count: keys.length,
          sample: keys.slice(0, 3)
        });
      }
    }

    if (hasSalary) {
      hasCareerOutcomes++;
      if (careerExamples.length < 5) {
        careerExamples.push({
          name: school.name,
          salary: school.career_outcomes.medianStartingSalary
        });
      }
    }

    if (hasStr && hasSalary) hasBothData++;
    if (!hasStr && !hasSalary) hasNoData++;

    if (isEliteSchool) {
      isElite++;
      if (eliteExamples.length < 5) {
        eliteExamples.push({
          name: school.name,
          acceptance: (normalizedRate * 100).toFixed(1) + '%'
        });
      }
    }
  });

  console.log('═══════════════════════════════════════════════════════════');
  console.log('                   CORRECTED DATA AUDIT');
  console.log('═══════════════════════════════════════════════════════════\n');

  console.log(`📚 Schools with STRENGTHS: ${hasStrengths} (${((hasStrengths/schools.length)*100).toFixed(1)}%)`);
  console.log('   Examples:');
  strengthsExamples.forEach(ex => {
    console.log(`     - ${ex.name}: ${ex.count} programs [${ex.sample.join(', ')}...]`);
  });
  console.log();

  console.log(`💰 Schools with CAREER OUTCOMES: ${hasCareerOutcomes} (${((hasCareerOutcomes/schools.length)*100).toFixed(1)}%)`);
  console.log('   Examples:');
  careerExamples.forEach(ex => {
    console.log(`     - ${ex.name}: $${ex.salary}`);
  });
  console.log();

  console.log(`✅ Schools with BOTH: ${hasBothData} (${((hasBothData/schools.length)*100).toFixed(1)}%)`);
  console.log();

  console.log(`❌ Schools with NO DATA: ${hasNoData} (${((hasNoData/schools.length)*100).toFixed(1)}%)`);
  console.log();

  console.log(`🎯 ELITE schools: ${isElite} (${((isElite/schools.length)*100).toFixed(1)}%)`);
  console.log('   Examples:');
  eliteExamples.forEach(ex => {
    console.log(`     - ${ex.name}: ${ex.acceptance}`);
  });
  console.log();

  console.log('═══════════════════════════════════════════════════════════');
  console.log('                THRESHOLD RECOMMENDATION');
  console.log('═══════════════════════════════════════════════════════════\n');

  const pctWithStrengths = (hasStrengths / schools.length) * 100;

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

  const estimated = isElite + Math.round((hasBothData + hasStrengths) * 0.4);
  console.log('Expected passing with BASE=7, FULL=10:');
  console.log(`  Elite bypass: ${isElite}`);
  console.log(`  With data (40% pass rate): ~${Math.round((hasBothData + hasStrengths) * 0.4)}`);
  console.log(`  TOTAL ESTIMATE: ~${estimated} schools\n`);
}

correctAudit().catch(console.error);
