#!/usr/bin/env node
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function checkScholarships() {
  console.log('🔍 CHECKING SCHOLARSHIP DATA STRUCTURE\n');

  // Get sample state scholarships
  const { data: stateScholarships } = await supabase
    .from('scholarships')
    .select('*')
    .eq('scholarship_type', 'state')
    .limit(5);

  console.log('📋 Sample State Scholarships:');
  stateScholarships?.forEach(s => {
    console.log(`\n${s.name}:`);
    console.log(`   Type: ${s.scholarship_type}`);
    console.log(`   Eligibility:`, s.eligibility_criteria);
    console.log(`   Has state restriction: ${s.eligibility_criteria?.states ? 'YES' : 'NO'}`);
    if (s.eligibility_criteria?.states) {
      console.log(`   States: ${s.eligibility_criteria.states.join(', ')}`);
    }
  });

  // Check if school_restrictions exist
  const { data: withSchoolRestrictions } = await supabase
    .from('scholarships')
    .select('name, school_restrictions')
    .not('school_restrictions', 'is', null)
    .limit(3);

  console.log('\n\n📋 Scholarships with school_restrictions:');
  console.log(withSchoolRestrictions);
}

checkScholarships().catch(console.error);
