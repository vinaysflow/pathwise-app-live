/**
 * TEST SCRIPT - Fetch data for ONE school to validate the approach
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://eqejrzlsftwocbbvmqwr.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMzQ2MDMsImV4cCI6MjA3NzYxMDYwM30.h4unSTcRtzafVK-YuU8zVqFChM3P1OlDS49nZOfDtUI'
);

async function test() {
  // Get Stanford (should be in database)
  const { data } = await supabase
    .from('schools')
    .select('unitid, name')
    .ilike('name', '%Stanford%')
    .limit(1);

  if (data && data.length > 0) {
    console.log(`Found: ${data[0].name} (${data[0].unitid})`);
    console.log('\nRun: node scripts/fetchCompleteSchoolData.cjs');
  } else {
    console.log('No schools found - database may be empty');
  }

  process.exit(0);
}

test();
