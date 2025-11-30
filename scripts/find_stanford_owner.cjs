/**
 * Find Which User Has Stanford in Applications
 */
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function findOwner() {
  console.log('\n🔍 Finding who has Stanford in applications...\n');

  // Get Stanford's ID
  const { data: stanford } = await supabase
    .from('schools')
    .select('id, name')
    .ilike('name', '%Stanford%')
    .single();

  if (!stanford) {
    console.log('❌ Stanford not found in database');
    return;
  }

  console.log('Stanford ID:', stanford.id);
  console.log('');

  // Find applications with Stanford
  const { data: apps } = await supabase
    .from('user_applications')
    .select('*')
    .eq('school_id', stanford.id);

  if (!apps || apps.length === 0) {
    console.log('✅ NO ONE has Stanford in applications!');
    console.log('   → Stanford should show in results for everyone');
    console.log('   → There might be a BUG in the filtering logic\n');
    return;
  }

  console.log(`Found ${apps.length} application(s) with Stanford:\n`);

  apps.forEach(app => {
    console.log('─'.repeat(80));
    console.log('User ID:', app.user_id);
    console.log('Application ID:', app.id);
    console.log('Status:', app.status);
    console.log('School Name:', app.school_name || 'N/A');
    console.log('Created:', new Date(app.created_at).toLocaleString());
    console.log('');
  });

  console.log('─'.repeat(80));
  console.log('\n💡 YOUR BROWSER\'S USER ID:\n');
  console.log('To check if YOU are one of these users:');
  console.log('1. Open your browser console');
  console.log('2. Run: localStorage.getItem("userId")');
  console.log('3. Compare to the user_id(s) above\n');

  console.log('If your userId matches → Stanford is in YOUR applications');
  console.log('If your userId is different → This is OLD test data from someone else\n');
}

findOwner()
  .then(() => {
    console.log('✅ Done\n');
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Error:', error);
    process.exit(1);
  });
