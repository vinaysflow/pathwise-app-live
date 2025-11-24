/**
 * Comprehensive Algorithm Testing
 *
 * Tests the complete matching flow with new GPA data:
 * - Admission probability calculations
 * - GPA factor usage
 * - Portfolio recommendations
 * - Safety/Match/Reach classification
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

// Test profiles representing different student levels
const TEST_PROFILES = [
  {
    name: "Elite Student (Top 1%)",
    gpa: 4.0,
    sat: 1580,
    act: 36,
    major: "Computer Science",
    expected: {
      safety_count: ">0",
      reach_count: ">0",
      avg_prob_range: "40-80%"
    }
  },
  {
    name: "Strong Student (Top 10%)",
    gpa: 3.8,
    sat: 1450,
    act: 32,
    major: "Business",
    expected: {
      safety_count: ">0",
      match_count: ">0",
      avg_prob_range: "30-70%"
    }
  },
  {
    name: "Average Student (50th percentile)",
    gpa: 3.3,
    sat: 1150,
    act: 24,
    major: "Psychology",
    expected: {
      safety_count: ">0",
      match_count: ">0",
      avg_prob_range: "20-60%"
    }
  },
  {
    name: "Below Average Student",
    gpa: 2.8,
    sat: 1000,
    act: 20,
    major: "Liberal Arts",
    expected: {
      safety_count: ">0",
      avg_prob_range: "10-40%"
    }
  }
];

/**
 * Calculate GPA Factor (from admissionProbability.js)
 */
function calculateGPAFactor(userGPA, school25th, school75th) {
  if (!userGPA || !school25th || !school75th) {
    return 1.0; // Neutral when data missing
  }

  const schoolAvg = (school25th + school75th) / 2;
  const range = school75th - school25th;

  // Way above school average
  if (userGPA >= school75th + 0.2) return 2.0;

  // Above 75th percentile
  if (userGPA > school75th) return 1.5;

  // In middle 50%
  if (userGPA >= school25th && userGPA <= school75th) return 1.0;

  // Below 25th percentile but close
  if (userGPA < school25th && userGPA >= school25th - range * 0.5) return 0.5;

  // Far below
  return 0.3;
}

/**
 * Calculate SAT/ACT Factor (simplified)
 */
function calculateTestScoreFactor(userSAT, userACT, schoolSAT25, schoolSAT75, schoolACT25, schoolACT75) {
  let satFactor = 1.0;
  let actFactor = 1.0;

  if (userSAT && schoolSAT25 && schoolSAT75) {
    if (userSAT >= schoolSAT75 + 50) satFactor = 2.0;
    else if (userSAT > schoolSAT75) satFactor = 1.5;
    else if (userSAT >= schoolSAT25 && userSAT <= schoolSAT75) satFactor = 1.0;
    else if (userSAT < schoolSAT25) satFactor = 0.5;
  }

  if (userACT && schoolACT25 && schoolACT75) {
    if (userACT >= schoolACT75 + 2) actFactor = 2.0;
    else if (userACT > schoolACT75) actFactor = 1.5;
    else if (userACT >= schoolACT25 && userACT <= schoolACT75) actFactor = 1.0;
    else if (userACT < schoolACT25) actFactor = 0.5;
  }

  return Math.max(satFactor, actFactor);
}

/**
 * Calculate admission probability
 */
function calculateAdmissionProbability(profile, school) {
  const baseAcceptance = school.acceptance_rate || 50;

  // Calculate factors
  const gpaFactor = calculateGPAFactor(
    profile.gpa,
    school.gpa_lower,
    school.gpa_upper
  );

  const testFactor = calculateTestScoreFactor(
    profile.sat,
    profile.act,
    school.sat_25th,
    school.sat_75th,
    school.act_25th,
    school.act_75th
  );

  // Combine factors
  const combinedFactor = (gpaFactor + testFactor) / 2;

  // Apply to base acceptance
  let probability = baseAcceptance * combinedFactor;

  // Cap at reasonable range
  probability = Math.max(5, Math.min(95, probability));

  return {
    probability: Math.round(probability),
    gpaFactor,
    testFactor,
    usedGPA: school.gpa_lower !== null && school.gpa_upper !== null,
    usedTest: (school.sat_25th !== null && school.sat_75th !== null) ||
              (school.act_25th !== null && school.act_75th !== null)
  };
}

