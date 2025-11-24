/**
 * Check Schools Table Schema
 *
 * Verifies what columns exist in the schools table
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkSchema() {
  console.log('🔍 Checking schools table schema...\n');

  try {
    // Get a sample row to see all columns
    const { data, error } = await supabase
      .from('schools')
      .select('*')
      .limit(1);

    if (error) {
      console.error('❌ Error:', error.message);
      return;
    }

    if (data && data.length > 0) {
      const columns = Object.keys(data[0]).sort();
      console.log('✅ Found', columns.length, 'columns in schools table:\n');

      columns.forEach((col, i) => {
        console.log(`  ${(i+1).toString().padStart(2)}. ${col}`);
      });

      console.log('\n📊 Checking for type/classification columns:');
      const typeColumns = columns.filter(c =>
        c.toLowerCase().includes('type') ||
        c.toLowerCase().includes('public') ||
        c.toLowerCase().includes('private')
      );

      if (typeColumns.length > 0) {
        console.log('  Found:', typeColumns.join(', '));
      } else {
        console.log('  ⚠️  No type columns found');
      }

      console.log('\n📊 Sample data for type detection:');
      console.log('  School:', data[0].name);
      console.log('  Acceptance Rate:', data[0].acceptance_rate || data[0].ar);
    }

  } catch (err) {
    console.error('❌ Error:', err);
  }
}

checkSchema().then(() => process.exit(0));
