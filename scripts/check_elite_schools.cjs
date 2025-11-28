/**
 * Check if elite CA schools are in database and have correct data
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function checkEliteSchools() {
  console.log('🔍 Checking for elite CA schools...\n');

  const eliteSchools = [
    'UCLA',
    'Berkeley',
    'Caltech',
    'Stanford',
    'USC',
    'Pomona',
    'Harvey Mudd'
  ];

  for (const schoolName of eliteSchools) {
    const { data, error } = await supabase
      .from('schools')
      .select('name, state_code, acceptance_rate, sat_25th, sat_75th, gpa_25, gpa_75, strengths')
      .ilike('name', `%${schoolName}%`)
      .limit(3);

    if (error) {
      console.error(`❌ Error searching for ${schoolName}:`, error);
      continue;
    }

    if (!data || data.length === 0) {
      console.log(`❌ NOT FOUND: ${schoolName}`);
    } else {
      console.log(`✅ FOUND: ${schoolName}`);
      data.forEach(school => {
        console.log(`   Name: ${school.name}`);
        console.log(`   State: ${school.state_code}`);
        console.log(`   Acceptance Rate: ${school.acceptance_rate ? (school.acceptance_rate * 100).toFixed(1) : 'N/A'}%`);
        console.log(`   SAT: ${school.sat_25th || 'N/A'} - ${school.sat_75th || 'N/A'}`);
        console.log(`   GPA: ${school.gpa_25 || 'N/A'} - ${school.gpa_75 || 'N/A'}`);
        console.log(`   Programs: ${school.strengths ? school.strengths.length : 0}`);
      });
    }
    console.log('');
  }

  // Also check state filtering
  console.log('🌎 Checking total CA schools in database...');
  const { data: caSchools, error: caError } = await supabase
    .from('schools')
    .select('id', { count: 'exact', head: true })
    .eq('state_code', 'CA');

  if (!caError) {
    console.log(`   Total CA schools: ${caSchools}`);
  }
}

checkEliteSchools();
