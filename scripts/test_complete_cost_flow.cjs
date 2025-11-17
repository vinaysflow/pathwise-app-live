/**
 * Complete Cost Flow Test
 *
 * Test the entire flow from database → enrichment → display
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://eqejrzlsftwocbbvmqwr.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMzQ2MDMsImV4cCI6MjA3NzYxMDYwM30.h4unSTcRtzafVK-YuU8zVqFChM3P1OlDS49nZOfDtUI'
);

// Simulate SchoolService.getById()
async function getSchoolById(schoolId) {
  const { data, error } = await supabase
    .from('schools')
    .select('*')
    .eq('id', schoolId)
    .single();

  if (error) throw error;

  return {
    id: data.id,
    name: data.name,
    state: data.state,
    tuition_in_state: data.tuition_in_state ?? null,
    tuition_out_of_state: data.tuition_out_of_state ?? null,
    room_and_board: data.room_and_board ?? null,
    books_supplies: data.books_supplies ?? null,
    other_expenses: data.other_expenses ?? null,
  };
}

// Simulate enrichApplicationWithCosts()
async function enrichApplicationWithCosts(application) {
  if (!application.school_id) {
    return { ...application, _cost_data_loaded: false };
  }

  try {
    const school = await getSchoolById(application.school_id);

    return {
      ...application,
      school_tuition_in: school.tuition_in_state ?? null,
      school_tuition_out: school.tuition_out_of_state ?? null,
      school_room_and_board: school.room_and_board ?? null,
      school_books_supplies: school.books_supplies ?? null,
      school_other_expenses: school.other_expenses ?? null,
      school_state: school.state ?? null,
      _cost_data_loaded: true,
    };
  } catch (error) {
    console.error(`   ❌ Enrichment failed for ${application.school_name}:`, error.message);
    return { ...application, _cost_data_loaded: false };
  }
}

// Simulate CostDisplay calculation
function calculateCostDisplay(enrichedApp) {
  const tuitionIn = enrichedApp.school_tuition_in;
  const tuitionOut = enrichedApp.school_tuition_out;
  const roomAndBoard = enrichedApp.school_room_and_board;
  const booksSupplies = enrichedApp.school_books_supplies;
  const otherExpenses = enrichedApp.school_other_expenses;

  // Convert to numbers
  const tuitionInNum = tuitionIn !== null && tuitionIn !== undefined ? Number(tuitionIn) : null;
  const tuitionOutNum = tuitionOut !== null && tuitionOut !== undefined ? Number(tuitionOut) : null;
  const roomAndBoardNum = roomAndBoard !== null && roomAndBoard !== undefined ? Number(roomAndBoard) : null;
  const booksSuppliesNum = booksSupplies !== null && booksSupplies !== undefined ? Number(booksSupplies) : null;
  const otherExpensesNum = otherExpenses !== null && otherExpenses !== undefined ? Number(otherExpenses) : null;

  // Use out-of-state tuition (no user state provided)
  const tuition = tuitionOutNum;

  // Check if all costs are available
  const hasAllCosts = tuition !== null && !isNaN(tuition) &&
                      roomAndBoardNum !== null && !isNaN(roomAndBoardNum) &&
                      booksSuppliesNum !== null && !isNaN(booksSuppliesNum) &&
                      otherExpensesNum !== null && !isNaN(otherExpensesNum);

  const totalCOA = hasAllCosts
    ? tuition + roomAndBoardNum + booksSuppliesNum + otherExpensesNum
    : null;

  return {
    tuition,
    roomAndBoard: roomAndBoardNum,
    booksSupplies: booksSuppliesNum,
    otherExpenses: otherExpensesNum,
    totalCOA,
    hasAllCosts,
    displayText: hasAllCosts
      ? `$${totalCOA.toLocaleString()}`
      : 'Cost data unavailable'
  };
}

async function testCompleteFlow() {
  console.log('🧪 COMPLETE COST FLOW TEST\n');
  console.log('='.repeat(60));

  // Step 1: Get applications with valid school_id
  console.log('\n📊 STEP 1: Fetch Applications\n');

  const { data: apps, error: appError } = await supabase
    .from('user_applications')
    .select('id, school_id, school_name')
    .limit(5);

  if (appError) {
    console.error('❌ Error:', appError);
    process.exit(1);
  }

  console.log(`Found ${apps.length} applications\n`);

  // Step 2: Enrich each application
  console.log('='.repeat(60));
  console.log('\n📊 STEP 2: Enrich Applications\n');

  const enriched = [];
  for (const app of apps) {
    console.log(`${app.school_name}:`);
    console.log(`  School ID: ${app.school_id}`);
    console.log(`  Format: ${app.school_id && app.school_id.startsWith('school-') ? '✅ Valid' : '❌ Invalid (NAME)'}`);

    const enrichedApp = await enrichApplicationWithCosts(app);
    enriched.push(enrichedApp);

    if (enrichedApp._cost_data_loaded) {
      console.log(`  ✅ Enriched successfully`);
    } else {
      console.log(`  ❌ Enrichment failed`);
    }
    console.log('');
  }

  // Step 3: Calculate display for each
  console.log('='.repeat(60));
  console.log('\n📊 STEP 3: Calculate Cost Display\n');

  let successCount = 0;
  let failureCount = 0;

  for (const app of enriched) {
    console.log(`${app.school_name}:`);

    const display = calculateCostDisplay(app);

    console.log(`  Tuition: ${display.tuition !== null ? `$${display.tuition.toLocaleString()}` : 'NULL'}`);
    console.log(`  Room & Board: ${display.roomAndBoard !== null ? `$${display.roomAndBoard.toLocaleString()}` : 'NULL'}`);
    console.log(`  Books: ${display.booksSupplies !== null ? `$${display.booksSupplies.toLocaleString()}` : 'NULL'}`);
    console.log(`  Other: ${display.otherExpenses !== null ? `$${display.otherExpenses.toLocaleString()}` : 'NULL'}`);
    console.log(`  ─────────────────`);
    console.log(`  Display: ${display.displayText}`);

    if (display.hasAllCosts) {
      console.log(`  Status: ✅ Will display correctly`);
      successCount++;
    } else {
      console.log(`  Status: ⚠️  Will show "unavailable" or partial`);
      failureCount++;
    }
    console.log('');
  }

  // Summary
  console.log('='.repeat(60));
  console.log('\n📊 SUMMARY\n');
  console.log(`Total applications tested: ${apps.length}`);
  console.log(`Will display correctly: ${successCount} ✅`);
  console.log(`Will show unavailable: ${failureCount} ⚠️`);
  console.log('');

  if (successCount > 0) {
    console.log('🎉 SUCCESS! At least some applications will show cost data.');
  } else {
    console.log('❌ FAILURE! No applications will show cost data.');
  }

  console.log('\n' + '='.repeat(60));
}

testCompleteFlow().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
