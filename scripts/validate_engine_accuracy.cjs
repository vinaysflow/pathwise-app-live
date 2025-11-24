/**
 * Engine Accuracy Validator for Admission Probability Engine
 *
 * Validates that the admission probability calculations are accurate
 * by testing against real-world expectations and known outcomes.
 *
 * This script tests the engine against carefully designed test cases
 * that represent realistic student-school pairings across all categories.
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// We'll call the core algorithm directly with school data
const { calculateAdmissionProbability } = require('../src/services/matching/admissionProbability.js');

/**
 * Test cases representing realistic scenarios
 */
const testCases = [
  // REACH SCHOOLS (Top-tier, highly selective)
  {
    name: 'High achiever at Stanford (reach)',
    profile: { gpa: 4.0, sat_score: 1580 },
    school: 'Stanford University',
    expectedCategory: 'reach',
    expectedProbabilityRange: [0.10, 0.30],
    rationale: 'Even perfect stats make Stanford a reach (4% acceptance rate)'
  },
  {
    name: 'Strong student at MIT (reach)',
    profile: { gpa: 3.9, sat_score: 1520 },
    school: 'Massachusetts Institute of Technology',
    expectedCategory: 'reach',
    expectedProbabilityRange: [0.08, 0.25],
    rationale: 'Above 75th percentile but MIT is still highly selective'
  },
  {
    name: 'Very strong student at Harvard (reach)',
    profile: { gpa: 3.95, sat_score: 1550 },
    school: 'Harvard University',
    expectedCategory: 'reach',
    expectedProbabilityRange: [0.08, 0.25],
    rationale: 'Harvard acceptance rate ~3.4%, always a reach'
  },
  {
    name: 'Above-average at highly selective (reach)',
    profile: { gpa: 3.7, sat_score: 1400 },
    school: 'Stanford University',
    expectedCategory: 'reach',
    expectedProbabilityRange: [0.02, 0.15],
    rationale: 'Good stats but below Stanford median'
  },

  // MATCH SCHOOLS (Target schools, realistic chances)
  {
    name: 'Strong student at UCLA (match)',
    profile: { gpa: 3.8, sat_score: 1400 },
    school: 'University of California-Los Angeles',
    expectedCategory: 'match',
    expectedProbabilityRange: [0.40, 0.70],
    rationale: 'Stats align with UCLA median, reasonable match'
  },
  {
    name: 'Good student at Berkeley (match/reach border)',
    profile: { gpa: 3.85, sat_score: 1450 },
    school: 'University of California-Berkeley',
    expectedCategory: 'match',
    expectedProbabilityRange: [0.35, 0.65],
    rationale: 'Near median for Berkeley, competitive match'
  },
  {
    name: 'Median student at selective school (match)',
    profile: { gpa: 3.6, sat_score: 1300 },
    school: 'University of Washington-Seattle Campus',
    expectedCategory: 'match',
    expectedProbabilityRange: [0.40, 0.70],
    rationale: 'Stats align with UW median'
  },

  // SAFETY SCHOOLS (High probability of acceptance)
  {
    name: 'Strong student at safety school',
    profile: { gpa: 3.8, sat_score: 1400 },
    school: 'Western Washington University',
    expectedCategory: 'safety',
    expectedProbabilityRange: [0.85, 0.99],
    rationale: 'Well above median for high-acceptance school'
  },
  {
    name: 'Good student at accessible school',
    profile: { gpa: 3.5, sat_score: 1200 },
    school: 'Western Washington University',
    expectedCategory: 'safety',
    expectedProbabilityRange: [0.70, 0.90],
    rationale: 'Above median for accessible school'
  },

  // UNREALISTIC (Very low probability)
  {
    name: 'Below average at highly selective (unrealistic)',
    profile: { gpa: 3.0, sat_score: 1100 },
    school: 'Harvard University',
    expectedCategory: 'unrealistic',
    expectedProbabilityRange: [0.00, 0.05],
    rationale: 'Far below Harvard standards'
  },
  {
    name: 'Low stats at selective school (unrealistic)',
    profile: { gpa: 2.8, sat_score: 1000 },
    school: 'Stanford University',
    expectedCategory: 'unrealistic',
    expectedProbabilityRange: [0.00, 0.03],
    rationale: 'Stats well below Stanford range'
  },

  // EDGE CASES (Missing data, unusual scenarios)
  {
    name: 'High GPA, no test scores (test-optional)',
    profile: { gpa: 3.9, sat_score: null, act_score: null },
    school: 'University of California-Berkeley',
    expectedCategory: 'match',
    expectedProbabilityRange: [0.30, 0.70],
    rationale: 'Should still calculate with GPA only'
  },
  {
    name: 'Using ACT instead of SAT',
    profile: { gpa: 3.7, sat_score: null, act_score: 33 },
    school: 'University of Washington-Seattle Campus',
    expectedCategory: 'match',
    expectedProbabilityRange: [0.40, 0.75],
    rationale: 'ACT conversion should work properly'
  }
];

/**
 * Fetch school data from Supabase
 */
async function getSchoolData(supabase, schoolName) {
  const { data, error } = await supabase
    .from('schools')
    .select('*')
    .ilike('name', schoolName)
    .limit(1)
    .single();

  if (error || !data) {
    return null;
  }

  // Transform to format expected by algorithm (percentage → decimal)
  return {
    name: data.name,
    acceptance_rate: data.acceptance_rate ? data.acceptance_rate / 100 : null,
    gpa_lower: data.gpa_lower || data.gpa_25 || null,
    gpa_upper: data.gpa_upper || data.gpa_75 || null,
    sat_25th: data.sat_25th || data.sat_lower || null,
    sat_75th: data.sat_75th || data.sat_upper || null,
    act_25th: data.act_25th || data.act_lower || null,
    act_75th: data.act_75th || data.act_upper || null,
  };
}

