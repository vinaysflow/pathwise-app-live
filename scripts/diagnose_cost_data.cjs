/**
 * Diagnose Cost Data Flow
 *
 * Check what data actually exists at each step
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://eqejrzlsftwocbbvmqwr.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMzQ2MDMsImV4cCI6MjA3NzYxMDYwM30.h4unSTcRtzafVK-YuU8zVqFChM3P1OlDS49nZOfDtUI'
);

async function diagnose() {
  console.log('🔍 DIAGNOSING COST DATA FLOW\n');
  console.log('='.repeat(60));

  // Step 1: Check what's in schools table
  console.log('\n📊 STEP 1: Check Schools Table\n');

  const { data: schools, error: schoolError } = await supabase
    .from('schools')
    .select('id, name, tuition_in_state, tuition_out_of_state, room_and_board, books_supplies, other_expenses, state')
    .in('name', ['Massachusetts Institute of Technology', 'Stanford University'])
    .limit(2);

  if (schoolError) {
    console.error('❌ Error fetching schools:', schoolError);
    process.exit(1);
  }

  schools.forEach(school => {
    console.log(`School: ${school.name}`);
    console.log(`  ID: ${school.id}`);
    console.log(`  Type of ID: ${typeof school.id}`);
    console.log(`  Tuition In-State: ${school.tuition_in_state} (type: ${typeof school.tuition_in_state})`);
    console.log(`  Tuition Out-of-State: ${school.tuition_out_of_state} (type: ${typeof school.tuition_out_of_state})`);
    console.log(`  Room & Board: ${school.room_and_board} (type: ${typeof school.room_and_board})`);
    console.log(`  Books: ${school.books_supplies} (type: ${typeof school.books_supplies})`);
    console.log(`  Other: ${school.other_expenses} (type: ${typeof school.other_expenses})`);
    console.log(`  State: ${school.state}`);
    console.log('');
  });

  // Step 2: Check what's in user_applications
  console.log('='.repeat(60));
  console.log('\n📊 STEP 2: Check User Applications\n');

  const { data: apps, error: appError } = await supabase
    .from('user_applications')
    .select('id, school_id, school_name')
    .limit(1);

  if (appError || !apps || apps.length === 0) {
    console.log('⚠️  No applications in database');
  } else {
    const app = apps[0];
    console.log(`Application: ${app.school_name}`);
    console.log(`  App ID: ${app.id}`);
    console.log(`  School ID: ${app.school_id} (type: ${typeof app.school_id})`);
    console.log('');

    // Step 3: Try to fetch school for this app
    console.log('='.repeat(60));
    console.log('\n📊 STEP 3: Fetch School for Application\n');

    const { data: school, error: schoolFetchError } = await supabase
      .from('schools')
      .select('*')
      .eq('id', app.school_id)
      .single();

    if (schoolFetchError) {
      console.error('❌ Error fetching school:', schoolFetchError);
      console.log(`   School ID from app: ${app.school_id}`);
      console.log(`   Type: ${typeof app.school_id}`);
    } else if (school) {
      console.log(`✅ Found school: ${school.name}`);
      console.log(`   Tuition In: ${school.tuition_in_state}`);
      console.log(`   Room & Board: ${school.room_and_board}`);
      console.log(`   Books: ${school.books_supplies}`);
      console.log(`   Other: ${school.other_expenses}`);
    } else {
      console.log('❌ No school found');
    }
  }

  // Step 4: Check localStorage structure (simulated)
  console.log('\n' + '='.repeat(60));
  console.log('\n📊 STEP 4: Guest Mode Storage Structure\n');

  console.log('Expected structure in localStorage:');
  console.log(JSON.stringify({
    id: 'app-123',
    school_id: 'school-uuid',
    school_name: 'MIT',
    status: 'not_started',
    school: {
      tuition_in_state: 60156,
      tuition_out_of_state: 60156,
      room_and_board: 19390,
      books_supplies: 880,
      other_expenses: 2304,
      state: 'MA'
    }
  }, null, 2));

  console.log('\n' + '='.repeat(60));
  console.log('\n✅ DIAGNOSIS COMPLETE\n');
}

diagnose().catch(err => {
  console.error('❌ Diagnosis failed:', err);
  process.exit(1);
});
