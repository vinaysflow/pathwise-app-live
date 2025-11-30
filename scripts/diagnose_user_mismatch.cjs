/**
 * Diagnose User/Applications Mismatch
 *
 * User says they have 0 applications, but database shows Stanford exists.
 * Let's find out what's happening.
 */
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function diagnose() {
  console.log('🔍 Diagnosing User/Applications Mismatch...\n');

  // Get all applications
  const { data: allApps, error: appsError } = await supabase
    .from('user_applications')
    .select('*')
    .order('created_at', { ascending: false });

  if (appsError) {
    console.log('❌ Error fetching applications:', appsError.message);
    return;
  }

  console.log(`📋 Total Applications in Database: ${allApps.length}\n`);

  if (allApps.length === 0) {
    console.log('✅ Database is clean - 0 applications');
    console.log('   If Stanford still not showing, the issue is elsewhere.\n');
    return;
  }

  // Group by user
  const appsByUser = allApps.reduce((acc, app) => {
    if (!acc[app.user_id]) {
      acc[app.user_id] = [];
    }
    acc[app.user_id].push(app);
    return acc;
  }, {});

  console.log('Applications by User:');
  console.log('════════════════════════════════════════════════════════════════════════════════\n');

  for (const [userId, userApps] of Object.entries(appsByUser)) {
    console.log(`User: ${userId}`);
    console.log(`  Applications: ${userApps.length}`);

    // Get school names
    const schoolIds = userApps.map(app => app.school_id);
    const { data: schools } = await supabase
      .from('schools')
      .select('id, name, state_code')
      .in('id', schoolIds);

    const schoolMap = new Map(schools?.map(s => [s.id, s]) || []);

    userApps.forEach(app => {
      const school = schoolMap.get(app.school_id);
      const name = school?.name || app.school_name || 'Unknown';
      const state = school?.state_code || '?';
      const created = new Date(app.created_at).toLocaleString();
      console.log(`    • ${name} (${state}) - ${app.status} - Created: ${created}`);
    });
    console.log('');
  }

  console.log('\n🎯 NEXT STEPS FOR YOU:\n');
  console.log('1. Open your browser to http://localhost:3002');
  console.log('2. Open DevTools Console (F12 → Console tab)');
  console.log('3. Type this command:');
  console.log('\n   localStorage.getItem("userId")\n');
  console.log('4. Copy the user ID value (will be a UUID like "e57fc8e7-...")');
  console.log('5. Tell me that user ID\n');
  console.log('This will tell us which user_id your browser is using,');
  console.log('and we can check if it matches the database records.\n');

  // Also check if there are profiles
  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('id, gpa, sat_total, state, created_at')
    .order('created_at', { ascending: false })
    .limit(10);

  if (profilesError) {
    console.log('ℹ️  No profiles table found (expected - might be using localStorage)\n');
  } else {
    console.log('\n📊 User Profiles in Database:\n');
    profiles.forEach(p => {
      console.log(`Profile: ${p.id}`);
      console.log(`  GPA: ${p.gpa || 'N/A'}, SAT: ${p.sat_total || 'N/A'}, State: ${p.state || 'N/A'}`);
      console.log(`  Created: ${new Date(p.created_at).toLocaleString()}\n`);
    });
  }
}

diagnose()
  .then(() => {
    console.log('✅ Diagnosis complete');
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  });
