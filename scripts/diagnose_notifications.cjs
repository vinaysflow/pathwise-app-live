/**
 * Diagnose Notification Scheduling Issues
 *
 * This script checks:
 * 1. Recent applications with deadlines
 * 2. Existing notification schedules
 * 3. User preferences
 * 4. Manually triggers scheduling for recent apps
 */

const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://eqejrzlsftwocbbvmqwr.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MjAzNDYwMywiZXhwIjoyMDc3NjEwNjAzfQ.wJ_k_1OeWi4RHBwVKMuk0ypVzghY38QaPvTefVhG9r4';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

function formatDate(date) {
  return date.toISOString().split('T')[0];
}

async function main() {
  console.log('🔍 Diagnosing Notification System\n');
  console.log('='.repeat(80));

  // Step 1: Get recent applications with deadlines
  console.log('\n📋 Step 1: Checking recent applications...\n');

  const { data: apps, error: appsError } = await supabase
    .from('user_applications')
    .select('id, user_id, school_id, deadline, status, created_at, updated_at')
    .not('deadline', 'is', null)
    .order('updated_at', { ascending: false })
    .limit(5);

  if (appsError) {
    console.error('❌ Error fetching applications:', appsError);
    return;
  }

  if (!apps || apps.length === 0) {
    console.log('⚠️  No applications with deadlines found!');
    console.log('   Please add a deadline to an application first.');
    return;
  }

  console.log(`✅ Found ${apps.length} application(s) with deadlines:\n`);
  apps.forEach((app, i) => {
    console.log(`${i + 1}. Application ID: ${app.id}`);
    console.log(`   User ID: ${app.user_id}`);
    console.log(`   Deadline: ${app.deadline}`);
    console.log(`   Status: ${app.status}`);
    console.log(`   Updated: ${app.updated_at}`);
    console.log();
  });

  // Step 2: Check if schedules exist for these applications
  console.log('📅 Step 2: Checking existing schedules...\n');

  const appIds = apps.map(a => a.id);
  const { data: schedules, error: schedError } = await supabase
    .from('notification_schedule')
    .select('*')
    .in('related_id', appIds)
    .order('created_at', { ascending: false });

  if (schedError) {
    console.error('❌ Error fetching schedules:', schedError);
  } else if (!schedules || schedules.length === 0) {
    console.log('⚠️  No schedules found for these applications!');
    console.log('   This means the scheduling logic is not running.\n');
  } else {
    console.log(`✅ Found ${schedules.length} schedule(s):\n`);
    schedules.forEach((s, i) => {
      console.log(`${i + 1}. Schedule ID: ${s.id}`);
      console.log(`   Application: ${s.related_id}`);
      console.log(`   Days before: ${s.days_before}`);
      console.log(`   Notify date: ${s.notify_date}`);
      console.log(`   Sent: ${s.sent}`);
      console.log();
    });
  }

  // Step 3: Check user preferences
  console.log('⚙️  Step 3: Checking user preferences...\n');

  const userId = apps[0].user_id;
  const { data: prefs, error: prefsError } = await supabase
    .from('notification_preferences')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (prefsError) {
    console.log('⚠️  No preferences found. Creating default preferences...');
    const { data: newPrefs, error: createError } = await supabase
      .from('notification_preferences')
      .insert({
        user_id: userId,
        email_enabled: false,
        in_app_enabled: true,
        notify_14_days: true,
        notify_7_days: true,
        notify_3_days: true,
        notify_1_day: true
      })
      .select()
      .single();

    if (createError) {
      console.error('❌ Failed to create preferences:', createError);
      return;
    }
    console.log('✅ Created default preferences\n');
  } else {
    console.log('✅ User preferences exist:');
    console.log(`   Email: ${prefs.email_enabled ? 'ON' : 'OFF'}`);
    console.log(`   In-App: ${prefs.in_app_enabled ? 'ON' : 'OFF'}`);
    console.log(`   14 days: ${prefs.notify_14_days ? 'ON' : 'OFF'}`);
    console.log(`   7 days: ${prefs.notify_7_days ? 'ON' : 'OFF'}`);
    console.log(`   3 days: ${prefs.notify_3_days ? 'ON' : 'OFF'}`);
    console.log(`   1 day: ${prefs.notify_1_day ? 'ON' : 'OFF'}`);
    console.log();
  }

  // Step 4: Manually schedule notifications for the first app
  console.log('🔧 Step 4: Manually scheduling notifications for most recent app...\n');

  const app = apps[0];
  const deadline = new Date(app.deadline);
  const tiers = [14, 7, 3, 1];

  const newSchedules = tiers.map(days => {
    const notifyDate = new Date(deadline);
    notifyDate.setDate(notifyDate.getDate() - days);

    return {
      user_id: app.user_id,
      notification_type: 'application_deadline',
      related_id: app.id,
      deadline_date: formatDate(deadline),
      notify_date: formatDate(notifyDate),
      days_before: days
    };
  }).filter(schedule => {
    // Only schedule future notifications
    const notifyDate = new Date(schedule.notify_date);
    return notifyDate >= new Date();
  });

  if (newSchedules.length === 0) {
    console.log('⚠️  No future notification dates (deadline may have passed)');
    return;
  }

  console.log(`Creating ${newSchedules.length} schedules:\n`);
  newSchedules.forEach((s, i) => {
    console.log(`${i + 1}. ${s.days_before} days before: ${s.notify_date}`);
  });
  console.log();

  const { data: inserted, error: insertError } = await supabase
    .from('notification_schedule')
    .upsert(newSchedules, {
      onConflict: 'user_id,related_id,days_before,notification_type',
      ignoreDuplicates: false
    })
    .select();

  if (insertError) {
    console.error('❌ Error creating schedules:', insertError);
    console.error('Details:', JSON.stringify(insertError, null, 2));
  } else {
    console.log(`✅ Successfully created/updated ${inserted?.length || newSchedules.length} schedules!\n`);
  }

  // Step 5: Verify schedules were created
  console.log('🔍 Step 5: Verifying schedules in database...\n');

  const { data: verified, error: verifyError } = await supabase
    .from('notification_schedule')
    .select('*')
    .eq('related_id', app.id)
    .order('days_before', { ascending: false });

  if (verifyError) {
    console.error('❌ Error verifying schedules:', verifyError);
  } else {
    console.log(`✅ Found ${verified.length} schedule(s) for application ${app.id}:\n`);
    verified.forEach((s, i) => {
      console.log(`${i + 1}. ${s.days_before} days before (${s.notify_date}) - ${s.sent ? 'SENT' : 'PENDING'}`);
    });
    console.log();
  }

  console.log('='.repeat(80));
  console.log('✅ Diagnosis Complete!\n');
  console.log('📝 Summary:');
  console.log(`   - Applications with deadlines: ${apps.length}`);
  console.log(`   - Notification schedules: ${verified?.length || 0}`);
  console.log(`   - User preferences configured: ${prefs ? 'YES' : 'NO'}`);
  console.log();
  console.log('💡 Next: Run this SQL query in Supabase to see all schedules:');
  console.log('   SELECT * FROM notification_schedule ORDER BY created_at DESC LIMIT 10;');
}

main().catch(console.error);
