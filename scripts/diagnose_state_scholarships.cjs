#!/usr/bin/env node
/**
 * Diagnose State Scholarship Filtering Bug
 * Check eligibility_criteria structure for state scholarships
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function main() {
  console.log('🔍 DIAGNOSING STATE SCHOLARSHIP FILTERING BUG');
  console.log('='.repeat(80));

  // Get state scholarships
  const { data: stateScholarships } = await supabase
    .from('scholarships')
    .select('*')
    .eq('scholarship_type', 'state')
    .order('name')
    .limit(20);

  console.log(`\n📋 Found ${stateScholarships.length} state scholarships\n`);

  // Analyze eligibility_criteria
  stateScholarships.forEach((scholarship, i) => {
    console.log(`${i + 1}. ${scholarship.name}`);
    console.log(`   Type: ${scholarship.scholarship_type}`);
    console.log(`   Eligibility Criteria:`, JSON.stringify(scholarship.eligibility_criteria, null, 2));

    // Check if it has state restriction
    const criteria = scholarship.eligibility_criteria || {};
    const hasStates = criteria.states && criteria.states.length > 0;

    if (!hasStates) {
      console.log(`   ❌ MISSING STATE RESTRICTION! This will show to ALL students!`);
    } else {
      console.log(`   ✅ Has state restriction: ${criteria.states.join(', ')}`);
    }
    console.log('');
  });

  // Summary
  const withoutStates = stateScholarships.filter(s => {
    const criteria = s.eligibility_criteria || {};
    return !criteria.states || criteria.states.length === 0;
  });

  console.log('='.repeat(80));
  console.log('📊 SUMMARY:');
  console.log(`  Total state scholarships checked: ${stateScholarships.length}`);
  console.log(`  WITHOUT state restriction: ${withoutStates.length} ❌`);
  console.log(`  WITH state restriction: ${stateScholarships.length - withoutStates.length} ✅`);

  if (withoutStates.length > 0) {
    console.log('\n🚨 BUG CONFIRMED:');
    console.log(`${withoutStates.length} state scholarships are missing state restrictions!`);
    console.log('These will show up for ALL students regardless of home state.');
    console.log('\nAffected scholarships:');
    withoutStates.forEach(s => console.log(`  - ${s.name}`));
  }
}

main().catch(console.error);
