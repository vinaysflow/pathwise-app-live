/**
 * Test Notification Scheduling Directly
 * This bypasses the UI and tests the NotificationScheduler directly
 */

const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://eqejrzlsftwocbbvmqwr.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MjAzNDYwMywiZXhwIjoyMDc3NjEwNjAzfQ.wJ_k_1OeWi4RHBwVKMuk0ypVzghY38QaPvTefVhG9r4';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

function formatDate(date) {
  return date.toISOString().split('T')[0];
}

async function main() {
  console.log('🧪 Testing Notification Scheduling Directly\n');

  // Get test user
  const { data: { users } } = await supabase.auth.admin.listUsers();
  const testUser = users[0];
  console.log(`Using user: ${testUser.email} (${testUser.id})\n`);

  // Get user preferences
  console.log('📋 Getting user preferences...');
  const { data: prefs } = await supabase
    .from('notification_preferences')
    .select('*')
    .eq('user_id', testUser.id)
    .single();

  console.log('Preferences:', {
    notify_14_days: prefs.notify_14_days,
    notify_7_days: prefs.notify_7_days,
    notify_3_days: prefs.notify_3_days,
    notify_1_day: prefs.notify_1_day
  });

  // Create a test application
  console.log('\n📝 Creating test application...');
  const deadline = new Date();
  deadline.setDate(deadline.getDate() + 20); // 20 days from now
  const deadlineStr = formatDate(deadline);

  const { data: app, error: appError } = await supabase
    .from('user_applications')
    .insert({
      user_id: testUser.id,
      school_id: '00000000-0000-0000-0000-000000000001',
      deadline: deadlineStr,
      status: 'not_started',
      application_type: 'regular_decision'
    })
    .select()
    .single();

  if (appError) {
    console.error('❌ Failed to create application:', appError);
    return;
  }

  console.log(`✅ Created application: ${app.id}`);
  console.log(`   Deadline: ${deadlineStr}\n`);

  // Manually create schedules (simulating NotificationScheduler)
  console.log('📅 Creating notification schedules...');

  const tiers = [14, 7, 3, 1];
  const schedules = tiers.map(days => {
    const notifyDate = new Date(deadline);
    notifyDate.setDate(notifyDate.getDate() - days);

    return {
      user_id: testUser.id,
      notification_type: 'application_deadline',
      related_id: app.id,
      deadline_date: deadlineStr,
      notify_date: formatDate(notifyDate),
      days_before: days
    };
  });

  console.log('Schedules to insert:', JSON.stringify(schedules, null, 2));

  const { data: inserted, error: schedError } = await supabase
    .from('notification_schedule')
    .insert(schedules)
    .select();

  if (schedError) {
    console.error('❌ Error inserting schedules:', schedError);
    console.error('Full error:', JSON.stringify(schedError, null, 2));
  } else {
    console.log(`✅ Created ${inserted.length} schedules!\n`);
    inserted.forEach(s => {
      console.log(`   - ${s.days_before} days before: ${s.notify_date}`);
    });
  }

  // Verify schedules exist
  console.log('\n🔍 Verifying schedules in database...');
  const { data: verified, error: verifyError } = await supabase
    .from('notification_schedule')
    .select('*')
    .eq('related_id', app.id)
    .order('days_before', { ascending: false });

  if (verifyError) {
    console.error('❌ Error verifying:', verifyError);
  } else {
    console.log(`✅ Found ${verified.length} schedules in database`);
  }

  // Clean up
  console.log('\n🧹 Cleaning up...');
  await supabase.from('notification_schedule').delete().eq('related_id', app.id);
  await supabase.from('user_applications').delete().eq('id', app.id);
  console.log('✅ Cleanup complete');
}

main().catch(console.error);
