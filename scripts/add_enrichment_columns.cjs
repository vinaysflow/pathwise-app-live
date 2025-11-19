/**
 * Add Enrichment Columns to Database
 *
 * Adds missing columns needed for College Scorecard enrichment
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
                    process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function addColumns() {
  console.log('🔧 Adding Enrichment Columns to Database');
  console.log('='.repeat(80));
  console.log();

  const columns = [
    {
      name: 'net_price_public',
      type: 'DECIMAL(10, 2)',
      comment: 'Average net price for public schools (NPT4_PUB)'
    },
    {
      name: 'net_price_private',
      type: 'DECIMAL(10, 2)',
      comment: 'Average net price for private schools (NPT4_PRIV)'
    },
    {
      name: 'cost_of_attendance',
      type: 'DECIMAL(10, 2)',
      comment: 'Total cost of attendance (COSTT4_A)'
    },
    {
      name: 'graduation_rate',
      type: 'DECIMAL(5, 4)',
      comment: 'Completion rate within 150% time - 6 years (C150_4)'
    },
    {
      name: 'pct_with_federal_loans',
      type: 'DECIMAL(5, 4)',
      comment: 'Percentage receiving federal loans (PCTFLOAN)'
    }
  ];

  console.log('Columns to add:');
  columns.forEach((col, idx) => {
    console.log(`  ${idx + 1}. ${col.name.padEnd(25)} ${col.type}`);
  });
  console.log();

  console.log('⚠️  NOTE: Use Supabase SQL Editor to run this SQL:');
  console.log('-'.repeat(80));
  console.log();
  console.log('ALTER TABLE schools');
  columns.forEach((col, idx) => {
    const comma = idx < columns.length - 1 ? ',' : ';';
    console.log(`ADD COLUMN IF NOT EXISTS ${col.name} ${col.type}${comma}`);
  });
  console.log();
  console.log('-'.repeat(80));
  console.log();
  console.log('📋 Instructions:');
  console.log('   1. Go to https://supabase.com/dashboard');
  console.log('   2. Select your project');
  console.log('   3. Click "SQL Editor" in the left sidebar');
  console.log('   4. Create a new query');
  console.log('   5. Copy/paste the SQL above');
  console.log('   6. Click "Run" to execute');
  console.log();
  console.log('✅ After running SQL, re-run this script to verify columns were added');
  console.log();

  // Try to verify if columns already exist
  console.log('🔍 Verifying current schema...');
  const { data: schools, error } = await supabase
    .from('schools')
    .select('*')
    .limit(1);

  if (error) {
    console.error('  ❌ Error querying schema:', error.message);
    process.exit(1);
  }

  if (schools && schools.length > 0) {
    const existingColumns = Object.keys(schools[0]);
    console.log();
    console.log('Current Column Status:');
    console.log('-'.repeat(80));

    columns.forEach(col => {
      const exists = existingColumns.includes(col.name);
      const icon = exists ? '✅' : '❌';
      console.log(`  ${icon} ${col.name.padEnd(30)} ${exists ? 'EXISTS' : 'MISSING'}`);
    });

    console.log();
    const allExist = columns.every(col => existingColumns.includes(col.name));

    if (allExist) {
      console.log('✅ All enrichment columns are present!');
      console.log('   Ready to proceed with data import.');
    } else {
      console.log('⚠️  Some columns are missing.');
      console.log('   Please run the SQL above in Supabase SQL Editor.');
    }
  }

  console.log();
}

addColumns()
  .then(() => process.exit(0))
  .catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
