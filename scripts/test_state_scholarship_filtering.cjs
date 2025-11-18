#!/usr/bin/env node
/**
 * Test State Scholarship Filtering
 * Verify CA student only sees CA scholarships, TX sees TX, etc.
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function testStateFiltering(studentState) {
  // Get all state scholarships
  const { data: allStateScholarships } = await supabase
    .from('scholarships')
    .select('*')
    .eq('scholarship_type', 'state');

  // Filter for student's state (simulate matching logic)
  const eligibleForStudent = allStateScholarships.filter(scholarship => {
    const criteria = scholarship.eligibility_criteria || {};

    // If scholarship has state restriction, check if student's state matches
    if (criteria.states && criteria.states.length > 0) {
      return criteria.states.includes(studentState);
    }

    // If no state restriction, scholarship is eligible (shouldn't happen now)
    return true;
  });

  return {
    total: allStateScholarships.length,
    eligible: eligibleForStudent.length,
    scholarships: eligibleForStudent.map(s => s.name)
  };
}

async function main() {
  console.log('🧪 TESTING STATE SCHOLARSHIP FILTERING');
  console.log('='.repeat(80));

  // Test scenarios
  const testCases = [
    { state: 'CA', expected: ['Cal Grant A', 'Cal Grant B', 'Cal Grant C', 'Golden State Seal Merit Diploma Scholarship', 'Middle Class Scholarship (CA)'] },
    { state: 'TX', expected: ['TEXAS Grant'] },
    { state: 'FL', expected: ['Florida Bright Futures'] },
    { state: 'NY', expected: ['Excelsior Scholarship', 'TAP'] },
    { state: 'MA', expected: [] }, // MA student with Clark Uni - should see 0 CA scholarships
  ];

  for (const testCase of testCases) {
    console.log(`\n📍 Testing ${testCase.state} student:`);

    const result = await testStateFiltering(testCase.state);

    console.log(`  Total state scholarships: ${result.total}`);
    console.log(`  Eligible for ${testCase.state}: ${result.eligible}`);

    if (result.eligible > 0) {
      console.log(`  Scholarships:`);
      result.scholarships.forEach(name => console.log(`    - ${name}`));
    } else {
      console.log(`  ℹ️  No ${testCase.state} state scholarships in database (expected if not a major state)`);
    }

    // Validate: CA should only see CA scholarships
    if (testCase.state === 'CA') {
      const hasNonCA = result.scholarships.some(name =>
        !name.includes('Cal') &&
        !name.includes('California') &&
        !name.includes('Golden State') &&
        !name.includes('Middle Class')
      );

      if (hasNonCA) {
        console.log(`  ❌ FAIL: CA student seeing non-CA scholarships!`);
      } else {
        console.log(`  ✅ PASS: CA student only sees CA scholarships`);
      }
    }
  }

  // Critical test: MA student should NOT see CA scholarships
  console.log('\n\n🎯 CRITICAL TEST: MA student should NOT see CA scholarships');
  console.log('='.repeat(80));

  const maResult = await testStateFiltering('MA');
  const hasCA = maResult.scholarships.some(name =>
    name.includes('Cal Grant') ||
    name.includes('California') ||
    name.includes('Golden State')
  );

  if (hasCA) {
    console.log('❌ FAIL: MA student seeing CA scholarships! Bug still exists!');
    console.log('CA scholarships shown to MA student:');
    maResult.scholarships
      .filter(name => name.includes('Cal') || name.includes('California') || name.includes('Golden'))
      .forEach(name => console.log(`  - ${name}`));
  } else {
    console.log('✅ PASS: MA student does NOT see CA scholarships');
    console.log(`MA student sees ${maResult.eligible} scholarships for their state`);
  }

  console.log('\n✅ STATE SCHOLARSHIP FILTERING TEST COMPLETE\n');
}

main().catch(console.error);
