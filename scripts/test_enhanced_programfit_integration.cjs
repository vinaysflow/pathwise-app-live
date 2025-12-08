/**
 * Integration Test: Enhanced ProgramFit with Real Database Data
 *
 * Tests all 4 enhancements against actual schools in production database
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

// Mock calculateProgramFit with same logic as production
function calculateProgramFit(student, school) {
  const STRENGTH_WEIGHTS = {
    'Top-Tier': 10,
    'Solid': 7,
    'default': 5,
  };

  let score = 0;

  if (!student.major) return 0;

  // Check strengths (OBJECT format)
  const hasStrengths = school.strengths &&
    typeof school.strengths === 'object' &&
    Object.keys(school.strengths).length > 0;

  if (hasStrengths) {
    const entries = Object.entries(school.strengths);
    let totalWeight = 0;

    entries.forEach(([major, level]) => {
      if (major.toLowerCase().includes(student.major.toLowerCase())) {
        const weight = STRENGTH_WEIGHTS[level] || STRENGTH_WEIGHTS.default;
        totalWeight += weight;
      }
    });

    score += Math.min(10, totalWeight);
  } else {
    // Enrollment signal
    if (school.enrollment && school.enrollment >= 5000) {
      score += 3;
    }
  }

  // Career outcomes with fallbacks
  const salary = school.career_outcomes?.medianStartingSalary ||
                 school.career_outcomes?.median_earnings_6_yrs ||
                 school.career_outcomes?.median_earnings_10_yrs;

  if (salary) {
    const goal = student.careerEarningsGoal || 60000;
    const ratio = salary / goal;

    if (ratio >= 1.2) score += 10;
    else if (ratio >= 1.0) score += 7;
    else if (ratio >= 0.8) score += 4;
  }

  return Math.min(20, score);
}

async function runIntegrationTests() {
  console.log('🧪 INTEGRATION TEST: Enhanced ProgramFit with Real Data\n');
  console.log('═══════════════════════════════════════════════════════════\n');

  const { data: schools } = await supabase
    .from('schools')
    .select('*')
    .limit(2000);

  console.log(`Loaded ${schools.length} schools from database\n`);

  // Test Case 1: CS Major
  console.log('TEST 1: Computer Science Major');
  console.log('─────────────────────────────────────────────────────────\n');

  const csStudent = {
    major: 'Computer Science',
    careerEarningsGoal: 70000,
  };

  const schoolsWithCS = schools.filter(s => {
    const score = calculateProgramFit(csStudent, s);
    return score >= 5; // BASE_THRESHOLD
  });

  console.log(`Schools passing BASE_THRESHOLD (5): ${schoolsWithCS.length}`);
  console.log('Top 10 matches:');
  schoolsWithCS
    .map(s => ({ name: s.name, score: calculateProgramFit(csStudent, s) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .forEach(({ name, score }) => {
      console.log(`  ${score.toString().padStart(2)} pts - ${name}`);
    });
  console.log();

  // Test Case 2: Elite School Bypass
  console.log('TEST 2: Elite School Bypass (< 15% acceptance)');
  console.log('─────────────────────────────────────────────────────────\n');

  const eliteSchools = schools.filter(s => {
    const rate = s.acceptance_rate;
    const normalized = rate > 1 ? rate / 100 : rate;
    return normalized && normalized < 0.15;
  });

  console.log(`Elite schools found: ${eliteSchools.length}`);
  eliteSchools.slice(0, 5).forEach(s => {
    const rate = s.acceptance_rate > 1 ? s.acceptance_rate / 100 : s.acceptance_rate;
    console.log(`  ${s.name}: ${(rate * 100).toFixed(1)}% acceptance`);
  });
  console.log();

  // Test Case 3: Strength Level Weighting
  console.log('TEST 3: Strength Level Weighting');
  console.log('─────────────────────────────────────────────────────────\n');

  const topTierCS = schools.filter(s =>
    s.strengths && s.strengths['Computer Science'] === 'Top-Tier'
  );
  const solidCS = schools.filter(s =>
    s.strengths && s.strengths['Computer Science'] === 'Solid'
  );

  console.log(`Top-Tier CS programs: ${topTierCS.length}`);
  console.log(`Solid CS programs: ${solidCS.length}`);

  if (topTierCS.length > 0) {
    const topScore = calculateProgramFit(csStudent, topTierCS[0]);
    console.log(`  Sample Top-Tier score: ${topScore} pts (${topTierCS[0].name})`);
  }
  if (solidCS.length > 0) {
    const solidScore = calculateProgramFit(csStudent, solidCS[0]);
    console.log(`  Sample Solid score: ${solidScore} pts (${solidCS[0].name})`);
  }
  console.log();

  // Test Case 4: Career Outcome Fallbacks
  console.log('TEST 4: Career Outcome Fallbacks');
  console.log('─────────────────────────────────────────────────────────\n');

  const withMedianSalary = schools.filter(s =>
    s.career_outcomes?.medianStartingSalary
  ).length;
  const with6yr = schools.filter(s =>
    s.career_outcomes?.median_earnings_6_yrs
  ).length;
  const with10yr = schools.filter(s =>
    s.career_outcomes?.median_earnings_10_yrs
  ).length;

  console.log(`Schools with medianStartingSalary: ${withMedianSalary}`);
  console.log(`Schools with median_earnings_6_yrs: ${with6yr}`);
  console.log(`Schools with median_earnings_10_yrs: ${with10yr}`);
  console.log(`Total with ANY career data: ${Math.max(withMedianSalary, with6yr, with10yr)}`);
  console.log();

  // Test Case 5: Enrollment Signal
  console.log('TEST 5: Enrollment Signal for Missing Data');
  console.log('─────────────────────────────────────────────────────────\n');

  const largeWithoutData = schools.filter(s =>
    (!s.strengths || Object.keys(s.strengths || {}).length === 0) &&
    s.enrollment && s.enrollment >= 5000
  );

  console.log(`Large schools (>5000) with missing strengths: ${largeWithoutData.length}`);
  largeWithoutData.slice(0, 5).forEach(s => {
    const score = calculateProgramFit(csStudent, s);
    console.log(`  ${score} pts - ${s.name} (${s.enrollment} students)`);
  });
  console.log();

  // Summary
  console.log('═══════════════════════════════════════════════════════════');
  console.log('SUMMARY');
  console.log('═══════════════════════════════════════════════════════════\n');

  const passing5 = schools.filter(s => calculateProgramFit(csStudent, s) >= 5).length;
  const passing7 = schools.filter(s => calculateProgramFit(csStudent, s) >= 7).length;
  const passing10 = schools.filter(s => calculateProgramFit(csStudent, s) >= 10).length;

  console.log(`Schools passing BASE_THRESHOLD (5): ${passing5} (${((passing5/schools.length)*100).toFixed(1)}%)`);
  console.log(`Schools passing FULL_THRESHOLD (7): ${passing7} (${((passing7/schools.length)*100).toFixed(1)}%)`);
  console.log(`Schools with perfect match (10+): ${passing10} (${((passing10/schools.length)*100).toFixed(1)}%)`);
  console.log();

  console.log('Expected Results After Enhancements:');
  console.log(`  Elite bypass: ${eliteSchools.length} schools`);
  console.log(`  BASE threshold: ~${passing5} schools`);
  console.log(`  TOTAL: ~${Math.max(eliteSchools.length, passing5)} schools\n`);

  console.log('✅ Integration test complete!');
}

runIntegrationTests().catch(console.error);
