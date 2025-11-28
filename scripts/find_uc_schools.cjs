/**
 * Find UC schools and other elite CA schools with fuzzy matching
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function findSchools() {
  console.log('🔍 Searching for UC schools and elite CA schools...\n');

  const searchPatterns = [
    { name: 'UCLA', patterns: ['los angeles', 'ucla', 'university of california los angeles'] },
    { name: 'UC Berkeley', patterns: ['berkeley', 'university of california berkeley', 'uc berkeley'] },
    { name: 'Caltech', patterns: ['california institute of technology', 'caltech', 'cal tech'] },
    { name: 'UC San Diego', patterns: ['san diego', 'ucsd', 'university of california san diego'] },
    { name: 'UC Irvine', patterns: ['irvine', 'uci', 'university of california irvine'] },
    { name: 'UC Davis', patterns: ['davis', 'university of california davis'] },
    { name: 'UC Santa Barbara', patterns: ['santa barbara', 'ucsb', 'university of california santa barbara'] },
  ];

  for (const school of searchPatterns) {
    console.log(`\n🔍 Searching for: ${school.name}`);
    console.log(`   Patterns: ${school.patterns.join(', ')}`);

    for (const pattern of school.patterns) {
      const { data, error } = await supabase
        .from('schools')
        .select('name, state_code, acceptance_rate, sat_25th, sat_75th, gpa_25, gpa_75')
        .or(`name.ilike.%${pattern}%,name.ilike.%university%california%`)
        .eq('state_code', 'CA')
        .limit(5);

      if (data && data.length > 0) {
        console.log(`\n   ✅ Found matches for "${pattern}":`);
        data.forEach(s => {
          console.log(`      - ${s.name}`);
          console.log(`        Accept: ${s.acceptance_rate ? (s.acceptance_rate * 100).toFixed(1) : 'N/A'}%`);
          console.log(`        SAT: ${s.sat_25th || 'N/A'} - ${s.sat_75th || 'N/A'}`);
        });
        break; // Found it, move to next school
      }
    }
  }

  // Also search for ALL "University of California" schools
  console.log('\n\n📚 All "University of California" schools in database:');
  const { data: ucSchools } = await supabase
    .from('schools')
    .select('name, state_code, acceptance_rate, sat_25th')
    .ilike('name', '%university%california%')
    .eq('state_code', 'CA')
    .order('acceptance_rate', { ascending: true })
    .limit(20);

  if (ucSchools && ucSchools.length > 0) {
    ucSchools.forEach(s => {
      console.log(`   - ${s.name} (Accept: ${s.acceptance_rate ? (s.acceptance_rate * 100).toFixed(1) : 'N/A'}%)`);
    });
  } else {
    console.log('   ❌ NO UC schools found!');
  }
}

findSchools();
