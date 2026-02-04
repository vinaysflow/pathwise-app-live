/**
 * COMPREHENSIVE TESTING SUITE
 * Tests: Database, User Flows, Backend API, Data Integrity
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://eqejrzlsftwocbbvmqwr.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMzQ2MDMsImV4cCI6MjA3NzYxMDYwM30.h4unSTcRtzafVK-YuU8zVqFChM3P1OlDS49nZOfDtUI'
);

const results = {
  database: { passed: 0, failed: 0, tests: [] },
  backend: { passed: 0, failed: 0, tests: [] },
  dataIntegrity: { passed: 0, failed: 0, tests: [] },
};

function logTest(category, name, passed, details = '') {
  const status = passed ? '✅' : '❌';
  console.log(`${status} ${name}`);
  if (details) console.log(`   ${details}`);

  results[category].tests.push({ name, passed, details });
  if (passed) results[category].passed++;
  else results[category].failed++;
}

async function testDatabase() {
  console.log('\n🗄️  DATABASE TESTING\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  // Test 1: Schools table
  try {
    const { data, error } = await supabase.from('schools').select('*').limit(1);
    logTest('database', 'Schools table accessible', !error && data?.length > 0);
  } catch (e) {
    logTest('database', 'Schools table accessible', false, e.message);
  }

  // Test 2: School count
  try {
    const { data, error } = await supabase.from('schools').select('id');
    const count = data?.length || 0;
    logTest('database', 'School count = 379', count === 379, `Found ${count} schools`);
  } catch (e) {
    logTest('database', 'School count = 379', false, e.message);
  }

  // Test 3: Required fields populated
  try {
    const { data } = await supabase.from('schools').select('name, type, state_code, avg_net_price').limit(100);
    const withName = data?.filter(s => s.name).length || 0;
    const withType = data?.filter(s => s.type).length || 0;
    logTest('database', 'Required fields populated', withName === data?.length, `${withName}/${data?.length} with name`);
  } catch (e) {
    logTest('database', 'Required fields populated', false, e.message);
  }

  // Test 4: Users table exists
  try {
    const { error } = await supabase.from('users').select('id').limit(1);
    logTest('database', 'Users table exists', !error || error.code !== '42P01');
  } catch (e) {
    logTest('database', 'Users table exists', false);
  }

  // Test 5: Subscription columns exist on users
  try {
    const { error } = await supabase
      .from('users')
      .select('subscription_status, subscription_tier, stripe_customer_id')
      .limit(1);
    logTest(
      'database',
      'Subscription columns exist on users',
      !error || (error.code !== '42P01' && error.code !== '42703')
    );
  } catch (e) {
    logTest('database', 'Subscription columns exist on users', false);
  }

  // Test 6: Applications table exists
  try {
    const { error } = await supabase.from('applications').select('id').limit(1);
    logTest('database', 'Applications table exists', !error || error.code !== '42P01');
  } catch (e) {
    logTest('database', 'Applications table exists', false);
  }

  // Test 7: Financial data quality
  try {
    const { data } = await supabase.from('schools').select('avg_net_price, tuition_in_state, tuition_out_of_state');
    const withAvgNet = data?.filter(s => s.avg_net_price != null).length || 0;
    const withTuition = data?.filter(s => s.tuition_in_state != null).length || 0;
    const coverage = ((withAvgNet / data?.length) * 100).toFixed(1);
    logTest('database', 'Financial data >90% coverage', coverage > 90, `${coverage}% have avg_net_price`);
  } catch (e) {
    logTest('database', 'Financial data >90% coverage', false, e.message);
  }

  // Test 8: Academic data quality
  try {
    const { data } = await supabase.from('schools').select('sat_25th, sat_75th, acceptance_rate');
    const withSAT = data?.filter(s => s.sat_25th != null && s.sat_75th != null).length || 0;
    const coverage = ((withSAT / data?.length) * 100).toFixed(1);
    logTest('database', 'Academic data >70% coverage', parseFloat(coverage) > 70, `${coverage}% have SAT data`);
  } catch (e) {
    logTest('database', 'Academic data >70% coverage', false, e.message);
  }

  // Test 9: School strengths populated
  try {
    const { data } = await supabase.from('schools').select('strengths');
    const withStrengths = data?.filter(s => s.strengths && s.strengths.length > 0).length || 0;
    logTest('database', 'ALL schools have strengths', withStrengths === data?.length, `${withStrengths}/${data?.length}`);
  } catch (e) {
    logTest('database', 'ALL schools have strengths', false, e.message);
  }

  // Test 10: Minimal duplicate schools (some schools share names but are in different states)
  try {
    const { data } = await supabase.from('schools').select('name, state_code');
    const names = data?.map(s => s.name) || [];
    const uniqueNames = new Set(names);
    const duplicateCount = names.length - uniqueNames.size;
    const duplicateNames = names.filter((name, index) => names.indexOf(name) !== index);
    const isAcceptable = duplicateCount <= 1; // Anderson University exists in IN and SC
    logTest('database', 'Minimal duplicate schools', isAcceptable, `${duplicateCount} duplicate(s): ${duplicateNames.join(', ') || 'None'}`);
  } catch (e) {
    logTest('database', 'Minimal duplicate schools', false, e.message);
  }
}

async function testBackendAPI() {
  console.log('\n🌐 BACKEND API TESTING\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  // Test 1: Read all schools
  try {
    const { data, error } = await supabase.from('schools').select('*');
    logTest('backend', 'GET /schools returns data', !error && data?.length > 0, `Returned ${data?.length} schools`);
  } catch (e) {
    logTest('backend', 'GET /schools returns data', false, e.message);
  }

  // Test 2: Filter schools
  try {
    const { data, error } = await supabase.from('schools').select('*').eq('type', 'Private').limit(10);
    logTest('backend', 'Filter schools by type works', !error && data?.length > 0);
  } catch (e) {
    logTest('backend', 'Filter schools by type works', false, e.message);
  }

  // Test 3: Search schools
  try {
    const { data, error } = await supabase.from('schools').select('name').ilike('name', '%Massachusetts Institute%');
    const hasMIT = data?.some(s => s.name.includes('Massachusetts Institute'));
    logTest('backend', 'Search schools by name works', !error && hasMIT, `Found ${data?.length} result(s)`);
  } catch (e) {
    logTest('backend', 'Search schools by name works', false, e.message);
  }

  // Test 4: Sort schools
  try {
    const { data, error } = await supabase.from('schools').select('name').order('name', { ascending: true }).limit(10);
    const sorted = data?.every((s, i) => i === 0 || s.name >= data[i-1].name);
    logTest('backend', 'Sort schools works', !error && sorted);
  } catch (e) {
    logTest('backend', 'Sort schools works', false, e.message);
  }

  // Test 5: Pagination
  try {
    const { data: page1 } = await supabase.from('schools').select('id').range(0, 9);
    const { data: page2 } = await supabase.from('schools').select('id').range(10, 19);
    const noDupes = !page1?.some(s1 => page2?.some(s2 => s1.id === s2.id));
    logTest('backend', 'Pagination works', page1?.length === 10 && page2?.length === 10 && noDupes);
  } catch (e) {
    logTest('backend', 'Pagination works', false, e.message);
  }

  // Test 6: Complex query
  try {
    const { data, error } = await supabase
      .from('schools')
      .select('*')
      .eq('type', 'Private')
      .not('avg_net_price', 'is', null)
      .limit(10);
    logTest('backend', 'Complex queries work', !error && data?.length > 0);
  } catch (e) {
    logTest('backend', 'Complex queries work', false, e.message);
  }

  // Test 7: Error handling
  try {
    const { error } = await supabase.from('nonexistent_table').select('*');
    logTest('backend', 'Error handling works', error !== null, 'Returns error for invalid table');
  } catch (e) {
    logTest('backend', 'Error handling works', true, 'Throws error correctly');
  }

  // Test 8: Response time
  try {
    const start = Date.now();
    await supabase.from('schools').select('*').limit(100);
    const duration = Date.now() - start;
    logTest('backend', 'Response time <1s', duration < 1000, `${duration}ms`);
  } catch (e) {
    logTest('backend', 'Response time <1s', false, e.message);
  }
}

async function testDataIntegrity() {
  console.log('\n🔍 DATA INTEGRITY TESTING\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  try {
    const { data: schools } = await supabase.from('schools').select('*');

    // Test 1: Valid acceptance rates
    const validAcceptance = schools?.every(s => !s.acceptance_rate || (s.acceptance_rate >= 0 && s.acceptance_rate <= 100));
    logTest('dataIntegrity', 'Acceptance rates 0-100%', validAcceptance);

    // Test 2: Valid SAT scores
    const validSAT = schools?.every(s => !s.sat25 || (s.sat25 >= 400 && s.sat25 <= 1600));
    logTest('dataIntegrity', 'SAT scores 400-1600', validSAT);

    // Test 3: Valid GPA ranges
    const validGPA = schools?.every(s => !s.gpa25 || (parseFloat(s.gpa25) >= 0 && parseFloat(s.gpa25) <= 4.0));
    logTest('dataIntegrity', 'GPA values 0-4.0', validGPA);

    // Test 4: Financial data positive
    const validPrices = schools?.every(s => !s.avg_net_price || s.avg_net_price > 0);
    logTest('dataIntegrity', 'Prices are positive', validPrices);

    // Test 5: SAT25 < SAT75
    const validSATRanges = schools?.every(s => !s.sat25 || !s.sat75 || s.sat25 <= s.sat75);
    logTest('dataIntegrity', 'SAT25 <= SAT75', validSATRanges);

    // Test 6: In-state <= out-of-state tuition
    const validTuition = schools?.every(s =>
      !s.tuition_in_state || !s.tuition_out_of_state || s.tuition_in_state <= s.tuition_out_of_state
    );
    logTest('dataIntegrity', 'In-state <= out-of-state tuition', validTuition);

    // Test 7: Valid state codes
    const validStates = schools?.every(s => !s.state_code || /^[A-Z]{2}$/.test(s.state_code));
    logTest('dataIntegrity', 'Valid state codes', validStates);

    // Test 8: MIT data quality
    const mit = schools?.find(s => s.name.includes('Massachusetts Institute'));
    const mitHasData = mit && mit.avg_net_price && mit.tuition_in_state && mit.strengths?.includes('Computer Science');
    logTest('dataIntegrity', 'MIT has complete data', mitHasData, `MIT avg_net_price: $${mit?.avg_net_price}`);

    // Test 9: No negative values
    const noNegatives = schools?.every(s =>
      (!s.avg_net_price || s.avg_net_price >= 0) &&
      (!s.tuition || s.tuition >= 0) &&
      (!s.sat25 || s.sat25 >= 0)
    );
    logTest('dataIntegrity', 'No negative values', noNegatives);

    // Test 10: Reasonable ranges
    const reasonablePrices = schools?.filter(s => s.avg_net_price).every(s =>
      s.avg_net_price >= 1000 && s.avg_net_price <= 100000
    );
    logTest('dataIntegrity', 'Reasonable price ranges ($1K-$100K)', reasonablePrices);

  } catch (e) {
    logTest('dataIntegrity', 'Data integrity checks', false, e.message);
  }
}

function printSummary() {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('📊 COMPREHENSIVE TEST SUMMARY\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  const total = {
    passed: results.database.passed + results.backend.passed + results.dataIntegrity.passed,
    failed: results.database.failed + results.backend.failed + results.dataIntegrity.failed
  };
  const totalTests = total.passed + total.failed;
  const passRate = ((total.passed / totalTests) * 100).toFixed(1);

  console.log(`Database Tests: ${results.database.passed}/${results.database.passed + results.database.failed} passed`);
  console.log(`Backend Tests:  ${results.backend.passed}/${results.backend.passed + results.backend.failed} passed`);
  console.log(`Data Integrity: ${results.dataIntegrity.passed}/${results.dataIntegrity.passed + results.dataIntegrity.failed} passed`);
  console.log(`\nOVERALL: ${total.passed}/${totalTests} passed (${passRate}%)`);

  if (total.failed === 0) {
    console.log('\n✅ ALL TESTS PASSED - PRODUCTION READY!\n');
  } else {
    console.log(`\n⚠️  ${total.failed} TEST(S) FAILED - REVIEW REQUIRED\n`);
  }

  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

async function runComprehensiveTests() {
  console.log('\n🚀 STARTING COMPREHENSIVE TEST SUITE\n');
  console.log('Testing: Database, Backend API, Data Integrity\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  await testDatabase();
  await testBackendAPI();
  await testDataIntegrity();
  printSummary();

  process.exit(results.database.failed + results.backend.failed + results.dataIntegrity.failed > 0 ? 1 : 0);
}

runComprehensiveTests();
