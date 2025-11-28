/**
 * Run Notification System Migration
 *
 * Uses Supabase login + CLI to push migration
 * Fallback: Verify tables exist by querying them
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function runMigration() {
  console.log('🚀 Notification System Migration Verification\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  console.log('📝 Migration file created at:');
  console.log('   supabase/migrations/20251127_notification_system.sql\n');

  console.log('To apply this migration, you have 2 options:\n');

  console.log('OPTION 1: Supabase CLI (Recommended)');
  console.log('   1. supabase login');
  console.log('   2. supabase link --project-ref eqejrzlsftwocbbvmqwr');
  console.log('   3. supabase db push\n');

  console.log('OPTION 2: Supabase Dashboard');
  console.log('   1. Go to https://supabase.com/dashboard/project/eqejrzlsftwocbbvmqwr/sql/new');
  console.log('   2. Copy and paste the contents of supabase/migrations/20251127_notification_system.sql');
  console.log('   3. Click "Run"\n');

  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  // Check if tables exist
  console.log('🔍 Checking if tables already exist...\n');

  const tables = [
    { name: 'notifications', description: 'Notification storage' },
    { name: 'notification_preferences', description: 'User preferences' },
    { name: 'notification_schedule', description: 'Scheduled notifications' }
  ];

  let allTablesExist = true;

  for (const table of tables) {
    try {
      const { count, error } = await supabase
        .from(table.name)
        .select('*', { count: 'exact', head: true });

      if (error) {
        if (error.code === 'PGRST116' || error.message.includes('does not exist')) {
          console.log(`   ❌ ${table.name}: NOT FOUND - needs migration`);
          allTablesExist = false;
        } else {
          console.log(`   ⚠️  ${table.name}: ERROR - ${error.message}`);
          allTablesExist = false;
        }
      } else {
        console.log(`   ✅ ${table.name}: EXISTS (${count || 0} rows) - ${table.description}`);
      }
    } catch (err) {
      console.log(`   ❌ ${table.name}: ERROR - ${err.message}`);
      allTablesExist = false;
    }
  }

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  if (allTablesExist) {
    console.log('✅ MIGRATION ALREADY APPLIED!');
    console.log('   All notification tables exist. You can proceed with the next steps.\n');

    // Check for default preferences
    const { count: prefsCount } = await supabase
      .from('notification_preferences')
      .select('*', { count: 'exact', head: true });

    if (prefsCount > 0) {
      console.log(`✅ Default preferences seeded (${prefsCount} users)\n`);
    } else {
      console.log('⚠️  No user preferences found. Preferences will be created when users first access notifications.\n');
    }

  } else {
    console.log('⚠️  MIGRATION NEEDED');
    console.log('   Some tables are missing. Please apply the migration using one of the options above.\n');
    console.log('   After running the migration, run this script again to verify.\n');
    process.exit(1);
  }
}

runMigration().catch(err => {
  console.error('❌ Fatal error:', err);
  process.exit(1);
});