/**
 * Run validation tests
 */
async function validateAccuracy() {
  console.log('🎯 Admission Probability Engine - Accuracy Validation\n');
  console.log('=' .repeat(70));

  // Initialize Supabase client
  const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
  );

  let passed = 0;
  let failed = 0;
  const failures = [];

  for (const testCase of testCases) {
    try {
      console.log(`\n📝 Testing: ${testCase.name}`);
      console.log(`   Student: GPA ${testCase.profile.gpa}, SAT ${testCase.profile.sat_score || 'N/A'}`);
      console.log(`   School: ${testCase.school}`);
      console.log(`   Expected: ${testCase.expectedCategory} (${(testCase.expectedProbabilityRange[0]*100).toFixed(0)}-${(testCase.expectedProbabilityRange[1]*100).toFixed(0)}%)`);

      // Fetch school data
      const schoolData = await getSchoolData(supabase, testCase.school);

      if (!schoolData) {
        console.log(`   ⚠️  ERROR: School not found in database`);
        failures.push({
          testCase: testCase.name,
          error: 'School not found in database',
          expected: testCase.expectedCategory
        });
        failed++;
        continue;
      }

      // Calculate using core algorithm
      const result = calculateAdmissionProbability(testCase.profile, schoolData);

      // Check if there was an error
      if (result.error) {
        console.log(`   ⚠️  ERROR: ${result.error}`);
        failures.push({
          testCase: testCase.name,
          error: result.error,
          expected: testCase.expectedCategory
        });
        failed++;
        continue;
      }

      const probability = result.probability;
      const category = result.category;

      console.log(`   Result: ${category} (${(probability*100).toFixed(1)}%)`);

      // Validate category matches
      const categoryMatches = category === testCase.expectedCategory;

      // Validate probability is in expected range
      const probabilityInRange =
        probability >= testCase.expectedProbabilityRange[0] &&
        probability <= testCase.expectedProbabilityRange[1];

      if (categoryMatches && probabilityInRange) {
        console.log(`   ✅ PASS - Category and probability correct`);
        passed++;
      } else {
        console.log(`   ❌ FAIL`);
        if (!categoryMatches) {
          console.log(`      - Category mismatch: expected ${testCase.expectedCategory}, got ${category}`);
        }
        if (!probabilityInRange) {
          console.log(`      - Probability out of range: ${(probability*100).toFixed(1)}% not in ${(testCase.expectedProbabilityRange[0]*100).toFixed(0)}-${(testCase.expectedProbabilityRange[1]*100).toFixed(0)}%`);
        }
        failures.push({
          testCase: testCase.name,
          expected: testCase.expectedCategory,
          expectedRange: testCase.expectedProbabilityRange,
          actual: category,
          actualProbability: probability,
          rationale: testCase.rationale
        });
        failed++;
      }

      // Show metadata
      console.log(`   📊 Metadata: GPA source=${result.metadata.gpaDataSource}, Test=${result.metadata.testScoreDataSource}`);

    } catch (error) {
      console.log(`   ❌ EXCEPTION: ${error.message}`);
      failures.push({
        testCase: testCase.name,
        error: error.message,
        expected: testCase.expectedCategory
      });
      failed++;
    }
  }

  // Summary
  console.log('\n' + '=' .repeat(70));
  console.log('\n📊 Validation Results:\n');
  console.log(`   Total test cases: ${testCases.length}`);
  console.log(`   ✅ Passed: ${passed}`);
  console.log(`   ❌ Failed: ${failed}`);
  console.log(`   Success rate: ${((passed / testCases.length) * 100).toFixed(1)}%`);

  // Show failures in detail
  if (failures.length > 0) {
    console.log('\n' + '─'.repeat(70));
    console.log('\n❌ Failed Test Cases:\n');
    failures.forEach((failure, index) => {
      console.log(`${index + 1}. ${failure.testCase}`);
      if (failure.error) {
        console.log(`   Error: ${failure.error}`);
      } else {
        console.log(`   Expected: ${failure.expected} (${(failure.expectedRange[0]*100).toFixed(0)}-${(failure.expectedRange[1]*100).toFixed(0)}%)`);
        console.log(`   Actual: ${failure.actual} (${(failure.actualProbability*100).toFixed(1)}%)`);
        console.log(`   Rationale: ${failure.rationale}`);
      }
      console.log('');
    });
  }

  // Final verdict
  console.log('=' .repeat(70));
  console.log('\n🎯 Final Verdict:\n');

  const successRate = (passed / testCases.length);

  if (successRate >= 0.90) {
    console.log('✅ ENGINE ACCURACY: EXCELLENT (≥90%)');
    console.log('   - Ready for production deployment');
    console.log('   - Predictions align with real-world expectations\n');
    return true;
  } else if (successRate >= 0.80) {
    console.log('⚠️  ENGINE ACCURACY: GOOD (80-90%)');
    console.log('   - Acceptable for production with disclaimers');
    console.log('   - Monitor closely and adjust weights if needed\n');
    return true;
  } else {
    console.log('❌ ENGINE ACCURACY: NEEDS IMPROVEMENT (<80%)');
    console.log('   - Not ready for production');
    console.log('   - Review failed test cases and adjust algorithm\n');
    return false;
  }
}

// Run the validation
validateAccuracy()
  .then(success => {
    process.exit(success ? 0 : 1);
  })
  .catch(error => {
    console.error('\n❌ Fatal error during validation:', error);
    process.exit(1);
  });
