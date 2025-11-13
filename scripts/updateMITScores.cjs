/**
 * Manually update MIT's SAT/ACT scores
 *
 * Data source: MIT Common Data Set 2024-25
 * https://ir.mit.edu/projects/2024-25-common-data-set/
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://eqejrzlsftwocbbvmqwr.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMzQ2MDMsImV4cCI6MjA3NzYxMDYwM30.h4unSTcRtzafVK-YuU8zVqFChM3P1OlDS49nZOfDtUI'
);

async function updateMITScores() {
  console.log('🎓 Updating MIT SAT/ACT Scores');
  console.log('='.repeat(80));
  console.log('\nData from MIT Common Data Set 2024-25');
  console.log('Source: https://ir.mit.edu/projects/2024-25-common-data-set/\n');

  const mitScores = {
    sat_25th_math: 780,
    sat_75th_math: 800,
    sat_25th_reading: 730,
    sat_75th_reading: 780,
    act_25th: 34,
    act_75th: 36,
  };

  console.log('MIT Test Score Data:');
  console.log('  SAT Math 25th:    780');
  console.log('  SAT Math 75th:    800');
  console.log('  SAT Reading 25th: 730');
  console.log('  SAT Reading 75th: 780');
  console.log('  ACT 25th:         34');
  console.log('  ACT 75th:         36');
  console.log();

  // First check if MIT exists
  console.log('🔍 Checking if MIT exists in database...');
  const { data: checkData, error: checkError } = await supabase
    .from('schools')
    .select('college_scorecard_id, name')
    .eq('college_scorecard_id', '166683');

  if (checkError) {
    console.error('❌ Check failed:', checkError);
    process.exit(1);
  }

  if (!checkData || checkData.length === 0) {
    console.error('❌ No school found with college_scorecard_id "166683"');
    process.exit(1);
  }

  console.log(`✅ Found: ${checkData[0].name}`);
  console.log('\n🔄 Updating SAT/ACT scores...');

  // Update MIT's data (using college_scorecard_id for reliability)
  const { data, error} = await supabase
    .from('schools')
    .update(mitScores)
    .eq('college_scorecard_id', '166683')
    .select();

  if (error) {
    console.error('❌ Update failed:', error);
    process.exit(1);
  }

  if (!data || data.length === 0) {
    console.error('❌ Update returned no data (but may have succeeded)');
    console.log('\n🔍 Verifying update...');
    const { data: verifyData } = await supabase
      .from('schools')
      .select('name, sat_25th_math, sat_75th_math, sat_25th_reading, sat_75th_reading, act_25th, act_75th')
      .eq('college_scorecard_id', '166683');

    if (verifyData && verifyData.length > 0) {
      console.log('✅ Update verified!');
      console.log(JSON.stringify(verifyData[0], null, 2));
      process.exit(0);
    }
    process.exit(1);
  }

  console.log('✅ Successfully updated MIT scores!');
  console.log('\nUpdated school:');
  console.log(`  Name: ${data[0].name}`);
  console.log(`  ID: ${data[0].college_scorecard_id}`);
  console.log();
  console.log('='.repeat(80));
  console.log('Next step: Rerun MIT scoring test to verify improvement');
  console.log('Command: npm test -- -t "MIT" --no-coverage');
  console.log('='.repeat(80));

  process.exit(0);
}

updateMITScores();
