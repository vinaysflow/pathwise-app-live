#!/usr/bin/env node
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function checkUCScholarships() {
  console.log('🔍 CHECKING UC BERKELEY/DAVIS SCHOLARSHIPS\n');

  const { data: ucScholarships } = await supabase
    .from('scholarships')
    .select('*')
    .or('name.ilike.%berkeley%,name.ilike.%UC Davis%,name.ilike.%UC %');

  const count = ucScholarships ? ucScholarships.length : 0;
  console.log(`Found ${count} UC-related scholarships:\n`);

  if (ucScholarships) {
    ucScholarships.forEach(s => {
      console.log(`${s.name}:`);
      console.log(`   Type: ${s.scholarship_type}`);
      console.log(`   Organization: ${s.organization || 'N/A'}`);
      const states = s.eligibility_criteria && s.eligibility_criteria.states ? s.eligibility_criteria.states : [];
      console.log(`   Eligibility states: ${JSON.stringify(states)}`);
      console.log(`   School restrictions: ${JSON.stringify(s.school_restrictions || [])}\n`);
    });
  }
}

checkUCScholarships().catch(console.error);
