#!/usr/bin/env node
/**
 * Check Scholarships Table Schema
 * Identify exact column types to fix JSON parsing error
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function main() {
  console.log('🔍 CHECKING SCHOLARSHIPS TABLE SCHEMA');
  console.log('='.repeat(80));

  // Get a sample scholarship to see actual structure
  const { data: sample, error: sampleError } = await supabase
    .from('scholarships')
    .select('*')
    .limit(1);

  if (sampleError) {
    console.error('❌ Error fetching sample:', sampleError);
    return;
  }

  console.log('\n📋 Sample Scholarship Record:');
  console.log(JSON.stringify(sample[0], null, 2));

  console.log('\n\n📊 Column Types in Sample:');
  if (sample && sample[0]) {
    Object.entries(sample[0]).forEach(([key, value]) => {
      const type = typeof value;
      const isArray = Array.isArray(value);
      const isNull = value === null;

      console.log(`  ${key.padEnd(25)} ${isNull ? 'null' : isArray ? 'array' : type.padEnd(10)} ${isArray ? `[${value.length} items]` : ''}`);
    });
  }

  // Try inserting a test federal scholarship
  console.log('\n\n🧪 Testing Insert with Minimal Data:');

  const testData = {
    name: 'TEST Federal Pell Grant',
    scholarship_type: 'federal',
    amount_min: 750,
    amount_max: 7395,
    description: 'Grant for undergraduate students with exceptional financial need',
    eligibility_criteria: 'Undergraduate students with exceptional financial need',
    renewable: true,
    application_url: 'https://studentaid.gov/understand-aid/types/grants/pell',
    requirements: {
      application: 'FAFSA',
      need_based: true,
      merit_based: false
    },
    categories: ['federal', 'financial-aid', 'need-based']
  };

  const { data: inserted, error: insertError } = await supabase
    .from('scholarships')
    .insert(testData)
    .select();

  if (insertError) {
    console.error('❌ Insert Error:', insertError);
    console.log('\nError Details:');
    console.log('  Code:', insertError.code);
    console.log('  Message:', insertError.message);
    console.log('  Details:', insertError.details);
    console.log('  Hint:', insertError.hint);
  } else {
    console.log('✅ Test Insert Successful!');
    console.log(JSON.stringify(inserted, null, 2));

    // Clean up test data
    await supabase
      .from('scholarships')
      .delete()
      .eq('name', 'TEST Federal Pell Grant');
    console.log('\n🧹 Test record cleaned up');
  }
}

main().catch(console.error);
