/**
 * DATABASE INTEGRATION TEST
 *
 * Tests real Supabase data for portfolio balancer requirements
 * Verifies:
 * 1. Schools table has required columns
 * 2. Strengths data exists and is properly formatted
 * 3. Financial data is present for calculations
 * 4. Data quality sufficient for recommendations
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ ERROR: Supabase credentials not found in environment');
  console.error('   Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

console.log('🔬 DATABASE INTEGRATION TEST\n');
console.log('Testing real Supabase data for portfolio balancer\n');

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

const test = async (name, fn) => {
  totalTests++;
  try {
    const result = await fn();
    if (result) {
      passedTests++;
      console.log(`✅ PASS: ${name}`);
    } else {
      failedTests++;
      console.log(`❌ FAIL: ${name}`);
    }
    return result;
  } catch (error) {
    failedTests++;
    console.log(`❌ ERROR: ${name}`);
    console.log(`   ${error.message}`);
    return false;
  }
};

const runTests = async () => {
  console.log('═'.repeat(70));
  console.log('TEST SUITE: DATABASE SCHEMA & DATA QUALITY');
  console.log('═'.repeat(70));
  console.log();

  // Test 1: Can connect to database
  await test('Can connect to Supabase', async () => {
    const { data, error } = await supabase.from('schools').select('id').limit(1);
    if (error) {
      console.log(`   Error: ${error.message}`);
      return false;
    }
    console.log(`   ✓ Connected successfully`);
    return true;
  });

  // Test 2: Schools table has required columns for portfolio balancer
  await test('Schools table has required columns', async () => {
    const { data, error } = await supabase
      .from('schools')
      .select('name, acceptance_rate, gpa_25, gpa_75, sat_25th, sat_75th, average_net_price, tuition_in_state, tuition_out_of_state, type, state_code, strengths')
      .limit(1);

    if (error) {
      console.log(`   Error: ${error.message}`);
      return false;
    }

    if (!data || data.length === 0) {
      console.log(`   Error: No data returned`);
      return false;
    }

    const school = data[0];
    console.log(`   ✓ Sample school: ${school.name}`);
    console.log(`   ✓ Has acceptance_rate: ${school.acceptance_rate !== null && school.acceptance_rate !== undefined}`);
    console.log(`   ✓ Has strengths: ${school.strengths !== null && school.strengths !== undefined}`);
    return true;
  });

  // Test 3: Strengths data exists and is properly formatted
  await test('Strengths data exists and is JSON object', async () => {
    const { data, error } = await supabase
      .from('schools')
      .select('name, strengths')
      .not('strengths', 'is', null)
      .limit(10);

    if (error) {
      console.log(`   Error: ${error.message}`);
      return false;
    }

    if (!data || data.length === 0) {
      console.log(`   ⚠️  No schools with strengths data found`);
      return false;
    }

    console.log(`   ✓ Found ${data.length} schools with strengths data`);

    // Check first school's strengths format
    const sample = data[0];
    console.log(`   ✓ Sample: ${sample.name}`);
    console.log(`   ✓ Strengths: ${JSON.stringify(sample.strengths).substring(0, 100)}...`);

    // Verify it's an object
    const isObject = typeof sample.strengths === 'object' && !Array.isArray(sample.strengths);
    console.log(`   ✓ Is object: ${isObject}`);

    return isObject;
  });

  // Test 4: Check percentage of schools with strengths data
  await test('Adequate percentage of schools have strengths data', async () => {
    const { count: totalCount, error: totalError } = await supabase
      .from('schools')
      .select('*', { count: 'exact', head: true });

    const { count: strengthsCount, error: strengthsError } = await supabase
      .from('schools')
      .select('*', { count: 'exact', head: true })
      .not('strengths', 'is', null);

    if (totalError || strengthsError) {
      console.log(`   Error: ${totalError?.message || strengthsError?.message}`);
      return false;
    }

    const percentage = (strengthsCount / totalCount * 100).toFixed(1);
    console.log(`   Total schools: ${totalCount}`);
    console.log(`   Schools with strengths: ${strengthsCount}`);
    console.log(`   Coverage: ${percentage}%`);

    // We want at least 80% coverage
    const adequate = percentage >= 80;
    if (!adequate) {
      console.log(`   ⚠️  Coverage below 80% - program similarity may not work well`);
    }
    return adequate;
  });

  // Test 5: Financial data exists (needed for financial fit scorer)
  await test('Schools have financial data (net price or tuition)', async () => {
    const { data, error } = await supabase
      .from('schools')
      .select('name, average_net_price, tuition_in_state, tuition_out_of_state')
      .or('average_net_price.not.is.null,tuition_in_state.not.is.null')
      .limit(10);

    if (error) {
      console.log(`   Error: ${error.message}`);
      return false;
    }

    if (!data || data.length === 0) {
      console.log(`   ⚠️  No schools with financial data found`);
      return false;
    }

    console.log(`   ✓ Found ${data.length} schools with financial data`);
    return true;
  });

  // Test 6: Sample MIT data (verify elite school has complete data)
  await test('MIT has complete data for portfolio balancer', async () => {
    const { data, error } = await supabase
      .from('schools')
      .select('*')
      .ilike('name', '%Massachusetts Institute%')
      .limit(1);

    if (error) {
      console.log(`   Error: ${error.message}`);
      return false;
    }

    if (!data || data.length === 0) {
      console.log(`   ⚠️  MIT not found in database`);
      return false;
    }

    const mit = data[0];
    console.log(`   ✓ School: ${mit.name}`);
    console.log(`   ✓ Acceptance rate: ${mit.acceptance_rate}%`);
    console.log(`   ✓ Has strengths: ${mit.strengths ? 'Yes' : 'No'}`);
    console.log(`   ✓ Has financial data: ${mit.average_net_price ? 'Yes' : 'No'}`);
    console.log(`   ✓ State: ${mit.state_code}`);

    if (mit.strengths) {
      const strengthsList = Object.keys(mit.strengths).slice(0, 3).join(', ');
      console.log(`   ✓ Sample strengths: ${strengthsList}`);
    }

    const hasCompleteData =
      mit.acceptance_rate &&
      mit.strengths &&
      Object.keys(mit.strengths).length > 0 &&
      (mit.average_net_price || mit.tuition_in_state);

    return hasCompleteData;
  });

  // Test 7: Query performance with many schools
  await test('Can query 100+ schools efficiently', async () => {
    const startTime = Date.now();

    const { data, error } = await supabase
      .from('schools')
      .select('name, acceptance_rate, gpa_25, gpa_75, sat_25th, sat_75th, strengths, average_net_price, state_code')
      .limit(100);

    const endTime = Date.now();
    const duration = endTime - startTime;

    if (error) {
      console.log(`   Error: ${error.message}`);
      return false;
    }

    console.log(`   ✓ Retrieved ${data.length} schools in ${duration}ms`);

    // Should complete in under 2 seconds
    const isEfficient = duration < 2000;
    if (!isEfficient) {
      console.log(`   ⚠️  Query took longer than 2s - may cause performance issues`);
    }
    return isEfficient;
  });

  // Test 8: Strengths data has expected tiers
  await test('Strengths data uses expected tier values', async () => {
    const { data, error } = await supabase
      .from('schools')
      .select('name, strengths')
      .not('strengths', 'is', null)
      .limit(20);

    if (error) {
      console.log(`   Error: ${error.message}`);
      return false;
    }

    const expectedTiers = ['Top-Tier', 'Strong', 'Solid', 'Developing'];
    const foundTiers = new Set();

    data.forEach(school => {
      if (school.strengths) {
        Object.values(school.strengths).forEach(tier => {
          foundTiers.add(tier);
        });
      }
    });

    console.log(`   ✓ Found tiers: ${Array.from(foundTiers).join(', ')}`);

    const hasExpectedTiers = expectedTiers.some(tier => foundTiers.has(tier));
    if (!hasExpectedTiers) {
      console.log(`   ⚠️  No expected tiers found - algorithm may not work correctly`);
    }

    return hasExpectedTiers;
  });

  // Test 9: Schools have both in-state and out-of-state tuition (for public schools)
  await test('Public schools have residency-aware pricing', async () => {
    const { data, error } = await supabase
      .from('schools')
      .select('name, type, tuition_in_state, tuition_out_of_state')
      .eq('type', 'Public')
      .not('tuition_in_state', 'is', null)
      .not('tuition_out_of_state', 'is', null)
      .limit(10);

    if (error) {
      console.log(`   Error: ${error.message}`);
      return false;
    }

    if (!data || data.length === 0) {
      console.log(`   ⚠️  No public schools with residency pricing found`);
      return false;
    }

    console.log(`   ✓ Found ${data.length} public schools with in-state/out-of-state pricing`);

    // Verify out-of-state is higher than in-state
    const sample = data[0];
    console.log(`   ✓ Sample: ${sample.name}`);
    console.log(`   ✓ In-state: $${sample.tuition_in_state.toLocaleString()}`);
    console.log(`   ✓ Out-of-state: $${sample.tuition_out_of_state.toLocaleString()}`);

    const pricingMakesSense = sample.tuition_out_of_state > sample.tuition_in_state;
    if (!pricingMakesSense) {
      console.log(`   ⚠️  Out-of-state price should be higher than in-state`);
    }

    return pricingMakesSense;
  });

  // Test 10: Sample real recommendation data
  await test('Can fetch data sufficient for real recommendations', async () => {
    const { data, error } = await supabase
      .from('schools')
      .select('name, acceptance_rate, gpa_25, gpa_75, sat_25th, sat_75th, strengths, average_net_price, tuition_in_state, tuition_out_of_state, state_code, type')
      .gte('acceptance_rate', 70) // Safety schools
      .not('strengths', 'is', null)
      .limit(5);

    if (error) {
      console.log(`   Error: ${error.message}`);
      return false;
    }

    if (!data || data.length === 0) {
      console.log(`   ⚠️  Cannot find safety schools with complete data`);
      return false;
    }

    console.log(`   ✓ Found ${data.length} safety schools with complete data`);
    data.forEach((school, i) => {
      console.log(`   ${i + 1}. ${school.name} (${school.acceptance_rate}% acceptance)`);
    });

    return true;
  });

  console.log();
  console.log('═'.repeat(70));
  console.log('DATABASE TEST REPORT');
  console.log('═'.repeat(70));
  console.log();
  console.log(`Total Tests: ${totalTests}`);
  console.log(`✅ Passed: ${passedTests}`);
  console.log(`❌ Failed: ${failedTests}`);
  console.log();

  const successRate = ((passedTests / totalTests) * 100).toFixed(1);
  console.log(`Success Rate: ${successRate}%`);
  console.log();

  if (failedTests === 0) {
    console.log('🎉 DATABASE READY FOR PORTFOLIO BALANCER');
    console.log('All required data is present and properly formatted.');
  } else {
    console.log('⚠️  DATABASE ISSUES DETECTED');
    console.log(`${failedTests} test(s) failed - data quality may impact recommendations.`);
  }

  console.log();
  process.exit(failedTests === 0 ? 0 : 1);
};

runTests();
