/**
 * Check how many schools are in the database and if Stanford/Berkeley exist
 */

const { createClient } = require('@supabase/supabase-js');

// Use the pooler URL that works with psql
const supabaseUrl = 'https://ddrvxtyhgrvwdkfrqzwk.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRkcnZ4dHloZ3J2d2RrZnJxendrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzA2NzkyMDAsImV4cCI6MjA0NjI1NTIwMH0.wrT5DV7pC0JoKvLR7lXAqKBgFyxJk62F1bJg1X-g-Rw';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkDatabase() {
  console.log('🔍 Checking database...\n');

  // Count total schools
  console.log('=== TOTAL SCHOOLS ===');
  const { count: totalCount, error: countError } = await supabase
    .from('schools')
    .select('*', { count: 'exact', head: true });

  if (countError) {
    console.error('❌ Error counting schools:', countError);
  } else {
    console.log(`Total schools in database: ${totalCount}\n`);
  }

  // Check if Stanford exists
  console.log('=== STANFORD ===');
  const { data: stanford, error: stanfordError } = await supabase
    .from('schools')
    .select('id, name, state, state_code, acceptance_rate, strengths')
    .ilike('name', '%Stanford%');

  if (stanfordError) {
    console.error('❌ Error:', stanfordError);
  } else if (!stanford || stanford.length === 0) {
    console.log('❌ NOT FOUND IN DATABASE');
  } else {
    console.log(`✅ Found ${stanford.length} Stanford school(s):`);
    stanford.forEach(s => {
      console.log(`   - ${s.name}`);
      console.log(`     State: ${s.state || s.state_code}`);
      console.log(`     Acceptance Rate: ${s.acceptance_rate}%`);
      console.log(`     Has Strengths: ${s.strengths ? 'YES' : 'NO'}`);
    });
  }

  console.log('\n=== UC BERKELEY ===');
  const { data: berkeley, error: berkeleyError } = await supabase
    .from('schools')
    .select('id, name, state, state_code, acceptance_rate, strengths')
    .or('name.ilike.%Berkeley%,name.ilike.%University of California-Berkeley%');

  if (berkeleyError) {
    console.error('❌ Error:', berkeleyError);
  } else if (!berkeley || berkeley.length === 0) {
    console.log('❌ NOT FOUND IN DATABASE');
  } else {
    console.log(`✅ Found ${berkeley.length} Berkeley school(s):`);
    berkeley.forEach(s => {
      console.log(`   - ${s.name}`);
      console.log(`     State: ${s.state || s.state_code}`);
      console.log(`     Acceptance Rate: ${s.acceptance_rate}%`);
      console.log(`     Has Strengths: ${s.strengths ? 'YES' : 'NO'}`);
    });
  }

  // Get schools starting with S (to see if we're missing S schools)
  console.log('\n=== SCHOOLS STARTING WITH S (first 10) ===');
  const { data: sSchools, error: sError } = await supabase
    .from('schools')
    .select('name, state, acceptance_rate')
    .ilike('name', 'S%')
    .order('name')
    .limit(10);

  if (sError) {
    console.error('❌ Error:', sError);
  } else {
    console.log(`Found ${sSchools.length} schools starting with S (showing first 10):`);
    sSchools.forEach(s => console.log(`   - ${s.name} (${s.state})`));
  }

  // Get schools starting with U
  console.log('\n=== SCHOOLS STARTING WITH U (first 10) ===');
  const { data: uSchools, error: uError } = await supabase
    .from('schools')
    .select('name, state, acceptance_rate')
    .ilike('name', 'U%')
    .order('name')
    .limit(10);

  if (uError) {
    console.error('❌ Error:', uError);
  } else {
    console.log(`Found ${uSchools.length} schools starting with U (showing first 10):`);
    uSchools.forEach(s => console.log(`   - ${s.name} (${s.state})`));
  }

  // Check California schools count
  console.log('\n=== CALIFORNIA SCHOOLS ===');
  const { count: caCount, error: caError } = await supabase
    .from('schools')
    .select('*', { count: 'exact', head: true })
    .or('state.eq.CA,state.eq.California,state_code.eq.CA');

  if (caError) {
    console.error('❌ Error:', caError);
  } else {
    console.log(`Total CA schools: ${caCount}`);
  }

  // Get elite CA schools (< 15% acceptance)
  console.log('\n=== ELITE CA SCHOOLS (< 15% acceptance) ===');
  const { data: caElite, error: caEliteError } = await supabase
    .from('schools')
    .select('name, acceptance_rate, strengths')
    .or('state.eq.CA,state.eq.California,state_code.eq.CA')
    .lt('acceptance_rate', 15)
    .order('acceptance_rate');

  if (caEliteError) {
    console.error('❌ Error:', caEliteError);
  } else {
    console.log(`Found ${caElite.length} elite CA schools:`);
    caElite.forEach(s => {
      console.log(`   - ${s.name} (${s.acceptance_rate}% acceptance, strengths: ${s.strengths ? 'YES' : 'NO'})`);
    });
  }
}

checkDatabase().then(() => {
  console.log('\n✅ Database check complete');
  process.exit(0);
}).catch(err => {
  console.error('❌ Fatal error:', err);
  process.exit(1);
});
