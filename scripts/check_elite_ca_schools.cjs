/**
 * Check why Stanford and Berkeley aren't showing up
 */

const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://ddrvxtyhgrvwdkfrqzwk.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRkcnZ4dHloZ3J2d2RrZnJxendrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzA2NzkyMDAsImV4cCI6MjA0NjI1NTIwMH0.wrT5DV7pC0JoKvLR7lXAqKBgFyxJk62F1bJg1X-g-Rw';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkEliteSchools() {
  console.log('🔍 Checking Stanford and Berkeley in database...\n');

  // Search for Stanford
  const { data: stanford, error: stanfordError } = await supabase
    .from('schools')
    .select('id, name, state_code, acceptance_rate, strengths')
    .ilike('name', '%Stanford%')
    .limit(5);

  console.log('=== STANFORD ===');
  if (stanfordError) {
    console.error('❌ Error:', stanfordError);
  } else if (!stanford || stanford.length === 0) {
    console.log('❌ NOT FOUND IN DATABASE');
  } else {
    stanford.forEach(s => {
      console.log(`✅ Found: ${s.name}`);
      console.log(`   State: ${s.state_code}`);
      console.log(`   Acceptance Rate: ${s.acceptance_rate}`);
      console.log(`   Strengths: ${s.strengths ? JSON.stringify(s.strengths) : 'NULL'}`);
    });
  }

  console.log('\n=== UC BERKELEY ===');
  // Search for Berkeley
  const { data: berkeley, error: berkeleyError } = await supabase
    .from('schools')
    .select('id, name, state_code, acceptance_rate, strengths')
    .or('name.ilike.%Berkeley%,name.ilike.%University of California-Berkeley%')
    .limit(5);

  if (berkeleyError) {
    console.error('❌ Error:', berkeleyError);
  } else if (!berkeley || berkeley.length === 0) {
    console.log('❌ NOT FOUND IN DATABASE');
  } else {
    berkeley.forEach(s => {
      console.log(`✅ Found: ${s.name}`);
      console.log(`   State: ${s.state_code}`);
      console.log(`   Acceptance Rate: ${s.acceptance_rate}`);
      console.log(`   Strengths: ${s.strengths ? JSON.stringify(s.strengths) : 'NULL'}`);
    });
  }

  console.log('\n=== MIT (for comparison) ===');
  // Check MIT too
  const { data: mit, error: mitError } = await supabase
    .from('schools')
    .select('id, name, state_code, acceptance_rate, strengths')
    .ilike('name', '%Massachusetts Institute of Technology%')
    .limit(1);

  if (mitError) {
    console.error('❌ Error:', mitError);
  } else if (!mit || mit.length === 0) {
    console.log('❌ NOT FOUND IN DATABASE');
  } else {
    mit.forEach(s => {
      console.log(`✅ Found: ${s.name}`);
      console.log(`   State: ${s.state_code}`);
      console.log(`   Acceptance Rate: ${s.acceptance_rate}`);
      console.log(`   Strengths: ${s.strengths ? JSON.stringify(s.strengths) : 'NULL'}`);
    });
  }

  console.log('\n=== ALL CA ELITE SCHOOLS (< 15% acceptance) ===');
  const { data: caElite, error: caError } = await supabase
    .from('schools')
    .select('name, acceptance_rate, strengths')
    .eq('state_code', 'CA')
    .lt('acceptance_rate', 0.15)
    .order('acceptance_rate', { ascending: true })
    .limit(20);

  if (caError) {
    console.error('❌ Error:', caError);
  } else if (!caElite || caElite.length === 0) {
    console.log('❌ NO ELITE CA SCHOOLS FOUND');
  } else {
    console.log(`Found ${caElite.length} elite CA schools:\n`);
    caElite.forEach(s => {
      console.log(`   ${s.name} - ${(s.acceptance_rate * 100).toFixed(1)}% - Strengths: ${s.strengths ? 'YES' : 'NO'}`);
    });
  }
}

checkEliteSchools().then(() => {
  process.exit(0);
}).catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
