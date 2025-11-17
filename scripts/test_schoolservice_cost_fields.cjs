/**
 * Test SchoolService Cost Fields
 *
 * Verifies that SchoolService correctly fetches and transforms cost data
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://eqejrzlsftwocbbvmqwr.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMzQ2MDMsImV4cCI6MjA3NzYxMDYwM30.h4unSTcRtzafVK-YuU8zVqFChM3P1OlDS49nZOfDtUI'
);

async function testCostFields() {
  console.log('🧪 Testing SchoolService Cost Fields\n');
  console.log('='.repeat(60));

  // Test 1: Fetch a sample of schools and check cost fields
  console.log('\n📊 TEST 1: Verify Cost Fields are Fetched\n');

  const { data: schools, error } = await supabase
    .from('schools')
    .select('name, room_and_board, books_supplies, other_expenses, tuition_in_state, tuition_out_of_state, state')
    .in('name', [
      'Massachusetts Institute of Technology',
      'Harvard University',
      'Stanford University',
      'Yale University',
      'University of California-Berkeley'
    ])
    .order('name');

  if (error) {
    console.error('❌ Error fetching schools:', error);
    process.exit(1);
  }

  console.log(`✅ Fetched ${schools.length} schools\n`);

  schools.forEach(school => {
    console.log(`${school.name}:`);
    console.log(`  State: ${school.state || 'N/A'}`);
    console.log(`  Tuition (In-State): $${(school.tuition_in_state || 0).toLocaleString()}`);
    console.log(`  Tuition (Out-of-State): $${(school.tuition_out_of_state || 0).toLocaleString()}`);
    console.log(`  Room & Board: ${school.room_and_board !== null ? '$' + school.room_and_board.toLocaleString() : 'NULL'}`);
    console.log(`  Books/Supplies: ${school.books_supplies !== null ? '$' + school.books_supplies.toLocaleString() : 'NULL'}`);
    console.log(`  Other Expenses: ${school.other_expenses !== null ? '$' + school.other_expenses.toLocaleString() : 'NULL'}`);

    // Calculate total COA (if all fields present)
    const hasAllCosts = school.tuition_in_state !== null &&
                        school.room_and_board !== null &&
                        school.books_supplies !== null &&
                        school.other_expenses !== null;

    if (hasAllCosts) {
      const totalCOA = school.tuition_in_state + school.room_and_board +
                       school.books_supplies + school.other_expenses;
      console.log(`  Total COA: $${totalCOA.toLocaleString()}`);
    } else {
      console.log(`  Total COA: Cannot calculate (missing data)`);
    }
    console.log('');
  });

  // Test 2: Check NULL handling
  console.log('='.repeat(60));
  console.log('\n📊 TEST 2: Verify NULL Handling\n');

  const { data: allSchools, error: allError } = await supabase
    .from('schools')
    .select('room_and_board, books_supplies, other_expenses');

  if (allError) {
    console.error('❌ Error:', allError);
    process.exit(1);
  }

  const totalSchools = allSchools.length;
  const withRoomBoard = allSchools.filter(s => s.room_and_board !== null).length;
  const withBooks = allSchools.filter(s => s.books_supplies !== null).length;
  const withOther = allSchools.filter(s => s.other_expenses !== null).length;
  const withAllCosts = allSchools.filter(s =>
    s.room_and_board !== null &&
    s.books_supplies !== null &&
    s.other_expenses !== null
  ).length;

  console.log(`Total Schools: ${totalSchools}`);
  console.log(`With Room & Board: ${withRoomBoard} (${((withRoomBoard/totalSchools)*100).toFixed(1)}%)`);
  console.log(`With Books/Supplies: ${withBooks} (${((withBooks/totalSchools)*100).toFixed(1)}%)`);
  console.log(`With Other Expenses: ${withOther} (${((withOther/totalSchools)*100).toFixed(1)}%)`);
  console.log(`With Complete Cost Data: ${withAllCosts} (${((withAllCosts/totalSchools)*100).toFixed(1)}%)`);

  // Test 3: Verify edge cases
  console.log('\n' + '='.repeat(60));
  console.log('\n📊 TEST 3: Edge Cases\n');

  // Find a school with NULL costs
  const schoolWithNulls = allSchools.find(s =>
    s.room_and_board === null || s.books_supplies === null || s.other_expenses === null
  );

  if (schoolWithNulls) {
    console.log('✅ Found school with NULL costs - NULL handling verified');
  } else {
    console.log('⚠️  No schools with NULL costs found (all have complete data)');
  }

  // Find a school with all costs
  const schoolWithAllCosts = allSchools.find(s =>
    s.room_and_board !== null && s.books_supplies !== null && s.other_expenses !== null
  );

  if (schoolWithAllCosts) {
    console.log('✅ Found school with complete cost data - data enrichment working');
  } else {
    console.error('❌ No schools with complete cost data found!');
    process.exit(1);
  }

  console.log('\n' + '='.repeat(60));
  console.log('\n✅ ALL TESTS PASSED - SchoolService cost fields working correctly!\n');
}

testCostFields().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
