/**
 * Check Stanford and Berkeley data in database
 */

const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://ddrvxtyhgrvwdkfrqzwk.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRkcnZ4dHloZ3J2d2RrZnJxendrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzA2NzkyMDAsImV4cCI6MjA0NjI1NTIwMH0.wrT5DV7pC0JoKvLR7lXAqKBgFyxJk62F1bJg1X-g-Rw';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkSchools() {
  console.log('🔍 Checking Stanford and Berkeley data...\n');

  // Search for Stanford
  const { data: stanfordResults, error: stanfordError } = await supabase
    .from('schools')
    .select('id, name, state, state_code, acceptance_rate, strengths')
    .ilike('name', '%Stanford%');

  console.log('=== STANFORD ===');
  if (stanfordError) {
    console.error('❌ Error:', stanfordError);
  } else if (!stanfordResults || stanfordResults.length === 0) {
    console.log('❌ NOT FOUND IN DATABASE');
  } else {
    stanfordResults.forEach(s => {
      console.log(`✅ Found: ${s.name}`);
      console.log(`   ID: ${s.id}`);
      console.log(`   State: ${s.state || s.state_code}`);
      console.log(`   Acceptance Rate: ${s.acceptance_rate} (${(s.acceptance_rate * 100).toFixed(2)}%)`);
      console.log(`   Passes elite bypass (<0.15)? ${s.acceptance_rate < 0.15 ? 'YES' : 'NO'}`);
      console.log(`   Strengths: ${s.strengths ? JSON.stringify(s.strengths).substring(0, 200) : 'NULL'}`);
      console.log('');
    });
  }

  // Search for Berkeley
  console.log('=== UC BERKELEY ===');
  const { data: berkeleyResults, error: berkeleyError } = await supabase
    .from('schools')
    .select('id, name, state, state_code, acceptance_rate, strengths')
    .or('name.ilike.%Berkeley%,name.ilike.%University of California-Berkeley%');

  if (berkeleyError) {
    console.error('❌ Error:', berkeleyError);
  } else if (!berkeleyResults || berkeleyResults.length === 0) {
    console.log('❌ NOT FOUND IN DATABASE');
  } else {
    berkeleyResults.forEach(s => {
      console.log(`✅ Found: ${s.name}`);
      console.log(`   ID: ${s.id}`);
      console.log(`   State: ${s.state || s.state_code}`);
      console.log(`   Acceptance Rate: ${s.acceptance_rate} (${(s.acceptance_rate * 100).toFixed(2)}%)`);
      console.log(`   Passes elite bypass (<0.15)? ${s.acceptance_rate < 0.15 ? 'YES' : 'NO'}`);
      console.log(`   Strengths: ${s.strengths ? JSON.stringify(s.strengths).substring(0, 200) : 'NULL'}`);
      console.log('');
    });
  }

  // Also check MIT for comparison
  console.log('=== MIT (for comparison) ===');
  const { data: mitResults, error: mitError } = await supabase
    .from('schools')
    .select('id, name, state, state_code, acceptance_rate, strengths')
    .ilike('name', '%Massachusetts Institute of Technology%');

  if (mitError) {
    console.error('❌ Error:', mitError);
  } else if (!mitResults || mitResults.length === 0) {
    console.log('❌ NOT FOUND IN DATABASE');
  } else {
    mitResults.forEach(s => {
      console.log(`✅ Found: ${s.name}`);
      console.log(`   ID: ${s.id}`);
      console.log(`   State: ${s.state || s.state_code}`);
      console.log(`   Acceptance Rate: ${s.acceptance_rate} (${(s.acceptance_rate * 100).toFixed(2)}%)`);
      console.log(`   Passes elite bypass (<0.15)? ${s.acceptance_rate < 0.15 ? 'YES' : 'NO'}`);
      console.log(`   Strengths: ${s.strengths ? JSON.stringify(s.strengths).substring(0, 200) : 'NULL'}`);
      console.log('');
    });
  }

  // Count total CA schools
  console.log('=== CALIFORNIA SCHOOLS COUNT ===');
  const { count: caCount, error: caCountError } = await supabase
    .from('schools')
    .select('*', { count: 'exact', head: true })
    .or('state.eq.CA,state.eq.California,state_code.eq.CA');

  if (caCountError) {
    console.error('❌ Error:', caCountError);
  } else {
    console.log(`Total CA schools in database: ${caCount}`);
  }

  // Check how many CA schools pass elite bypass
  const { data: caElite, error: caEliteError } = await supabase
    .from('schools')
    .select('name, acceptance_rate')
    .or('state.eq.CA,state.eq.California,state_code.eq.CA')
    .lt('acceptance_rate', 0.15)
    .order('acceptance_rate', { ascending: true });

  if (caEliteError) {
    console.error('❌ Error:', caEliteError);
  } else {
    console.log(`\nCA schools with acceptance_rate < 15%: ${caElite.length}`);
    caElite.forEach(s => {
      console.log(`   - ${s.name} (${(s.acceptance_rate * 100).toFixed(2)}%)`);
    });
  }
}

checkSchools().then(() => {
  process.exit(0);
}).catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
