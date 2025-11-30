/**
 * Simulate EXACT Matching Flow for Stanford
 *
 * This replicates ResultsPage.jsx logic step-by-step
 */
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

// Test profile: GPA 3.7, SAT 1500, CA, Tech major
const testProfile = {
  state: 'CA',
  gpa: 3.7,
  satScore: 1500,
  major: 'Computer Science',
  interests: ['tech', 'engineering']
};

async function simulate() {
  console.log('\n🎯 SIMULATING EXACT MATCHING FLOW\n');
  console.log('='.repeat(80) + '\n');

  // STEP 1: Fetch all schools (like SchoolService.getAll())
  console.log('1️⃣  Fetching all schools...\n');

  const allSchools = [];
  const BATCH_SIZE = 1000;
  let offset = 0;
  let hasMore = true;

  while (hasMore) {
    const { data } = await supabase
      .from('schools')
      .select('*')
      .order('name', { ascending: true })
      .range(offset, offset + BATCH_SIZE - 1);

    if (!data || data.length === 0) {
      hasMore = false;
    } else {
      allSchools.push(...data);
      if (data.length < BATCH_SIZE) {
        hasMore = false;
      } else {
        offset += BATCH_SIZE;
      }
    }
  }

  console.log('Total schools fetched: ' + allSchools.length);

  // Check if Stanford is in the fetched schools
  const stanfordInFetch = allSchools.find(s => s.name === 'Stanford University');
  console.log('Stanford in fetched schools: ' + (stanfordInFetch ? '✅ YES' : '❌ NO'));

  if (!stanfordInFetch) {
    console.log('\\n❌ PROBLEM: Stanford not being fetched!');
    console.log('   This is a SchoolService.getAll() issue\\n');
    return;
  }

  console.log('  Name: ' + stanfordInFetch.name);
  console.log('  Acceptance Rate: ' + (stanfordInFetch.acceptance_rate * 100).toFixed(2) + '%');
  console.log('');

  // STEP 2: Filter by applications (ResultsPage line 276-297)
  console.log('2️⃣  Applications Filter...\\n');

  const { data: applications } = await supabase
    .from('user_applications')
    .select('school_id');

  const existingSchoolIds = new Set((applications || []).map(app => app.school_id));

  console.log('Total applications: ' + existingSchoolIds.size);
  console.log('Stanford in applications: ' + (existingSchoolIds.has('school-243744') ? '❌ YES' : '✅ NO'));

  const afterAppsFilter = allSchools.filter(s => !existingSchoolIds.has(s.id));
  const stanfordAfterApps = afterAppsFilter.find(s => s.name === 'Stanford University');

  console.log('Schools after apps filter: ' + afterAppsFilter.length);
  console.log('Stanford passed: ' + (stanfordAfterApps ? '✅ YES' : '❌ NO'));
  console.log('');

  if (!stanfordAfterApps) {
    console.log('❌ PROBLEM: Stanford filtered by applications!\\n');
    return;
  }

  // STEP 3: Seminary Filter (ResultsPage line 313)
  console.log('3️⃣  Seminary Filter...\\n');

  const afterSeminaryFilter = afterAppsFilter.filter(school => {
    const name = school.name?.toLowerCase() || '';
    const isSeminary = name.includes('seminary') || name.includes('theological');
    return !isSeminary;
  });

  const stanfordAfterSeminary = afterSeminaryFilter.find(s => s.name === 'Stanford University');
  console.log('Schools after seminary filter: ' + afterSeminaryFilter.length);
  console.log('Stanford passed: ' + (stanfordAfterSeminary ? '✅ YES' : '❌ NO'));
  console.log('');

  if (!stanfordAfterSeminary) {
    console.log('❌ PROBLEM: Stanford filtered by seminary filter!\\n');
    return;
  }

  // STEP 4: Program Fit Filter with Elite Bypass (ResultsPage line 342-377)
  console.log('4️⃣  Program Fit Filter (with Elite Bypass)...\\n');

  const afterProgramFitFilter = afterSeminaryFilter.filter(school => {
    // Elite bypass
    const acceptanceRate = school.acceptance_rate;
    const normalizedRate = acceptanceRate > 1 ? acceptanceRate / 100 : acceptanceRate;
    const isElite = normalizedRate && normalizedRate < 0.15;

    if (isElite) {
      return true; // Bypass program fit filter
    }

    // Program fit check (simplified)
    if (!testProfile.major) {
      return true;
    }

    const strengths = school.strengths;
    if (!strengths || strengths.length === 0) {
      return false; // No strengths data, filter out
    }

    // Simple match check
    const hasMatch = strengths.some(strength =>
      strength.toLowerCase().includes('computer') ||
      strength.toLowerCase().includes('tech') ||
      strength.toLowerCase().includes('engineering')
    );

    return hasMatch;
  });

  const stanfordAfterProgramFit = afterProgramFitFilter.find(s => s.name === 'Stanford University');
  console.log('Schools after program fit filter: ' + afterProgramFitFilter.length);
  console.log('Stanford passed: ' + (stanfordAfterProgramFit ? '✅ YES' : '❌ NO'));

  if (stanfordAfterProgramFit) {
    const rate = (stanfordAfterProgramFit.acceptance_rate * 100).toFixed(2);
    console.log('  Acceptance Rate: ' + rate + '%');
    console.log('  Is Elite (< 15%): ' + (stanfordAfterProgramFit.acceptance_rate < 0.15 ? 'YES' : 'NO'));
    console.log('  Elite Bypass: ✅ TRIGGERED');
  }
  console.log('');

  if (!stanfordAfterProgramFit) {
    console.log('❌ PROBLEM: Stanford filtered by program fit!');
    console.log('   Check if elite bypass is working correctly\\n');
    return;
  }

  // STEP 5: Classification
  console.log('5️⃣  Classification...\\n');

  const stanfordRate = stanfordAfterProgramFit.acceptance_rate;
  const category = stanfordRate < 0.05 ? 'reach' : stanfordRate < 0.3 ? 'match' : 'safety';

  console.log('Stanford classification: ' + category.toUpperCase());
  console.log('Acceptance rate: ' + (stanfordRate * 100).toFixed(2) + '%');
  console.log('');

  // Final summary
  console.log('='.repeat(80));
  console.log('\\n📋 FINAL RESULT:\\n');

  console.log('✅ Stanford passed ALL filters!');
  console.log('   Category: ' + category.toUpperCase());
  console.log('   Should appear in results: YES\\n');

  console.log('If Stanford is NOT showing in your browser, the issue is:');
  console.log('  1. Different profile data in browser localStorage');
  console.log('  2. UI rendering bug (reach section not displaying)');
  console.log('  3. State filter active (hiding CA schools)\\n');
}

simulate()
  .then(() => {
    console.log('✅ Simulation complete\\n');
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Error:', error);
    process.exit(1);
  });
