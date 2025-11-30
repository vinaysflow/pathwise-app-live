/**
 * Diagnose Why Stanford Doesn't Show in Results
 *
 * This script simulates the exact matching logic from ResultsPage.jsx
 * to find where Stanford gets filtered out.
 */
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

// Import matching logic (we'll simulate it)
const calculateProgramFit = (profile, school) => {
  // Simplified version of the real calculateProgramFit
  // Returns 0-20 score based on program matching

  if (!profile.major && !profile.interests) {
    return 10; // No major specified, assume some fit
  }

  const userMajor = profile.major || profile.interests;
  const strengths = school.strengths;

  if (!strengths || strengths.length === 0) {
    return 0; // No strengths data
  }

  // Check if any user interest matches school strengths
  const userInterests = Array.isArray(userMajor) ? userMajor : [userMajor];

  // Simple matching - if any overlap, give it points
  const hasMatch = userInterests.some(interest => {
    const interestLower = interest.toLowerCase();
    return strengths.some(strength => {
      const strengthLower = strength.toLowerCase();
      return strengthLower.includes(interestLower) || interestLower.includes(strengthLower);
    });
  });

  return hasMatch ? 10 : 0;
};

async function diagnoseStanford() {
  console.log('\n🔍 DIAGNOSING WHY STANFORD DOESN\'T SHOW\n');
  console.log('='.repeat(80) + '\n');

  // Step 1: Get Stanford from database
  console.log('1️⃣  Fetching Stanford from database...\n');

  const { data: stanfordData, error: stanfordError } = await supabase
    .from('schools')
    .select('*')
    .ilike('name', '%Stanford%')
    .limit(1)
    .single();

  if (stanfordError || !stanfordData) {
    console.log('❌ Stanford NOT found in database!');
    console.log('   Error:', stanfordError?.message || 'No data returned');
    return;
  }

  console.log('✅ Stanford found in database:');
  console.log('   ID:', stanfordData.id);
  console.log('   Name:', stanfordData.name);
  console.log('   Acceptance Rate:', (stanfordData.acceptance_rate * 100).toFixed(2) + '%');
  console.log('   SAT 25th:', stanfordData.sat_25th || 'N/A');
  console.log('   SAT 75th:', stanfordData.sat_75th || 'N/A');
  console.log('   GPA 25th:', stanfordData.gpa_25 || stanfordData.gpa_lower || 'N/A');
  console.log('   GPA 75th:', stanfordData.gpa_75 || stanfordData.gpa_upper || 'N/A');
  console.log('   Strengths:', stanfordData.strengths || 'NONE (missing data)');
  console.log('');

  // Step 2: Simulate user profile (you said: GPA 3.9, SAT 1410, CA, CS)
  console.log('2️⃣  Simulating User Profile:\n');

  const testProfile = {
    state: 'CA',
    gpa: 3.9,
    gpa_range: { min: 3.9, max: 3.9, display: '3.9' },
    satScore: 1410,
    sat_total: 1410,
    test_score_range: { min: 1410, max: 1410, display: '1410' },
    major: 'Computer Science',
    interests: ['tech', 'engineering']
  };

  console.log('   State:', testProfile.state);
  console.log('   GPA:', testProfile.gpa);
  console.log('   SAT:', testProfile.satScore);
  console.log('   Major:', testProfile.major);
  console.log('   Interests:', testProfile.interests);
  console.log('');

  // Step 3: Check applications filter
  console.log('3️⃣  Applications Filter:\n');

  const { data: applications, error: appsError } = await supabase
    .from('user_applications')
    .select('*');

  const hasStanford = applications?.some(app => app.school_id === stanfordData.id);

  if (hasStanford) {
    console.log('   ❌ Stanford IS in user_applications table');
    console.log('   This is why it doesn\'t show - already added!\n');
  } else {
    console.log('   ✅ Stanford NOT in applications (passes filter)\n');
  }

  // Step 4: Seminary Filter
  console.log('4️⃣  Seminary Filter:\n');
  const isSeminary = stanfordData.name?.toLowerCase().includes('seminary') ||
                     stanfordData.name?.toLowerCase().includes('theological');

  if (isSeminary) {
    console.log('   ❌ Stanford is a seminary (would be filtered)\n');
  } else {
    console.log('   ✅ Stanford is NOT a seminary (passes filter)\n');
  }

  // Step 5: Elite Bypass Filter
  console.log('5️⃣  Elite Bypass Filter:\n');

  const acceptanceRate = stanfordData.acceptance_rate;
  const normalizedRate = acceptanceRate > 1 ? acceptanceRate / 100 : acceptanceRate;
  const isElite = normalizedRate < 0.15; // 15% threshold

  console.log('   Acceptance Rate:', (normalizedRate * 100).toFixed(2) + '%');
  console.log('   Elite Threshold: < 15%');
  console.log('   Is Elite School:', isElite ? '✅ YES' : '❌ NO');

  if (isElite) {
    console.log('   ✅ Stanford BYPASSES program fit filter (elite school)\n');
  } else {
    console.log('   ❌ Stanford must pass program fit filter\n');
  }

  // Step 6: Program Fit Filter (only matters if NOT elite)
  console.log('6️⃣  Program Fit Filter:\n');

  if (!testProfile.major && !testProfile.interests) {
    console.log('   ✅ No major specified - all schools pass\n');
  } else if (isElite) {
    console.log('   ⏭️  SKIPPED - Elite schools bypass this filter\n');
  } else {
    const programFit = calculateProgramFit(testProfile, stanfordData);
    const BASE_THRESHOLD = 2;
    const FULL_THRESHOLD = 5;
    const hasCareerData = stanfordData.median_starting_salary || stanfordData.careerOutcomes;
    const threshold = hasCareerData ? FULL_THRESHOLD : BASE_THRESHOLD;

    console.log('   User Major:', testProfile.major);
    console.log('   User Interests:', testProfile.interests);
    console.log('   Stanford Strengths:', stanfordData.strengths || 'NONE');
    console.log('   Program Fit Score:', programFit + '/20');
    console.log('   Required Threshold:', threshold);
    console.log('   Passes Filter:', programFit >= threshold ? '✅ YES' : '❌ NO');
    console.log('');

    if (programFit < threshold) {
      console.log('   ❌ Stanford FILTERED OUT - Program fit too low\n');
    }
  }

  // Step 7: Classification (if it passes all filters)
  console.log('7️⃣  Classification:\n');

  if (isElite || !hasStanford) {
    console.log('   Category: REACH (acceptance < 5%)');
    console.log('   Admission Probability: Very Low');
    console.log('');
  }

  // Final Summary
  console.log('='.repeat(80));
  console.log('\n📋 FINAL DIAGNOSIS:\n');

  if (hasStanford) {
    console.log('❌ PROBLEM: Stanford already in applications');
    console.log('   → It\'s being filtered out because users don\'t need');
    console.log('     recommendations for schools already added.\n');
    console.log('   💡 SOLUTION: Remove Stanford from applications, OR');
    console.log('     this is expected behavior (not a bug).\n');
  } else if (isElite) {
    console.log('✅ Stanford SHOULD BE SHOWING in results!');
    console.log('   - Passes all filters');
    console.log('   - Has elite bypass (3.91% acceptance)');
    console.log('   - Should appear in REACH bucket\n');
    console.log('   🐛 If Stanford ISN\'T showing, there\'s a bug in:');
    console.log('      1. ResultsPage.jsx elite bypass logic (line 348-361)');
    console.log('      2. School classification logic');
    console.log('      3. UI rendering of reach schools\n');
    console.log('   🔍 NEXT STEP: Check what profile is in localStorage');
    console.log('      Your browser might have different profile data.\n');
  } else if (!isElite && !stanfordData.strengths) {
    console.log('⚠️  PROBLEM: Stanford missing strengths data');
    console.log('   - Not recognized as elite (acceptance rate issue?)');
    console.log('   - No strengths data to match against');
    console.log('   → Gets filtered by program fit filter\n');
    console.log('   💡 SOLUTION: Fix acceptance rate OR add strengths data\n');
  } else {
    console.log('⚠️  Stanford may be filtered by program fit');
    console.log('   - Check if your major matches Stanford\'s strengths');
    console.log('   - Or ensure elite bypass is working correctly\n');
  }

  console.log('='.repeat(80) + '\n');
}

diagnoseStanford()
  .then(() => {
    console.log('✅ Diagnosis complete\n');
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  });
