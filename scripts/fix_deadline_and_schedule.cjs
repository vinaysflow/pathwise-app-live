/**
 * Fix Deadline and Create Schedules
 *
 * This script:
 * 1. Updates the most recent application to have a deadline 20 days in the future
 * 2. Creates notification schedules for it
 * 3. Verifies everything works
 */

const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://eqejrzlsftwocbbvmqwr.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MjAzNDYwMywiZXhwIjoyMDc3NjEwNjAzfQ.wJ_k_1OeWi4RHBwVKMuk0ypVzghY38QaPvTefVhG9r4';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

function formatDate(date) {
  return date.toISOString().split('T')[0];
}

async function main() {
  console.log('🔧 Fixing Deadline and Creating Schedules\n');
  console.log('='.repeat(80));

  // Get the most recent application
  console.log('\n📋 Step 1: Getting most recent application...\n');

  const { data: apps, error: appsError } = await supabase
    .from('user_applications')
    .select('*')
    .order('updated_at', { ascending: false })
    .limit(1);

  if (appsError || !apps || apps.length === 0) {
    console.error('❌ No applications found');
    return;
  }

  const app = apps[0];
  console.log(`✅ Found application: ${app.id}`);
  console.log(`   Current deadline: ${app.deadline}`);
  console.log(`   Status: ${app.status}\n`);

  // Update deadline to 20 days from now
  console.log('📅 Step 2: Updating deadline to 20 days from now...\n');

  const newDeadline = new Date();
  newDeadline.setDate(newDeadline.getDate() + 20);
  const newDeadlineStr = formatDate(newDeadline);

  const { data: updated, error: updateError } = await supabase
    .from('user_applications')
    .update({ deadline: newDeadlineStr })
    .eq('id', app.id)
    .select()
    .single();

  if (updateError) {
    console.error('❌ Failed to update deadline:', updateError);
    return;
  }

  console.log(`✅ Updated deadline to: ${newDeadlineStr}`);
  console.log(`   (${Math.round((newDeadline - new Date()) / (1000 * 60 * 60 * 24))} days from now)\n`);

  // Create notification schedules
  console.log('🔔 Step 3: Creating notification schedules...\n');

  const tiers = [14, 7, 3, 1];
  const schedules = tiers.map(days => {
    const notifyDate = new Date(newDeadline);
    notifyDate.setDate(notifyDate.getDate() - days);

    return {
      user_id: app.user_id,
      notification_type: 'application_deadline',
      related_id: app.id,
      deadline_date: newDeadlineStr,
      notify_date: formatDate(notifyDate),
      days_before: days
    };
  });

  console.log('Creating schedules:');
  schedules.forEach((s, i) => {
    console.log(`   ${i + 1}. ${s.days_before} days before: ${s.notify_date}`);
  });
  console.log();

  const { data: inserted, error: insertError } = await supabase
    .from('notification_schedule')
    .insert(schedules)
    .select();

  if (insertError) {
    console.error('❌ Error creating schedules:', insertError);
    console.error('Details:', JSON.stringify(insertError, null, 2));
    return;
  }

  console.log(`✅ Successfully created ${inserted.length} schedules!\n`);

  // Verify
  console.log('🔍 Step 4: Verifying in database...\n');

  const { data: verified } = await supabase
    .from('notification_schedule')
    .select('*')
    .eq('related_id', app.id)
    .order('days_before', { ascending: false });

  console.log(`✅ Verified ${verified.length} schedule(s) in database:\n`);
  verified.forEach((s, i) => {
    console.log(`   ${i + 1}. ${s.days_before} days before (${s.notify_date}) - ${s.sent ? 'SENT' : 'PENDING'}`);
  });

  console.log('\n' + '='.repeat(80));
  console.log('✅ All Done!\n');
  console.log('📝 Summary:');
  console.log(`   - Application ID: ${app.id}`);
  console.log(`   - New deadline: ${newDeadlineStr}`);
  console.log(`   - Notification schedules: ${verified.length}`);
  console.log('\n💡 Now run this SQL query in Supabase to see the schedules:');
  console.log('   SELECT * FROM notification_schedule ORDER BY created_at DESC LIMIT 10;');
}

main().catch(console.error);
