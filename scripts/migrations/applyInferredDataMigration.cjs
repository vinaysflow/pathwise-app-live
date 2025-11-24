/**
 * Apply Inferred Data Migration
 *
 * Adds columns for storing inferred admission data (GPA/SAT estimates)
 * for schools that are missing real admission data.
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function applyMigration() {
  console.log('🔧 Applying inferred data migration...\n');

  try {
    // Step 1: Add inferred data columns
    console.log('Step 1: Adding inferred data columns...');

    const { data, error } = await supabase.rpc('exec_sql', {
      query: `
        ALTER TABLE schools
        ADD COLUMN IF NOT EXISTS gpa_25_inferred NUMERIC(3,2),
        ADD COLUMN IF NOT EXISTS gpa_75_inferred NUMERIC(3,2),
        ADD COLUMN IF NOT EXISTS sat_25th_inferred INTEGER,
        ADD COLUMN IF NOT EXISTS sat_75th_inferred INTEGER,
        ADD COLUMN IF NOT EXISTS inference_confidence NUMERIC(3,2),
        ADD COLUMN IF NOT EXISTS inference_source VARCHAR(100),
        ADD COLUMN IF NOT EXISTS inference_date TIMESTAMP,
        ADD COLUMN IF NOT EXISTS similar_school_count INTEGER;
      `
    });

    if (error) {
      // Try direct SQL approach if RPC doesn't exist
      console.log('⚠️  RPC method not available, trying alternative approach...');

      // We'll need to use raw SQL via the REST API
      // For now, let's verify if columns already exist
      const { data: testData, error: testError } = await supabase
        .from('schools')
        .select('gpa_25_inferred')
        .limit(1);

      if (!testError) {
        console.log('✅ Columns appear to already exist!');
      } else if (testError.message.includes('does not exist')) {
        console.log('❌ Columns need to be added manually via Supabase dashboard or psql');
        console.log('\nPlease run this SQL in Supabase dashboard:');
        console.log('```sql');
        console.log(`
ALTER TABLE schools
ADD COLUMN IF NOT EXISTS gpa_25_inferred NUMERIC(3,2),
ADD COLUMN IF NOT EXISTS gpa_75_inferred NUMERIC(3,2),
ADD COLUMN IF NOT EXISTS sat_25th_inferred INTEGER,
ADD COLUMN IF NOT EXISTS sat_75th_inferred INTEGER,
ADD COLUMN IF NOT EXISTS inference_confidence NUMERIC(3,2),
ADD COLUMN IF NOT EXISTS inference_source VARCHAR(100),
ADD COLUMN IF NOT EXISTS inference_date TIMESTAMP,
ADD COLUMN IF NOT EXISTS similar_school_count INTEGER;
        `);
        console.log('```\n');
        return false;
      }
    } else {
      console.log('✅ Columns added successfully!');
    }

    // Step 2: Verify schema changes
    console.log('\nStep 2: Verifying schema changes...');

    const { data: verifyData, error: verifyError } = await supabase
      .from('schools')
      .select('id, name, gpa_25_inferred, inference_confidence')
      .limit(1);

    if (verifyError) {
      console.error('❌ Verification failed:', verifyError.message);
      return false;
    }

    console.log('✅ Schema verification passed!');
    console.log('   Sample row structure:', Object.keys(verifyData[0] || {}));

    // Step 3: Check how many schools need inferred data
    console.log('\nStep 3: Analyzing schools needing inferred data...');

    const { count: totalCount } = await supabase
      .from('schools')
      .select('id', { count: 'exact', head: true });

    const { count: missingDataCount } = await supabase
      .from('schools')
      .select('id', { count: 'exact', head: true })
      .is('gpa_25', null)
      .is('sat_25th', null);

    console.log(`   Total schools: ${totalCount}`);
    console.log(`   Schools missing admission data: ${missingDataCount}`);
    console.log(`   Coverage needed: ${missingDataCount ? Math.round((missingDataCount / totalCount) * 100) : 0}%`);

    console.log('\n✅ Migration complete!');
    console.log('\n📝 Next steps:');
    console.log('   1. Run inference generation script to populate inferred data');
    console.log('   2. Update SchoolService.ts to fetch inferred columns');
    console.log('   3. Update classificationHelpers.ts to use inferred data');

    return true;

  } catch (err) {
    console.error('❌ Migration failed:', err);
    return false;
  }
}

// Run migration
applyMigration()
  .then(success => {
    process.exit(success ? 0 : 1);
  })
  .catch(err => {
    console.error('❌ Unexpected error:', err);
    process.exit(1);
  });
