/**
 * Cleanup Test Data
 *
 * Removes old test applications, profiles, etc.
 * Run this periodically during development to keep database clean
 */
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function cleanup() {
  console.log('\n🧹 CLEANING UP TEST DATA\n');
  console.log('='.repeat(80) + '\n');

  // 1. Delete old applications (older than 7 days)
  console.log('1️⃣  Removing applications older than 7 days...\n');

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const { data: oldApps, error: appsError } = await supabase
    .from('user_applications')
    .delete()
    .lt('created_at', sevenDaysAgo.toISOString())
    .select();

  if (appsError) {
    console.log('❌ Error:', appsError.message);
  } else {
    console.log(`✅ Deleted ${oldApps?.length || 0} old applications`);
  }

  // 2. Count remaining applications
  const { data: remainingApps, count } = await supabase
    .from('user_applications')
    .select('*', { count: 'exact', head: true });

  console.log(`ℹ️  Remaining applications: ${count}`);

  // 3. List test users (users with multiple applications - likely testers)
  console.log('\n2️⃣  Identifying test users...\n');

  const { data: allApps } = await supabase
    .from('user_applications')
    .select('user_id');

  if (allApps) {
    const userCounts = allApps.reduce((acc, app) => {
      acc[app.user_id] = (acc[app.user_id] || 0) + 1;
      return acc;
    }, {});

    const testUsers = Object.entries(userCounts)
      .filter(([_, count]) => count > 5)
      .sort((a, b) => b[1] - a[1]);

    if (testUsers.length > 0) {
      console.log('Potential test users (>5 applications):');
      testUsers.forEach(([userId, count]) => {
        console.log(`  ${userId}: ${count} applications`);
      });
      console.log('\n💡 To remove a test user completely:');
      console.log('   node -e "..supabase.from(\'user_applications\').delete().eq(\'user_id\', \'USER_ID\')"');
    } else {
      console.log('✅ No obvious test users found');
    }
  }

  console.log('\n' + '='.repeat(80));
  console.log('\n✅ Cleanup complete!\n');
}

cleanup()
  .then(() => process.exit(0))
  .catch(error => {
    console.error('❌ Error:', error);
    process.exit(1);
  });
