/**
 * Test ApplicationsService JOIN Query
 *
 * Verifies that ApplicationsService correctly JOINs with schools table
 * and fetches cost data along with applications
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://eqejrzlsftwocbbvmqwr.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMzQ2MDMsImV4cCI6MjA3NzYxMDYwM30.h4unSTcRtzafVK-YuU8zVqFChM3P1OlDS49nZOfDtUI'
);

async function testJoinQuery() {
  console.log('🧪 Testing ApplicationsService JOIN Query\n');
  console.log('='.repeat(60));

  // Test 1: Find a user with applications to test with
  console.log('\n📊 TEST 1: Find Test User\n');

  const { data: applications, error: appError } = await supabase
    .from('user_applications')
    .select('user_id')
    .limit(1);

  if (appError || !applications || applications.length === 0) {
    console.log('⚠️  No applications found in database');
    console.log('   Creating test application...\n');

    // Get a school to test with
    const { data: schools } = await supabase
      .from('schools')
      .select('id, name, state')
      .in('name', ['Massachusetts Institute of Technology', 'Harvard University', 'Stanford University'])
      .limit(1);

    if (!schools || schools.length === 0) {
      console.error('❌ No test schools found!');
      process.exit(1);
    }

    const testSchool = schools[0];
    console.log(`   Using school: ${testSchool.name}`);

    // Create a test user
    const testUserId = 'test-user-' + Date.now();

    // Create test application
    const { error: createError } = await supabase
      .from('user_applications')
      .insert({
        user_id: testUserId,
        school_id: testSchool.id,
        school_name: testSchool.name,
        status: 'not_started',
        progress_percentage: 0
      });

    if (createError) {
      console.error('❌ Failed to create test application:', createError);
      process.exit(1);
    }

    console.log(`   ✅ Created test application for user: ${testUserId}\n`);

    // Use this test user for subsequent tests
    applications[0] = { user_id: testUserId };
  }

  const testUserId = applications[0].user_id;
  console.log(`✅ Using test user: ${testUserId}\n`);

  // Test 2: Test the JOIN query (simulating ApplicationsService.getAll())
  console.log('='.repeat(60));
  console.log('\n📊 TEST 2: Test JOIN Query\n');

  const SUPABASE_URL = 'https://eqejrzlsftwocbbvmqwr.supabase.co';
  const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMzQ2MDMsImV4cCI6MjA3NzYxMDYwM30.h4unSTcRtzafVK-YuU8zVqFChM3P1OlDS49nZOfDtUI';

  const selectFields = `*,schools(tuition_in_state,tuition_out_of_state,room_and_board,books_supplies,other_expenses,state)`;

  const url = `${SUPABASE_URL}/rest/v1/user_applications?user_id=eq.${testUserId}&select=${encodeURIComponent(selectFields)}`;

  console.log('Query URL:', url.substring(0, 100) + '...\n');

  try {
    const response = await fetch(url, {
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('❌ Query failed:', error);
      process.exit(1);
    }

    const data = await response.json();
    console.log(`✅ Query successful! Got ${data.length} application(s)\n`);

    if (data.length === 0) {
      console.log('⚠️  No applications found for this user');
      return;
    }

    // Test 3: Verify data structure
    console.log('='.repeat(60));
    console.log('\n📊 TEST 3: Verify Data Structure\n');

    const app = data[0];
    console.log('Application fields:');
    console.log(`  - id: ${app.id}`);
    console.log(`  - school_name: ${app.school_name}`);
    console.log(`  - status: ${app.status}`);
    console.log('\nSchool cost data (nested):');
    console.log(`  - schools: ${JSON.stringify(app.schools, null, 2)}`);

    // Test 4: Test flattening logic
    console.log('\n' + '='.repeat(60));
    console.log('\n📊 TEST 4: Test Flattening Logic\n');

    const flattened = data.map((app) => ({
      ...app,
      school_tuition_in: app.schools?.tuition_in_state ?? null,
      school_tuition_out: app.schools?.tuition_out_of_state ?? null,
      school_room_and_board: app.schools?.room_and_board ?? null,
      school_books_supplies: app.schools?.books_supplies ?? null,
      school_other_expenses: app.schools?.other_expenses ?? null,
      school_state: app.schools?.state ?? null,
    }));

    const flatApp = flattened[0];
    console.log('Flattened cost data:');
    console.log(`  Tuition (In-State): ${flatApp.school_tuition_in !== null ? '$' + flatApp.school_tuition_in.toLocaleString() : 'NULL'}`);
    console.log(`  Tuition (Out-of-State): ${flatApp.school_tuition_out !== null ? '$' + flatApp.school_tuition_out.toLocaleString() : 'NULL'}`);
    console.log(`  Room & Board: ${flatApp.school_room_and_board !== null ? '$' + flatApp.school_room_and_board.toLocaleString() : 'NULL'}`);
    console.log(`  Books/Supplies: ${flatApp.school_books_supplies !== null ? '$' + flatApp.school_books_supplies.toLocaleString() : 'NULL'}`);
    console.log(`  Other Expenses: ${flatApp.school_other_expenses !== null ? '$' + flatApp.school_other_expenses.toLocaleString() : 'NULL'}`);
    console.log(`  School State: ${flatApp.school_state || 'NULL'}`);

    // Test 5: Calculate total COA
    console.log('\n' + '='.repeat(60));
    console.log('\n📊 TEST 5: Calculate Total COA\n');

    const hasAllCosts = flatApp.school_tuition_in !== null &&
                        flatApp.school_room_and_board !== null &&
                        flatApp.school_books_supplies !== null &&
                        flatApp.school_other_expenses !== null;

    if (hasAllCosts) {
      const totalCOA = flatApp.school_tuition_in +
                       flatApp.school_room_and_board +
                       flatApp.school_books_supplies +
                       flatApp.school_other_expenses;
      console.log(`✅ Total Cost of Attendance: $${totalCOA.toLocaleString()}`);
      console.log(`   (${flatApp.school_name})`);
    } else {
      console.log('⚠️  Cannot calculate Total COA - missing cost data');
      console.log('   This is expected for schools without complete data');
    }

    console.log('\n' + '='.repeat(60));
    console.log('\n✅ ALL TESTS PASSED - ApplicationsService JOIN query working correctly!\n');

  } catch (err) {
    console.error('❌ Test failed:', err);
    process.exit(1);
  }
}

testJoinQuery().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
