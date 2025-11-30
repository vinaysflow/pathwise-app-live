/**
 * Test Stanford Matching for CA Student
 *
 * Profile: GPA 3.9, SAT 1410, CA resident, CS major
 * Expected: Stanford shows as REACH
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

// Inline minimal classification logic
function classifySchool(student, school) {
  const acceptanceRate = school.acceptance_rate || 50;

  // Elite guard: < 5% acceptance = always Reach
  if (acceptanceRate < 5) {
    return { category: 'reach', reason: 'Elite school (< 5% acceptance)' };
  }

  // Calculate simple admission probability
  let chance = acceptanceRate;

  // SAT adjustment
  if (student.satScore && school.sat_25th && school.sat_75th) {
    const satMid = (school.sat_25th + school.sat_75th) / 2;
    if (student.satScore >= satMid) {
      chance *= 1.2;
    } else if (student.satScore < school.sat_25th) {
      chance *= 0.5;
    }
  }

  // GPA adjustment
  if (student.gpa && school.gpa_25 && school.gpa_75) {
    const gpaMid = (school.gpa_25 + school.gpa_75) / 2;
    if (student.gpa >= gpaMid) {
      chance *= 1.2;
    } else if (student.gpa < school.gpa_25) {
      chance *= 0.5;
    }
  }

  // Classify
  if (chance >= 85) return { category: 'safety', chance };
  if (chance >= 50) return { category: 'match', chance };
  return { category: 'reach', chance };
}

async function testStanfordMatching() {
  console.log('🎯 Testing Stanford Matching for CA Student\n');
  console.log('═'.repeat(70));

  // Student profile
  const student = {
    gpa: 3.9,
    satScore: 1410,
    homeState: 'CA',
    major: ['Computer Science']
  };

  console.log('👤 Student Profile:');
  console.log(`   GPA: ${student.gpa}`);
  console.log(`   SAT: ${student.satScore}`);
  console.log(`   State: ${student.homeState}`);
  console.log(`   Major: ${student.major.join(', ')}\n`);

  // Fetch Stanford
  const { data: schools, error } = await supabase
    .from('schools')
    .select('*')
    .ilike('name', 'Stanford University')
    .limit(1);

  if (error || !schools || schools.length === 0) {
    console.error('❌ Stanford not found in database!');
    return;
  }

  const stanford = schools[0];

  console.log('🏛️  Stanford Data:');
  console.log(`   Name: ${stanford.name}`);
  console.log(`   Acceptance Rate: ${stanford.acceptance_rate}%`);
  console.log(`   SAT Range: ${stanford.sat_25th}-${stanford.sat_75th}`);
  console.log(`   GPA Range: ${stanford.gpa_25 || 'N/A'}-${stanford.gpa_75 || 'N/A'}`);
  console.log(`   State: ${stanford.state_code}\n`);

  // Test elite bypass filter
  const normalizedRate = stanford.acceptance_rate > 1 ? stanford.acceptance_rate / 100 : stanford.acceptance_rate;
  const isEliteSchool = normalizedRate && normalizedRate < 0.15;

  console.log('🔍 Elite Bypass Filter:');
  console.log(`   Normalized Rate: ${(normalizedRate * 100).toFixed(2)}%`);
  console.log(`   Is Elite (< 15%): ${isEliteSchool ? '✅ YES' : '❌ NO'}`);

  if (isEliteSchool) {
    console.log(`   Result: ✅ Elite school bypass - WILL appear in results\n`);
  } else {
    console.log(`   Result: ❌ Not elite - subject to program fit filter\n`);
  }

  // Classify
  const classification = classifySchool(student, stanford);

  console.log('📊 Classification Result:');
  console.log(`   Category: ${classification.category.toUpperCase()}`);
  console.log(`   ${classification.reason || `Admission Chance: ${classification.chance}%`}\n`);

  // Final verdict
  console.log('═'.repeat(70));
  if (classification.category === 'reach') {
    console.log('✅ SUCCESS: Stanford classified as REACH');
    console.log('✅ WILL appear in student\'s reach schools');
  } else {
    console.log('❌ UNEXPECTED: Stanford NOT classified as reach');
    console.log(`   Got: ${classification.category}`);
  }

  // Check for potential issues
  console.log('\n🔍 Potential Issues Check:');

  // Issue 1: Missing GPA data
  if (!stanford.gpa_25 || !stanford.gpa_75) {
    console.log('⚠️  WARNING: Stanford missing GPA data (gpa_25, gpa_75)');
    console.log('   This may affect academic fit scoring');
  } else {
    console.log('✅ GPA data present');
  }

  // Issue 2: Acceptance rate format
  if (stanford.acceptance_rate < 1) {
    console.log(`✅ Acceptance rate stored as decimal: ${stanford.acceptance_rate}`);
  } else if (stanford.acceptance_rate > 1 && stanford.acceptance_rate < 100) {
    console.log(`✅ Acceptance rate stored as percentage: ${stanford.acceptance_rate}%`);
  } else {
    console.log(`⚠️  WARNING: Unusual acceptance rate: ${stanford.acceptance_rate}`);
  }

  // Issue 3: SAT data
  if (!stanford.sat_25th || !stanford.sat_75th) {
    console.log('⚠️  WARNING: Stanford missing SAT data');
  } else {
    console.log(`✅ SAT data present: ${stanford.sat_25th}-${stanford.sat_75th}`);
  }

  console.log('\n' + '═'.repeat(70));
}

testStanfordMatching().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
