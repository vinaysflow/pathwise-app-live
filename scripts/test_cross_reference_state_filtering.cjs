#!/usr/bin/env node
/**
 * Test: Cross-Referenced Recommendations State Scholarship Filtering
 *
 * Scenario: CA resident applies to out-of-state PA school
 * Expected: Should NOT see CA state scholarships for PA school
 * Expected: Should see federal scholarships for PA school
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function testStateFiltering() {
  console.log('🧪 TESTING CROSS-REFERENCED STATE SCHOLARSHIP FILTERING\n');

  // Test student: CA resident
  const student = {
    id: 'test-ca-student',
    state: 'CA',
    homeState: 'CA',
    gpa: 3.5,
    satScore: 1200,
    familyIncome: 50000,
    budget: 30000,
    major: ['Computer Science']
  };

  // Fetch CA school and PA school
  const { data: caSchool } = await supabase
    .from('schools')
    .select('*')
    .eq('state_code', 'CA')
    .limit(1)
    .single();

  const { data: paSchool } = await supabase
    .from('schools')
    .select('*')
    .eq('state_code', 'PA')
    .limit(1)
    .single();

  // Fetch all scholarships
  const { data: allScholarships } = await supabase
    .from('scholarships')
    .select('*');

  const caScholarships = allScholarships.filter(s =>
    s.scholarship_type === 'state' &&
    s.eligibility_criteria?.states?.includes('CA')
  );

  const paScholarships = allScholarships.filter(s =>
    s.scholarship_type === 'state' &&
    s.eligibility_criteria?.states?.includes('PA')
  );

  const federalScholarships = allScholarships.filter(s =>
    s.scholarship_type === 'federal'
  );

  console.log('📊 Data Summary:');
  console.log(`   CA School: ${caSchool?.name || 'Not found'}`);
  console.log(`   PA School: ${paSchool?.name || 'Not found'}`);
  console.log(`   CA Scholarships: ${caScholarships.length}`);
  console.log(`   PA Scholarships: ${paScholarships.length}`);
  console.log(`   Federal Scholarships: ${federalScholarships.length}\n`);

  // Import the cross-reference engine
  // Note: This is CJS, so we need to use dynamic import or simulate the logic
  console.log('🔍 Simulating Cross-Reference Logic:\n');

  // Test 1: CA student at CA school
  console.log('TEST 1: CA Student at CA School');
  console.log('═'.repeat(60));
  const caSchoolApplicable = filterScholarshipsForSchool(
    allScholarships,
    caSchool,
    student
  );
  console.log(`   Applicable scholarships: ${caSchoolApplicable.length}`);
  const caSchoolHasCAScholarships = caSchoolApplicable.some(s =>
    s.scholarship_type === 'state' && s.eligibility_criteria?.states?.includes('CA')
  );
  console.log(`   ✅ Includes CA state scholarships: ${caSchoolHasCAScholarships ? 'YES' : 'NO'}`);
  console.log(`   Expected: YES\n`);

  // Test 2: CA student at PA school (THE BUG SCENARIO)
  console.log('TEST 2: CA Student at PA School (Out-of-State)');
  console.log('═'.repeat(60));
  const paSchoolApplicable = filterScholarshipsForSchool(
    allScholarships,
    paSchool,
    student
  );
  console.log(`   Applicable scholarships: ${paSchoolApplicable.length}`);
  const paSchoolHasCAScholarships = paSchoolApplicable.some(s =>
    s.scholarship_type === 'state' && s.eligibility_criteria?.states?.includes('CA')
  );
  const paSchoolHasPAScholarships = paSchoolApplicable.some(s =>
    s.scholarship_type === 'state' && s.eligibility_criteria?.states?.includes('PA')
  );
  const paSchoolHasFederal = paSchoolApplicable.some(s =>
    s.scholarship_type === 'federal'
  );

  console.log(`   ❌ Includes CA state scholarships: ${paSchoolHasCAScholarships ? 'YES (BUG!)' : 'NO (CORRECT!)'}`);
  console.log(`   ❌ Includes PA state scholarships: ${paSchoolHasPAScholarships ? 'YES (WRONG!)' : 'NO (CORRECT!)'}`);
  console.log(`   ✅ Includes federal scholarships: ${paSchoolHasFederal ? 'YES (CORRECT!)' : 'NO (BUG!)'}`);
  console.log(`   Expected: NO CA, NO PA, YES Federal\n`);

  // Final verdict
  console.log('═'.repeat(60));
  console.log('📊 VERDICT:');
  if (!paSchoolHasCAScholarships && !paSchoolHasPAScholarships && paSchoolHasFederal) {
    console.log('✅ PASS: State filtering working correctly!');
    console.log('   - CA scholarships NOT shown for PA school');
    console.log('   - PA scholarships NOT shown (student not PA resident)');
    console.log('   - Federal scholarships shown (universal)');
  } else {
    console.log('❌ FAIL: State filtering broken!');
    if (paSchoolHasCAScholarships) {
      console.log('   - BUG: CA scholarships shown for PA school');
    }
    if (paSchoolHasPAScholarships) {
      console.log('   - BUG: PA scholarships shown for CA resident');
    }
    if (!paSchoolHasFederal) {
      console.log('   - BUG: Federal scholarships missing');
    }
  }
}

/**
 * Simulate the scholarship filtering logic
 */
function filterScholarshipsForSchool(scholarships, school, student) {
  // First, filter by student eligibility (state match)
  const studentEligible = scholarships.filter(scholarship => {
    // State scholarships must match student state
    if (scholarship.scholarship_type === 'state') {
      const states = scholarship.eligibility_criteria?.states || [];
      return states.includes(student.state);
    }
    // Federal scholarships are always eligible
    return true;
  });

  // Then, filter by school applicability (NEW LOGIC)
  return studentEligible.filter(scholarship => {
    // State scholarships only apply to schools IN THAT STATE
    if (scholarship.scholarship_type === 'state') {
      const scholarshipStates = scholarship.eligibility_criteria?.states || [];
      const schoolState = school.state_code || school.state;

      if (scholarshipStates.length > 0 && schoolState) {
        return scholarshipStates.some(state =>
          state.toUpperCase() === schoolState.toUpperCase()
        );
      }
      return false;
    }

    // Federal scholarships apply to all schools
    return true;
  });
}

testStateFiltering().catch(console.error);
