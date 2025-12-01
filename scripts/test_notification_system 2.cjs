/**
 * Test Notification System Locally
 *
 * This script tests the notification scheduling system without SendGrid.
 * It will:
 * 1. Check if notification tables exist
 * 2. Get/create a test user
 * 3. Create a test application with deadline
 * 4. Verify notification schedules were created
 * 5. Check notification preferences
 */

const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://eqejrzlsftwocbbvmqwr.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MjAzNDYwMywiZXhwIjoyMDc3NjEwNjAzfQ.wJ_k_1OeWi4RHBwVKMuk0ypVzghY38QaPvTefVhG9r4';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function main() {
  console.log('🧪 Testing Notification System\n');
  console.log('=' .repeat(80));

  // Step 1: Check if tables exist
  console.log('\n📋 Step 1: Checking if notification tables exist...');
  const { data: tables, error: tablesError } = await supabase
    .from('notifications')
    .select('id')
    .limit(1);

  if (tablesError) {
    console.error('❌ Notification tables not found!');
    console.error('Error:', tablesError.message);
    console.log('\n⚠️  Please run the migration SQL in Supabase Dashboard first.');
    console.log('   Go to: https://supabase.com/dashboard/project/eqejrzlsftwocbbvmqwr/sql');
    console.log('   Copy and paste the SQL from: supabase/migrations/20251127_notification_system.sql');
    return;
  }
  console.log('✅ Notification tables exist');

  // Step 2: Get a test user
  console.log('\n👤 Step 2: Getting test user...');
  const { data: { users }, error: usersError } = await supabase.auth.admin.listUsers();

  if (usersError || !users || users.length === 0) {
    console.error('❌ No users found. Please sign up in the app first.');
    return;
  }

  const testUser = users[0];
  console.log(`✅ Using test user: ${testUser.email} (${testUser.id})`);

  // Step 3: Check/Create notification preferences
  console.log('\n⚙️  Step 3: Checking notification preferences...');
  let { data: prefs } = await supabase
    .from('notification_preferences')
    .select('*')
    .eq('user_id', testUser.id)
    .single();

  if (!prefs) {
    console.log('   Creating default preferences...');
    const { data: newPrefs, error: prefsError } = await supabase
      .from('notification_preferences')
      .insert({
        user_id: testUser.id,
        email_enabled: false,  // Disable email since no SendGrid
        in_app_enabled: true,
        notify_14_days: true,
        notify_7_days: true,
        notify_3_days: true,
        notify_1_day: true
      })
      .select()
      .single();

    if (prefsError) {
      console.error('❌ Failed to create preferences:', prefsError.message);
      return;
    }
    prefs = newPrefs;
    console.log('✅ Created default notification preferences');
  } else {
    console.log('✅ Notification preferences exist');
  }

  console.log('   Settings:');
  console.log(`   - Email: ${prefs.email_enabled ? 'ON' : 'OFF'} (disabled for local testing)`);
  console.log(`   - In-App: ${prefs.in_app_enabled ? 'ON' : 'OFF'}`);
  console.log(`   - 14 days: ${prefs.notify_14_days ? 'ON' : 'OFF'}`);
  console.log(`   - 7 days: ${prefs.notify_7_days ? 'ON' : 'OFF'}`);
  console.log(`   - 3 days: ${prefs.notify_3_days ? 'ON' : 'OFF'}`);
  console.log(`   - 1 day: ${prefs.notify_1_day ? 'ON' : 'OFF'}`);

  // Step 4: Create a test application with deadline 14 days from now
  console.log('\n📝 Step 4: Creating test application...');
  const deadline = new Date();
  deadline.setDate(deadline.getDate() + 14);
  const deadlineStr = deadline.toISOString().split('T')[0];

  const { data: app, error: appError } = await supabase
    .from('user_applications')
    .insert({
      user_id: testUser.id,
      school_id: '00000000-0000-0000-0000-000000000001', // Dummy school ID
      deadline: deadlineStr,
      status: 'not_started',
      application_type: 'regular_decision'
    })
    .select()
    .single();

  if (appError) {
    console.error('❌ Failed to create application:', appError.message);
    return;
  }

  console.log(`✅ Created test application`);
  console.log(`   School ID: ${app.school_id}`);
  console.log(`   Deadline: ${deadlineStr}`);
  console.log(`   Application ID: ${app.id}`);

  // Step 5: Check if schedules were created
  console.log('\n📅 Step 5: Checking notification schedules...');

  // Wait a moment for triggers/functions to complete
  await new Promise(resolve => setTimeout(resolve, 2000));

  const { data: schedules, error: schedError } = await supabase
    .from('notification_schedule')
    .select('*')
    .eq('related_id', app.id)
    .order('days_before', { ascending: false });

  if (schedError) {
    console.error('❌ Failed to query schedules:', schedError.message);
    return;
  }

  if (!schedules || schedules.length === 0) {
    console.log('⚠️  No schedules found!');
    console.log('   This is expected - schedules are created by ApplicationsService,');
    console.log('   which is triggered when you create an application through the UI.');
    console.log('\n📱 Next Step: Test in the browser:');
    console.log('   1. Go to: http://localhost:3000');
    console.log('   2. Navigate to Applications page');
    console.log('   3. Add a new application with a deadline');
    console.log('   4. Run this script again to verify schedules were created');
  } else {
    console.log(`✅ Found ${schedules.length} notification schedules:`);
    schedules.forEach(s => {
      console.log(`   - ${s.days_before} days before (${s.notify_date}) - ${s.sent ? 'SENT' : 'PENDING'}`);
    });
  }

  // Step 6: Clean up test data
  console.log('\n🧹 Step 6: Cleaning up test data...');
  await supabase.from('notification_schedule').delete().eq('related_id', app.id);
  await supabase.from('user_applications').delete().eq('id', app.id);
  console.log('✅ Test data cleaned up');

  console.log('\n' + '='.repeat(80));
  console.log('✅ Notification System Test Complete!\n');
  console.log('📝 Summary:');
  console.log('   ✅ Database tables exist');
  console.log('   ✅ User preferences configured');
  console.log('   ✅ Can create applications');
  console.log('   ⚠️  Schedules need to be tested via UI (ApplicationsService integration)');
  console.log('\n📱 Next Steps:');
  console.log('   1. Open http://localhost:3000 in your browser');
  console.log('   2. Go to Applications page');
  console.log('   3. Add an application with a deadline 14+ days away');
  console.log('   4. Check notification_schedule table in Supabase Dashboard');
  console.log('   5. You should see 4 schedule entries (14d, 7d, 3d, 1d)');
}

main().catch(console.error);