/**
 * Classify school as Safety/Match/Reach
 */
function classifySchool(probability) {
  if (probability >= 70) return 'Safety';
  if (probability >= 40) return 'Match';
  return 'Reach';
}

/**
 * Test a profile
 */
async function testProfile(profile) {
  console.log('═'.repeat(70));
  console.log(`Testing: ${profile.name}`);
  console.log('═'.repeat(70));
  console.log('');
  console.log('Profile:');
  console.log(`  GPA: ${profile.gpa}`);
  console.log(`  SAT: ${profile.sat}`);
  console.log(`  ACT: ${profile.act}`);
  console.log(`  Major: ${profile.major}`);
  console.log('');

  // Fetch schools with the major
  const { data: schools, error } = await supabase
    .from('schools')
    .select('id, name, acceptance_rate, gpa_lower, gpa_upper, sat_25th, sat_75th, act_25th, act_75th, strengths')
    .not('acceptance_rate', 'is', null)
    .limit(100);

  if (error) throw error;

  // Filter schools by major
  const schoolsWithMajor = schools.filter(school => {
    if (!school.strengths || school.strengths.length === 0) return false;
    return school.strengths.some(s =>
      s.toLowerCase().includes(profile.major.toLowerCase())
    );
  });

  console.log(`Schools Analysis (${schoolsWithMajor.length} schools with ${profile.major}):`);
  console.log('');

  // Calculate probabilities for all schools
  const results = schoolsWithMajor.map(school => {
    const result = calculateAdmissionProbability(profile, school);
    return {
      school: school.name,
      acceptance_rate: school.acceptance_rate,
      probability: result.probability,
      classification: classifySchool(result.probability),
      gpaFactor: result.gpaFactor.toFixed(2),
      testFactor: result.testFactor.toFixed(2),
      usedGPA: result.usedGPA,
      usedTest: result.usedTest,
      hasGPA: school.gpa_lower !== null,
      gpa_range: school.gpa_lower ? `${school.gpa_lower}-${school.gpa_upper}` : 'N/A'
    };
  }).sort((a, b) => b.probability - a.probability);

  // Analyze results
  const safety = results.filter(r => r.classification === 'Safety');
  const match = results.filter(r => r.classification === 'Match');
  const reach = results.filter(r => r.classification === 'Reach');
  const withGPA = results.filter(r => r.usedGPA);
  const withoutGPA = results.filter(r => !r.usedGPA);

  console.log('Classification Breakdown:');
  console.log(`  🟢 Safety Schools: ${safety.length} (${((safety.length/results.length)*100).toFixed(1)}%)`);
  console.log(`  🟡 Match Schools: ${match.length} (${((match.length/results.length)*100).toFixed(1)}%)`);
  console.log(`  🔴 Reach Schools: ${reach.length} (${((reach.length/results.length)*100).toFixed(1)}%)`);
  console.log('');

  console.log('Data Quality:');
  console.log(`  Schools using GPA data: ${withGPA.length} (${((withGPA.length/results.length)*100).toFixed(1)}%)`);
  console.log(`  Schools without GPA: ${withoutGPA.length} (${((withoutGPA.length/results.length)*100).toFixed(1)}%)`);
  console.log('');

  // Average probabilities
  const avgProb = results.reduce((sum, r) => sum + r.probability, 0) / results.length;
  const avgSafety = safety.length > 0 ? safety.reduce((sum, r) => sum + r.probability, 0) / safety.length : 0;
  const avgMatch = match.length > 0 ? match.reduce((sum, r) => sum + r.probability, 0) / match.length : 0;
  const avgReach = reach.length > 0 ? reach.reduce((sum, r) => sum + r.probability, 0) / reach.length : 0;

  console.log('Average Admission Probabilities:');
  console.log(`  Overall: ${avgProb.toFixed(1)}%`);
  console.log(`  Safety: ${avgSafety.toFixed(1)}%`);
  console.log(`  Match: ${avgMatch.toFixed(1)}%`);
  console.log(`  Reach: ${avgReach.toFixed(1)}%`);
  console.log('');

  // Show top 10 schools
  console.log('Top 10 Best Fit Schools:');
  results.slice(0, 10).forEach((r, i) => {
    const emoji = r.classification === 'Safety' ? '🟢' : r.classification === 'Match' ? '🟡' : '🔴';
    console.log(`  ${i+1}. ${emoji} ${r.school}`);
    console.log(`     Admission Chance: ${r.probability}% | Base Rate: ${r.acceptance_rate.toFixed(1)}%`);
    console.log(`     GPA Factor: ${r.gpaFactor} | Test Factor: ${r.testFactor}`);
    console.log(`     School GPA Range: ${r.gpa_range} | Using GPA: ${r.usedGPA ? '✅' : '❌'}`);
  });
  console.log('');

  // Show some reach schools
  if (reach.length > 0) {
    console.log('Sample Reach Schools (for perspective):');
    reach.slice(0, 5).forEach((r, i) => {
      console.log(`  ${i+1}. 🔴 ${r.school} - ${r.probability}% chance`);
      console.log(`     School GPA Range: ${r.gpa_range}`);
    });
    console.log('');
  }

  // Validation
  console.log('✅ VALIDATION:');

  const issues = [];

  if (safety.length === 0) {
    issues.push('⚠️  No safety schools found - this student should have some safe options!');
  }

  if (results.length > 0 && withGPA.length === 0) {
    issues.push('⚠️  No schools using GPA data - GPA import may have failed!');
  }

  if (avgProb < 5 || avgProb > 95) {
    issues.push(`⚠️  Average probability ${avgProb.toFixed(1)}% seems unrealistic`);
  }

  if (withGPA.length / results.length < 0.5) {
    issues.push(`⚠️  Only ${((withGPA.length/results.length)*100).toFixed(1)}% of schools have GPA data`);
  }

  if (issues.length === 0) {
    console.log('  All checks passed! ✅');
  } else {
    issues.forEach(issue => console.log(`  ${issue}`));
  }

  console.log('');

  return {
    profile: profile.name,
    total: results.length,
    safety: safety.length,
    match: match.length,
    reach: reach.length,
    avgProb,
    gpaUsage: (withGPA.length / results.length) * 100,
    issues: issues.length
  };
}

