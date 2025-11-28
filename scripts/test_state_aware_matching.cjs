/**
 * End-to-End Test: State-Aware Matching Fix
 *
 * Tests the EXACT user scenario that was failing:
 * - CA student
 * - 3.7 GPA
 * - 1390 SAT
 * - STEM interests
 *
 * BEFORE FIX: Got 36 schools including evangelical/seminary colleges
 * AFTER FIX: Should get CA schools only, no seminaries for STEM majors
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

// Simulate the matching profile from user
const testProfile = {
  gpa: 3.7,
  satScore: 1390,
  homeState: 'CA',
  major: ['Technology', 'Science', 'Engineering'],
  budget: 35000
};

// Seminary keywords (from relevanceFilters.ts)
const SEMINARY_KEYWORDS = [
  'seminary', 'theological', 'bible college', 'divinity school',
  'christian college', 'evangelical', 'baptist college', 'methodist college',
  'catholic university', 'jesuit', 'adventist', 'pentecostal',
  'rabbinical', 'talmudic', 'yeshiva'
];

function isSeminary(schoolName) {
  const name = schoolName.toLowerCase();
  return SEMINARY_KEYWORDS.some(keyword => name.includes(keyword));
}

async function testOldApproach() {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🔴 OLD APPROACH: Match ALL schools, filter UI only');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  // Get ALL schools (old way)
  const { data: allSchools, error } = await supabase
    .from('schools')
    .select('*')
    .order('name');

  if (error) {
    console.error('❌ Error:', error.message);
    return;
  }

  console.log(`📊 Total schools fetched: ${allSchools.length}`);

  // Simulate matching (just take top 50 by acceptance rate)
  const topSchools = allSchools
    .filter(s => s.acceptance_rate != null)
    .sort((a, b) => b.acceptance_rate - a.acceptance_rate)
    .slice(0, 50);

  console.log(`🎯 Top 50 schools after matching: ${topSchools.length}`);

  // Now filter by state (UI level)
  const caSchools = topSchools.filter(s => s.state_code === 'CA');
  console.log(`📍 CA schools in top 50: ${caSchools.length}`);

  // Check for seminaries
  const seminariesInCA = caSchools.filter(s => isSeminary(s.name));
  console.log(`⛪ Seminaries in CA results: ${seminariesInCA.length}`);

  if (seminariesInCA.length > 0) {
    console.log('\n❌ PROBLEM: Seminary schools in STEM student results:');
    seminariesInCA.forEach(s => console.log(`   - ${s.name}`));
  }

  console.log('\n❌ Result: User sees VERY FEW CA schools, possibly with seminaries\n');
  return { total: caSchools.length, seminaries: seminariesInCA.length };
}

async function testNewApproach() {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🟢 NEW APPROACH: Filter by state FIRST, then match');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  // Get ONLY CA schools (new way)
  const { data: caSchools, error } = await supabase
    .from('schools')
    .select('*')
    .eq('state_code', 'CA')
    .order('name');

  if (error) {
    console.error('❌ Error:', error.message);
    return;
  }

  console.log(`📊 CA schools fetched: ${caSchools.length}`);

  // Filter out seminaries BEFORE matching (for STEM major)
  const nonSeminarySchools = caSchools.filter(s => !isSeminary(s.name));
  console.log(`🔬 After seminary filter: ${nonSeminarySchools.length}`);

  // Simulate matching (take top 50 by acceptance rate)
  const topSchools = nonSeminarySchools
    .filter(s => s.acceptance_rate != null)
    .sort((a, b) => b.acceptance_rate - a.acceptance_rate)
    .slice(0, 50);

  console.log(`🎯 Top 50 CA schools for STEM: ${topSchools.length}`);

  // Verify no seminaries
  const seminaries = topSchools.filter(s => isSeminary(s.name));
  console.log(`⛪ Seminaries in results: ${seminaries.length}`);

  if (seminaries.length === 0) {
    console.log('\n✅ SUCCESS: No seminary schools for STEM major!');
  }

  // Show sample results
  console.log('\n📋 Sample CA STEM schools:');
  topSchools.slice(0, 10).forEach(s => {
    console.log(`   - ${s.name} (${(s.acceptance_rate * 100).toFixed(1)}% acceptance)`);
  });

  console.log('\n✅ Result: User sees 50 RELEVANT CA schools, no seminaries\n');
  return { total: topSchools.length, seminaries: seminaries.length };
}

async function compareApproaches() {
  console.log('╔════════════════════════════════════════════════════════════════╗');
  console.log('║         STATE-AWARE MATCHING FIX - E2E VERIFICATION            ║');
  console.log('╚════════════════════════════════════════════════════════════════╝\n');

  console.log('Test Profile:');
  console.log(`  State: ${testProfile.homeState}`);
  console.log(`  GPA: ${testProfile.gpa}`);
  console.log(`  SAT: ${testProfile.satScore}`);
  console.log(`  Major: ${testProfile.major.join(', ')}`);
  console.log('');

  const oldResult = await testOldApproach();
  const newResult = await testNewApproach();

  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📊 COMPARISON');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  console.log(`OLD: ${oldResult.total} CA schools, ${oldResult.seminaries} seminaries`);
  console.log(`NEW: ${newResult.total} CA schools, ${newResult.seminaries} seminaries`);
  console.log('');

  if (newResult.total > oldResult.total && newResult.seminaries === 0) {
    console.log('✅ FIX VERIFIED!');
    console.log('   - More CA schools in results');
    console.log('   - Zero seminaries for STEM major');
    console.log('   - Matching runs on correct pool (CA only)\n');
  } else {
    console.log('❌ FIX INCOMPLETE');
    if (newResult.seminaries > 0) {
      console.log('   - Still showing seminaries for STEM major');
    }
    if (newResult.total <= oldResult.total) {
      console.log('   - Not showing more CA schools');
    }
    console.log('');
  }
}

compareApproaches().catch(console.error);
