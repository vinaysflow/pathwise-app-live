/**
 * Test Cost Display After Fix
 *
 * Verify that cost enrichment now works correctly for fixed applications
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://eqejrzlsftwocbbvmqwr.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMzQ2MDMsImV4cCI6MjA3NzYxMDYwM30.h4unSTcRtzafVK-YuU8zVqFChM3P1OlDS49nZOfDtUI'
);

async function testCostDisplay() {
  console.log('🧪 TESTING COST DISPLAY AFTER FIX\n');
  console.log('='.repeat(60));

  // Step 1: Get Stanford application (should be fixed now)
  console.log('\n📊 STEP 1: Fetch Stanford Application\n');

  const { data: apps, error: appError } = await supabase
    .from('user_applications')
    .select('id, school_id, school_name')
    .eq('school_name', 'Stanford University')
    .limit(1);

  if (appError || !apps || apps.length === 0) {
    console.log('❌ No Stanford application found');
    return;
  }

  const app = apps[0];
  console.log(`Application: ${app.school_name}`);
  console.log(`  App ID: ${app.id}`);
  console.log(`  School ID: ${app.school_id}`);
  console.log(`  School ID Format: ${app.school_id.startsWith('school-') ? '✅ Valid' : '❌ Invalid'}`);

  // Step 2: Fetch school data using the school_id
  console.log('\n' + '='.repeat(60));
  console.log('\n📊 STEP 2: Fetch School Data (Simulating Enrichment)\n');

  const { data: school, error: schoolError } = await supabase
    .from('schools')
    .select(`
      id, name, state,
      tuition_in_state, tuition_out_of_state,
      room_and_board, books_supplies, other_expenses
    `)
    .eq('id', app.school_id)
    .single();

  if (schoolError) {
    console.error(`❌ Error fetching school: ${schoolError.message}`);
    console.log(`   This means enrichment will fail!`);
    return;
  }

  console.log(`✅ School found: ${school.name}`);
  console.log(`   State: ${school.state}`);
  console.log('');
  console.log('💰 COST DATA:');
  console.log(`   Tuition (In-State): ${school.tuition_in_state !== null ? `$${school.tuition_in_state.toLocaleString()}` : 'NULL'}`);
  console.log(`   Tuition (Out-of-State): ${school.tuition_out_of_state !== null ? `$${school.tuition_out_of_state.toLocaleString()}` : 'NULL'}`);
  console.log(`   Room & Board: ${school.room_and_board !== null ? `$${school.room_and_board.toLocaleString()}` : 'NULL'}`);
  console.log(`   Books & Supplies: ${school.books_supplies !== null ? `$${school.books_supplies.toLocaleString()}` : 'NULL'}`);
  console.log(`   Other Expenses: ${school.other_expenses !== null ? `$${school.other_expenses.toLocaleString()}` : 'NULL'}`);

  // Step 3: Calculate total COA
  const tuition = school.tuition_out_of_state; // Using out-of-state for now
  const hasAllCosts = tuition !== null &&
                      school.room_and_board !== null &&
                      school.books_supplies !== null &&
                      school.other_expenses !== null;

  console.log('');
  console.log('📊 COST CALCULATION:');
  if (hasAllCosts) {
    const totalCOA = tuition + school.room_and_board + school.books_supplies + school.other_expenses;
    console.log(`   ✅ Total Cost of Attendance: $${totalCOA.toLocaleString()}`);
    console.log('');
    console.log('   Breakdown:');
    console.log(`     Tuition:         $${tuition.toLocaleString()}`);
    console.log(`     Room & Board:    $${school.room_and_board.toLocaleString()}`);
    console.log(`     Books:           $${school.books_supplies.toLocaleString()}`);
    console.log(`     Other:           $${school.other_expenses.toLocaleString()}`);
    console.log(`     ─────────────────────────`);
    console.log(`     TOTAL:           $${totalCOA.toLocaleString()}`);
  } else {
    console.log(`   ⚠️  Incomplete cost data`);
    console.log(`   Missing: ${[
      tuition === null && 'Tuition',
      school.room_and_board === null && 'Room & Board',
      school.books_supplies === null && 'Books',
      school.other_expenses === null && 'Other'
    ].filter(Boolean).join(', ')}`);
  }

  console.log('\n' + '='.repeat(60));
  console.log('\n✅ TEST COMPLETE\n');

  if (hasAllCosts) {
    console.log('🎉 SUCCESS! Cost display will show correctly in the UI.');
  } else {
    console.log('⚠️  Cost display will show "Cost data unavailable" or partial costs.');
  }
}

testCostDisplay().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
