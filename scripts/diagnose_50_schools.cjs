const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://eqejrzlsftwocbbvmqwr.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MjAzNDYwMywiZXhwIjoyMDc3NjEwNjAzfQ.wJ_k_1OeWi4RHBwVKMuk0ypVzghY38QaPvTefVhG9r4'
);

async function diagnose() {
  console.log('=== TESTING SCHOOL FETCHING WITH DIFFERENT APPROACHES ===\n');

  // Test 1: Using .from().select() with no limit
  console.log('Test 1: Supabase client with no limit');
  const { data: test1, error: err1 } = await supabase
    .from('schools')
    .select('id, name')
    .order('name');
  console.log(`Result: ${test1?.length || 0} schools`);
  if (err1) console.error('Error:', err1);

  // Test 2: Using REST API directly
  console.log('\nTest 2: REST API with no limit');
  const url = `https://eqejrzlsftwocbbvmqwr.supabase.co/rest/v1/schools?select=id,name&order=name.asc`;
  const response = await fetch(url, {
    headers: {
      'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMzQ2MDMsImV4cCI6MjA3NzYxMDYwM30.h4unSTcRtzafVK-YuU8zVqFChM3P1OlDS49nZOfDtUI',
      'Authorization': `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMzQ2MDMsImV4cCI6MjA3NzYxMDYwM30.h4unSTcRtzafVK-YuU8zVqFChM3P1OlDS49nZOfDtUI`,
      'Content-Type': 'application/json'
    }
  });
  const test2 = await response.json();
  console.log(`Result: ${test2.length} schools`);
  console.log(`Headers:`, Object.fromEntries(response.headers.entries()));

  // Test 3: Count total schools
  console.log('\nTest 3: Count schools');
  const { count, error: err3 } = await supabase
    .from('schools')
    .select('*', { count: 'exact', head: true });
  console.log(`Total schools in DB: ${count}`);
  if (err3) console.error('Error:', err3);

  // Test 4: Test pagination
  console.log('\nTest 4: Testing pagination with range');
  const { data: batch1 } = await supabase
    .from('schools')
    .select('id, name')
    .range(0, 999);
  console.log(`Batch 1 (0-999): ${batch1?.length || 0} schools`);

  const { data: batch2 } = await supabase
    .from('schools')
    .select('id, name')
    .range(1000, 1999);
  console.log(`Batch 2 (1000-1999): ${batch2?.length || 0} schools`);

  const { data: batch3 } = await supabase
    .from('schools')
    .select('id, name')
    .range(2000, 2999);
  console.log(`Batch 3 (2000-2999): ${batch3?.length || 0} schools`);
}

diagnose().catch(console.error);