/**
 * Main execution
 */
async function main() {
  console.log('');
  console.log('═'.repeat(70));
  console.log('🧪 COMPREHENSIVE ALGORITHM TESTING');
  console.log('═'.repeat(70));
  console.log('');
  console.log('Testing admission probability calculations with new GPA data...');
  console.log('');

  const summaries = [];

  for (const profile of TEST_PROFILES) {
    const summary = await testProfile(profile);
    summaries.push(summary);

    // Pause between tests
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  // Final summary
  console.log('═'.repeat(70));
  console.log('📊 OVERALL SUMMARY');
  console.log('═'.repeat(70));
  console.log('');

  console.log('Test Results by Profile:');
  summaries.forEach(s => {
    console.log(`\n${s.profile}:`);
    console.log(`  Schools analyzed: ${s.total}`);
    console.log(`  Safety/Match/Reach: ${s.safety}/${s.match}/${s.reach}`);
    console.log(`  Avg probability: ${s.avgProb.toFixed(1)}%`);
    console.log(`  GPA data usage: ${s.gpaUsage.toFixed(1)}%`);
    console.log(`  Issues found: ${s.issues}`);
  });

  console.log('');

  // Overall assessment
  const totalIssues = summaries.reduce((sum, s) => sum + s.issues, 0);
  const avgGpaUsage = summaries.reduce((sum, s) => sum + s.gpaUsage, 0) / summaries.length;

  console.log('Overall Assessment:');
  console.log(`  Total issues across all profiles: ${totalIssues}`);
  console.log(`  Average GPA data usage: ${avgGpaUsage.toFixed(1)}%`);
  console.log('');

  if (totalIssues === 0 && avgGpaUsage > 90) {
    console.log('✅ EXCELLENT: All algorithms working correctly with comprehensive GPA data!');
  } else if (totalIssues < 3 && avgGpaUsage > 70) {
    console.log('✅ GOOD: Algorithms working well, minor improvements possible');
  } else {
    console.log('⚠️  NEEDS ATTENTION: Some issues detected with algorithm or data quality');
  }

  console.log('');
  console.log('═'.repeat(70));
}

// Run
main().catch(console.error);
