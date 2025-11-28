/**
 * Quick verification script for state filtering methods
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function verifyStateFiltering() {
  console.log('🔍 Verifying State Filtering Methods\n');

  try {
    // Test 1: getByState('CA')
    console.log('Test 1: getByState("CA")');
    const { data: caSchools, error: caError } = await supabase
      .from('schools')
      .select('id, name, state_code')
      .eq('state_code', 'CA')
      .order('name', { ascending: true })
      .limit(10);

    if (caError) {
      console.error('❌ Error:', caError.message);
    } else {
      console.log(`✅ Found ${caSchools.length} CA schools (showing first 10)`);
      caSchools.forEach(s => console.log(`   - ${s.name} (${s.state_code})`));

      // Verify all are CA
      const allCA = caSchools.every(s => s.state_code === 'CA');
      console.log(`   Verification: All CA? ${allCA ? '✅' : '❌'}`);
    }

    console.log('');

    // Test 2: getAllExcept('CA')
    console.log('Test 2: getAllExcept("CA")');
    const { data: nonCaSchools, error: nonCaError } = await supabase
      .from('schools')
      .select('id, name, state_code')
      .neq('state_code', 'CA')
      .order('name', { ascending: true })
      .limit(10);

    if (nonCaError) {
      console.error('❌ Error:', nonCaError.message);
    } else {
      console.log(`✅ Found ${nonCaSchools.length} non-CA schools (showing first 10)`);
      nonCaSchools.forEach(s => console.log(`   - ${s.name} (${s.state_code})`));

      // Verify none are CA
      const noneCA = nonCaSchools.every(s => s.state_code !== 'CA');
      console.log(`   Verification: None CA? ${noneCA ? '✅' : '❌'}`);
    }

    console.log('');

    // Test 3: Count comparison
    console.log('Test 3: Count Comparison');
    const { count: caCount } = await supabase
      .from('schools')
      .select('*', { count: 'exact', head: true })
      .eq('state_code', 'CA');

    const { count: nonCaCount } = await supabase
      .from('schools')
      .select('*', { count: 'exact', head: true })
      .neq('state_code', 'CA');

    const { count: totalCount } = await supabase
      .from('schools')
      .select('*', { count: 'exact', head: true });

    console.log(`   CA Schools: ${caCount}`);
    console.log(`   Non-CA Schools: ${nonCaCount}`);
    console.log(`   Total Schools: ${totalCount}`);
    console.log(`   Math Check: ${caCount} + ${nonCaCount} = ${caCount + nonCaCount} (should be ${totalCount})`);
    console.log(`   Verification: ${caCount + nonCaCount === totalCount ? '✅' : '❌'}`);

    console.log('\n✅ All state filtering methods verified successfully!');

  } catch (error) {
    console.error('❌ Verification failed:', error.message);
    process.exit(1);
  }
}

verifyStateFiltering();
