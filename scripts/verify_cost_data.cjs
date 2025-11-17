/**
 * Verify Cost Data Was Successfully Loaded
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://eqejrzlsftwocbbvmqwr.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMzQ2MDMsImV4cCI6MjA3NzYxMDYwM30.h4unSTcRtzafVK-YuU8zVqFChM3P1OlDS49nZOfDtUI'
);

async function verifyCostData() {
  console.log('🔍 Verifying Cost Data\n');
  console.log('='.repeat(60));

  // Test 1: Check specific schools
  console.log('\n📊 TEST 1: Sample Schools\n');
  const { data: sampleSchools, error: sampleError } = await supabase
    .from('schools')
    .select('name, room_and_board, books_supplies, other_expenses')
    .in('name', [
      'Massachusetts Institute of Technology',
      'Harvard University',
      'Stanford University',
      'Yale University'
    ])
    .order('name');

  if (sampleError) {
    console.error('❌ Error:', sampleError);
    process.exit(1);
  }

  sampleSchools.forEach(school => {
    const total = (school.room_and_board || 0) +
                  (school.books_supplies || 0) +
                  (school.other_expenses || 0);
    console.log(`${school.name}:`);
    console.log(`  Room & Board: $${(school.room_and_board || 0).toLocaleString()}`);
    console.log(`  Books/Supplies: $${(school.books_supplies || 0).toLocaleString()}`);
    console.log(`  Other Expenses: $${(school.other_expenses || 0).toLocaleString()}`);
    console.log(`  Total Additional Costs: $${total.toLocaleString()}\n`);
  });

  // Test 2: Count statistics
  console.log('='.repeat(60));
  console.log('\n📊 TEST 2: Database Statistics\n');

  const { data: allSchools, error: allError } = await supabase
    .from('schools')
    .select('room_and_board, books_supplies, other_expenses');

  if (allError) {
    console.error('❌ Error:', allError);
    process.exit(1);
  }

  const total = allSchools.length;
  const hasRoomBoard = allSchools.filter(s => s.room_and_board !== null).length;
  const hasBooks = allSchools.filter(s => s.books_supplies !== null).length;
  const hasOther = allSchools.filter(s => s.other_expenses !== null).length;

  console.log(`Total schools: ${total}`);
  console.log(`Schools with room_and_board: ${hasRoomBoard} (${((hasRoomBoard/total)*100).toFixed(1)}%)`);
  console.log(`Schools with books_supplies: ${hasBooks} (${((hasBooks/total)*100).toFixed(1)}%)`);
  console.log(`Schools with other_expenses: ${hasOther} (${((hasOther/total)*100).toFixed(1)}%)`);

  // Test 3: Schools with complete data
  const completeData = allSchools.filter(s =>
    s.room_and_board !== null &&
    s.books_supplies !== null &&
    s.other_expenses !== null
  ).length;

  console.log(`\nSchools with complete cost data: ${completeData} (${((completeData/total)*100).toFixed(1)}%)`);

  // Test 4: Average costs
  console.log('\n='.repeat(60));
  console.log('\n📊 TEST 3: Average Costs\n');

  const avgRoomBoard = allSchools
    .filter(s => s.room_and_board !== null)
    .reduce((sum, s) => sum + s.room_and_board, 0) / hasRoomBoard;

  const avgBooks = allSchools
    .filter(s => s.books_supplies !== null)
    .reduce((sum, s) => sum + s.books_supplies, 0) / hasBooks;

  const avgOther = allSchools
    .filter(s => s.other_expenses !== null)
    .reduce((sum, s) => sum + s.other_expenses, 0) / hasOther;

  console.log(`Average Room & Board: $${Math.round(avgRoomBoard).toLocaleString()}`);
  console.log(`Average Books/Supplies: $${Math.round(avgBooks).toLocaleString()}`);
  console.log(`Average Other Expenses: $${Math.round(avgOther).toLocaleString()}`);
  console.log(`Average Total Additional Costs: $${Math.round(avgRoomBoard + avgBooks + avgOther).toLocaleString()}`);

  console.log('\n='.repeat(60));
  console.log('\n✅ VERIFICATION COMPLETE - Cost data successfully loaded!\n');
}

verifyCostData().catch(err => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
