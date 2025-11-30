/**
 * Check Database for Applications and Stanford
 *
 * Queries applications table to see if Stanford is already added
 */
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function checkDatabase() {
  console.log('🔍 Checking Database for Applications...\n');

  // Get Stanford's ID first
  const { data: stanford, error: stanfordError } = await supabase
    .from('schools')
    .select('id, name, state_code, acceptance_rate')
    .ilike('name', '%Stanford%')
    .single();

  if (stanfordError) {
    console.log('❌ Error finding Stanford:', stanfordError.message);
    return;
  }

  console.log('Stanford University:');
  console.log('  ID:', stanford.id);
  console.log('  Name:', stanford.name);
  console.log('  Acceptance Rate:', (stanford.acceptance_rate * 100).toFixed(2) + '%');
  console.log('');

  // Check all applications (table is user_applications)
  const { data: applications, error: appsError } = await supabase
    .from('user_applications')
    .select('*')
    .order('created_at', { ascending: false });

  if (appsError) {
    console.log('❌ Error fetching applications:', appsError.message);
    return;
  }

  console.log(`📋 Total Applications in Database: ${applications.length}\n`);

  if (applications.length === 0) {
    console.log('✅ No applications found - Stanford should show in results');
    return;
  }

  // Check if Stanford is in applications
  const stanfordApp = applications.find(app => app.school_id === stanford.id);

  if (stanfordApp) {
    console.log('🎯 FOUND STANFORD IN APPLICATIONS:');
    console.log('  Application ID:', stanfordApp.id);
    console.log('  User ID:', stanfordApp.user_id);
    console.log('  Status:', stanfordApp.status);
    console.log('  Created:', new Date(stanfordApp.created_at).toLocaleString());
    console.log('');
    console.log('❌ This is why Stanford is not showing in results!');
    console.log('   Schools already in applications are filtered out.');
    console.log('');
  } else {
    console.log('✅ Stanford NOT in applications - should show in results');
    console.log('');
  }

  // Show all applications grouped by user
  const appsByUser = applications.reduce((acc, app) => {
    if (!acc[app.user_id]) {
      acc[app.user_id] = [];
    }
    acc[app.user_id].push(app);
    return acc;
  }, {});

  console.log('Applications by User:');
  console.log('════════════════════════════════════════════════════════════════════════════════');

  for (const [userId, userApps] of Object.entries(appsByUser)) {
    console.log(`\nUser ID: ${userId} (${userApps.length} applications)`);

    // Get school names for these applications
    const schoolIds = userApps.map(app => app.school_id);
    const { data: schools } = await supabase
      .from('schools')
      .select('id, name, state_code')
      .in('id', schoolIds.slice(0, 10));

    const schoolMap = new Map(schools?.map(s => [s.id, s]) || []);

    userApps.slice(0, 10).forEach(app => {
      const school = schoolMap.get(app.school_id);
      const schoolName = school?.name || app.school_name || 'Unknown School';
      const state = school?.state_code || '?';
      console.log(`  • ${schoolName} (${state}) - ${app.status}`);
    });

    if (userApps.length > 10) {
      console.log(`  ... and ${userApps.length - 10} more`);
    }
  }

  // Check user profiles
  console.log('\n\n🧑 Checking User Profiles...\n');

  const { data: profiles, error: profilesError } = await supabase
    .from('user_profiles')
    .select('id, gpa, sat_total, act_composite, state, created_at')
    .order('created_at', { ascending: false })
    .limit(5);

  if (profilesError) {
    console.log('❌ Error fetching profiles:', profilesError.message);
    return;
  }

  console.log(`Total Recent Profiles: ${profiles.length}\n`);
  profiles.forEach(profile => {
    console.log(`User: ${profile.id}`);
    console.log(`  GPA: ${profile.gpa || 'N/A'}`);
    console.log(`  SAT: ${profile.sat_total || 'N/A'}`);
    console.log(`  ACT: ${profile.act_composite || 'N/A'}`);
    console.log(`  State: ${profile.state || 'N/A'}`);
    console.log(`  Created: ${new Date(profile.created_at).toLocaleString()}`);
    console.log('');
  });
}

checkDatabase()
  .then(() => {
    console.log('\n✅ Database check complete');
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  });
