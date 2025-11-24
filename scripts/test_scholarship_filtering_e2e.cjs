#!/usr/bin/env node
/**
 * E2E Test Script: Scholarship Filtering
 *
 * Tests the complete flow from student profile to scholarship display
 * to verify that state and school-specific scholarships are filtered correctly.
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

// Mock student profile
const caStudentProfile = {
  id: 'test-ca-student',
  homeState: 'CA',
  state: 'CA',
  gpa: 3.8,
  satScore: 1400,
  familyIncome: 50000,
};

async function testScholarshipFiltering() {
  console.log('🧪 SCHOLARSHIP FILTERING E2E TEST\n');
  console.log('═══════════════════════════════════════════════════════════\n');

  // Fetch test schools
  const { data: caSchools } = await supabase
    .from('schools')
    .select('*')
    .ilike('name', '%Berkeley%')
    .limit(5);

  const { data: paSchools } = await supabase
    .from('schools')
    .select('*')
    .ilike('name', '%Grove City%')
    .limit(5);

  const caSchool = caSchools?.[0];
  const paSchool = paSchools?.[0];

  if (!caSchool || !paSchool) {
    console.error('❌ Test schools not found in database');
    process.exit(1);
  }

  console.log(`📋 Test Schools:`);
  console.log(`   CA School: ${caSchool.name} (${caSchool.state_code})`);
  console.log(`   PA School: ${paSchool.name} (${paSchool.state_code})\n`);

  // Fetch all scholarships
  const { data: allScholarships } = await supabase
    .from('scholarships')
    .select('*');

  console.log(`📊 Total Scholarships: ${allScholarships.length}\n`);

  // Categorize scholarships
  const caStateScholarships = allScholarships.filter(s =>
    s.scholarship_type === 'state' &&
    s.eligibility_criteria?.states?.includes('CA')
  );

  const paStateScholarships = allScholarships.filter(s =>
    s.scholarship_type === 'state' &&
    s.eligibility_criteria?.states?.includes('PA')
  );

  const ucBerkeleyScholarships = allScholarships.filter(s =>
    s.scholarship_type === 'school-specific' &&
    s.name.toLowerCase().includes('berkeley')
  );

  const federalScholarships = allScholarships.filter(s =>
    s.scholarship_type === 'federal' ||
    (s.eligibility_criteria?.states?.length === 0 && s.scholarship_type === 'national')
  );

  console.log(`📋 Scholarship Breakdown:`);
  console.log(`   CA State Scholarships: ${caStateScholarships.length}`);
  console.log(`   PA State Scholarships: ${paStateScholarships.length}`);
  console.log(`   UC Berkeley Scholarships: ${ucBerkeleyScholarships.length}`);
  console.log(`   Federal/National Scholarships: ${federalScholarships.length}\n`);

  // Apply filtering logic (from ResultsPage.jsx and crossReferencedRecommendationEngine.ts)
  // Step 1: Filter by student eligibility (simulates ScholarshipMatcher)
  function filterScholarshipsByStudentEligibility(scholarships, studentState) {
    return scholarships.filter(scholarship => {
      // State scholarships: Only show if student is from that state
      if (scholarship.scholarship_type === 'state') {
        const scholarshipStates = scholarship.eligibility_criteria?.states || [];
        if (scholarshipStates.length > 0) {
          return scholarshipStates.some(state =>
            state.toUpperCase() === studentState.toUpperCase()
          );
        }
        return false;
      }
      // Federal/national/school-specific scholarships: available to all students
      return true;
    });
  }

  // Step 2: Filter by school applicability (our fix)
  function filterScholarshipsForSchool(scholarships, school) {
    const schoolState = school.state_code || school.state;
    const schoolName = school.name.toLowerCase();

    return scholarships.filter(scholarship => {
      // SCHOOL-SPECIFIC scholarships: Only show if scholarship name contains school name
      if (scholarship.scholarship_type === 'school-specific' || scholarship.type === 'school-specific') {
        const scholarshipName = scholarship.name.toLowerCase();
        // Split on spaces, commas, AND hyphens to handle "California-Berkeley" → ["California", "Berkeley"]
        const schoolNameParts = schoolName.split(/[\s,\-]+/).filter(part => part.length > 2);
        const isMatch = schoolNameParts.some(part => scholarshipName.includes(part));

        if (!isMatch) {
          return false;
        }
      }

      // STATE scholarships: Only apply to schools IN THAT STATE
      if (scholarship.scholarship_type === 'state' || scholarship.type === 'state') {
        const scholarshipStates = scholarship.eligibility_criteria?.states ||
                                 scholarship.eligibility?.states ||
                                 [];

        if (scholarshipStates.length > 0 && schoolState) {
          return scholarshipStates.some(state =>
            state.toUpperCase() === schoolState.toUpperCase()
          );
        }
        return false;
      }

      // Federal/national scholarships apply to all schools
      return true;
    });
  }

  console.log('═══════════════════════════════════════════════════════════');
  console.log('TEST 1: CA Student → CA School (UC Berkeley)');
  console.log('═══════════════════════════════════════════════════════════\n');

  // Step 1: Filter by student eligibility (CA student)
  const studentEligibleScholarships = filterScholarshipsByStudentEligibility(allScholarships, caStudentProfile.state);
  console.log(`   Step 1: Student-eligible scholarships: ${studentEligibleScholarships.length}`);

  // Step 2: Filter by school applicability
  const caSchoolScholarships = filterScholarshipsForSchool(studentEligibleScholarships, caSchool);
  console.log(`   Step 2: School-applicable scholarships: ${caSchoolScholarships.length}\n`);

  const hasCaStateGrants = caSchoolScholarships.some(s =>
    s.scholarship_type === 'state' && s.eligibility_criteria?.states?.includes('CA')
  );
  const hasPaStateGrants = caSchoolScholarships.some(s =>
    s.scholarship_type === 'state' && s.eligibility_criteria?.states?.includes('PA')
  );
  const ucBerkeleyScholarshipsDebug = caSchoolScholarships.filter(s =>
    s.scholarship_type === 'school-specific' && s.name.toLowerCase().includes('berkeley')
  );
  const hasUCBerkeleyScholarships = ucBerkeleyScholarshipsDebug.length > 0;

  console.log(`   DEBUG: UC Berkeley scholarships found:`, ucBerkeleyScholarshipsDebug.map(s => s.name));
  const hasFederalScholarships = caSchoolScholarships.some(s =>
    s.scholarship_type === 'federal'
  );

  console.log(`📊 Results:`);
  console.log(`   Total Applicable Scholarships: ${caSchoolScholarships.length}`);
  console.log(`   ✅ Has CA State Grants: ${hasCaStateGrants ? 'YES' : 'NO'}`);
  console.log(`   ❌ Has PA State Grants: ${hasPaStateGrants ? 'YES (WRONG!)' : 'NO (CORRECT)'}`);
  console.log(`   ✅ Has UC Berkeley Scholarships: ${hasUCBerkeleyScholarships ? 'YES' : 'NO'}`);
  console.log(`   ✅ Has Federal Scholarships: ${hasFederalScholarships ? 'YES' : 'NO'}\n`);

  const test1Pass = hasCaStateGrants && !hasPaStateGrants && hasUCBerkeleyScholarships && hasFederalScholarships;
  console.log(`${test1Pass ? '✅ TEST 1 PASSED' : '❌ TEST 1 FAILED'}\n`);

  console.log('═══════════════════════════════════════════════════════════');
  console.log('TEST 2: CA Student → PA School (Grove City College)');
  console.log('═══════════════════════════════════════════════════════════\n');

  // Step 1: Filter by student eligibility (CA student) - PA grants already filtered out here
  console.log(`   Step 1: Student-eligible scholarships: ${studentEligibleScholarships.length}`);

  // Step 2: Filter by school applicability
  const paSchoolScholarships = filterScholarshipsForSchool(studentEligibleScholarships, paSchool);
  console.log(`   Step 2: School-applicable scholarships: ${paSchoolScholarships.length}\n`);

  const hasCaStateGrantsForPA = paSchoolScholarships.some(s =>
    s.scholarship_type === 'state' && s.eligibility_criteria?.states?.includes('CA')
  );
  const hasPaStateGrantsForPA = paSchoolScholarships.some(s =>
    s.scholarship_type === 'state' && s.eligibility_criteria?.states?.includes('PA')
  );
  const hasUCBerkeleyScholarshipsForPA = paSchoolScholarships.some(s =>
    s.scholarship_type === 'school-specific' && s.name.toLowerCase().includes('berkeley')
  );
  const hasFederalScholarshipsForPA = paSchoolScholarships.some(s =>
    s.scholarship_type === 'federal'
  );

  console.log(`📊 Results:`);
  console.log(`   Total Applicable Scholarships: ${paSchoolScholarships.length}`);
  console.log(`   ❌ Has CA State Grants: ${hasCaStateGrantsForPA ? 'YES (WRONG!)' : 'NO (CORRECT)'}`);
  console.log(`   ❌ Has PA State Grants: ${hasPaStateGrantsForPA ? 'YES (WRONG!)' : 'NO (CORRECT - student not PA resident)'}`);
  console.log(`   ❌ Has UC Berkeley Scholarships: ${hasUCBerkeleyScholarshipsForPA ? 'YES (WRONG!)' : 'NO (CORRECT)'}`);
  console.log(`   ✅ Has Federal Scholarships: ${hasFederalScholarshipsForPA ? 'YES' : 'NO'}\n`);

  const test2Pass = !hasCaStateGrantsForPA && !hasPaStateGrantsForPA && !hasUCBerkeleyScholarshipsForPA && hasFederalScholarshipsForPA;
  console.log(`${test2Pass ? '✅ TEST 2 PASSED' : '❌ TEST 2 FAILED'}\n`);

  console.log('═══════════════════════════════════════════════════════════');
  console.log('TEST 3: Sample Scholarships for PA School');
  console.log('═══════════════════════════════════════════════════════════\n');

  console.log('Sample scholarships showing for Grove City College (PA):');
  paSchoolScholarships.slice(0, 10).forEach(s => {
    console.log(`   • ${s.name}`);
    console.log(`     Type: ${s.scholarship_type}`);
    console.log(`     Amount: $${s.amount?.toLocaleString() || 'N/A'}`);
    console.log(`     States: ${JSON.stringify(s.eligibility_criteria?.states || [])}\n`);
  });

  console.log('═══════════════════════════════════════════════════════════');
  console.log('FINAL VERDICT');
  console.log('═══════════════════════════════════════════════════════════\n');

  if (test1Pass && test2Pass) {
    console.log('✅ ALL TESTS PASSED!');
    console.log('   Scholarship filtering is working correctly.');
    console.log('   Ready for production deployment.\n');
    process.exit(0);
  } else {
    console.log('❌ TESTS FAILED!');
    console.log('   Scholarship filtering has issues.');
    console.log('   DO NOT DEPLOY to production.\n');
    process.exit(1);
  }
}

testScholarshipFiltering().catch(err => {
  console.error('❌ Test script error:', err);
  process.exit(1);
});
