require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY
);

async function testUpdate() {
  // Get a school without state name
  const { data: testSchool, error: fetchError } = await supabase
    .from('schools')
    .select('id, name, state, state_code')
    .is('state', null)
    .limit(1)
    .single();

  if (fetchError) {
    console.log('Fetch error:', fetchError);
    return;
  }

  if (!testSchool) {
    console.log('No schools need updating');
    return;
  }

  console.log('Test school BEFORE update:');
  console.log(JSON.stringify(testSchool, null, 2));
  console.log();

  // Try update
  const stateName = testSchool.state_code === 'KY' ? 'Kentucky' : 'Test State';

  const { data: updated, error: updateError } = await supabase
    .from('schools')
    .update({ state: stateName })
    .eq('id', testSchool.id)
    .select();

  if (updateError) {
    console.log('Update ERROR:', updateError);
  } else {
    console.log('Update SUCCESSFUL:');
    console.log(JSON.stringify(updated, null, 2));
  }

  // Verify
  const { data: verified } = await supabase
    .from('schools')
    .select('id, name, state, state_code')
    .eq('id', testSchool.id)
    .single();

  console.log();
  console.log('Verified after update:');
  console.log(JSON.stringify(verified, null, 2));
}

testUpdate()
  .then(() => process.exit(0))
  .catch(error => {
    console.error('Error:', error.message);
    process.exit(1);
  });
