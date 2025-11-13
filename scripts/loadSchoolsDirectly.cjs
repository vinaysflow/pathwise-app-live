/**
 * Load schools directly into Supabase
 *
 * Reads the generated SQL file and executes it using Supabase client
 */

const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in .env');
  console.error('   Need: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function loadSchools() {
  console.log('🎓 Loading Schools to Supabase');
  console.log('================================\n');

  // Read SQL file
  const sql = fs.readFileSync('load_real_schools.sql', 'utf8');

  // Parse school count from SQL file
  const countMatch = sql.match(/-- Total Schools: (\d+)/);
  const expectedCount = countMatch ? parseInt(countMatch[1]) : 0;

  console.log(`📄 SQL file contains ${expectedCount} schools\n`);

  // Execute SQL via Supabase RPC
  console.log('🚀 Executing SQL...');

  const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });

  if (error) {
    console.error('❌ Error executing SQL:', error);
    console.log('\n💡 Alternative: Copy load_real_schools.sql and paste into Supabase SQL Editor');
    console.log('   https://supabase.com/dashboard/project/snimzsdcywzkbqnjsnir/sql/new');
    process.exit(1);
  }

  // Verify schools loaded
  console.log('✅ SQL executed successfully\n');
  console.log('🔍 Verifying schools in database...');

  const { data: schools, error: countError } = await supabase
    .from('schools')
    .select('id', { count: 'exact', head: true });

  if (countError) {
    console.error('❌ Error counting schools:', countError);
  } else {
    console.log(`✅ Total schools in database: ${schools?.length || 0}`);
  }

  console.log('\n🎉 Done!\n');
}

loadSchools().catch(console.error);
