// Check what schools exist in database for testing
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase credentials in .env file');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkSchools() {
  console.log('📊 Checking schools in database...\n');

  // Get total count
  const { count } = await supabase
    .from('schools')
    .select('*', { count: 'exact', head: true });

  console.log(`Total schools: ${count}\n`);

  // Get sample schools with data
  const { data: schools, error } = await supabase
    .from('schools')
    .select('name, acceptance_rate, gpa_25, gpa_75, sat_25th, sat_75th, act_25th, act_75th')
    .not('acceptance_rate', 'is', null)
    .limit(20);

  if (error) {
    console.error('Error:', error);
    return;
  }

  console.log('Sample schools with admission data:\n');
  schools.forEach((school, i) => {
    console.log(`${i + 1}. ${school.name}`);
    console.log(`   Acceptance Rate: ${school.acceptance_rate ? (school.acceptance_rate * 100).toFixed(1) + '%' : 'N/A'}`);
    console.log(`   GPA: ${school.gpa_25 || 'N/A'} - ${school.gpa_75 || 'N/A'}`);
    console.log(`   SAT: ${school.sat_25th || 'N/A'} - ${school.sat_75th || 'N/A'}`);
    console.log(`   ACT: ${school.act_25th || 'N/A'} - ${school.act_75th || 'N/A'}`);
    console.log('');
  });
}

checkSchools().then(() => process.exit(0)).catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
