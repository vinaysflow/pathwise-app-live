/**
 * Check public school pricing differences
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://eqejrzlsftwocbbvmqwr.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMzQ2MDMsImV4cCI6MjA3NzYxMDYwM30.h4unSTcRtzafVK-YuU8zVqFChM3P1OlDS49nZOfDtUI'
);

async function checkData() {
  const { data: allSchools } = await supabase
    .from('schools')
    .select('name, type, state_code, tuition_in_state, tuition_out_of_state, avg_net_price');

  const publicSchools = allSchools.filter(s => s.type && s.type.toLowerCase() === 'public');
  const publicWithTuition = publicSchools.filter(s => s.tuition_in_state != null && s.tuition_out_of_state != null);

  console.log(`Total schools: ${allSchools.length}`);
  console.log(`Public schools: ${publicSchools.length}`);
  console.log(`Public schools with tuition data: ${publicWithTuition.length}\n`);

  if (publicWithTuition.length > 0) {
    console.log('🏫 PUBLIC SCHOOLS - In-State vs Out-of-State Pricing:\n');
    publicWithTuition.slice(0, 5).forEach(s => {
      const inState = s.tuition_in_state;
      const outState = s.tuition_out_of_state;
      const diff = outState - inState;
      const pctDiff = ((outState / inState - 1) * 100).toFixed(0);
      console.log(`${s.name} (${s.state_code}):`);
      console.log(`  In-state:     $${inState.toLocaleString()}`);
      console.log(`  Out-of-state: $${outState.toLocaleString()} (+$${diff.toLocaleString()}, +${pctDiff}%)`);
      console.log(`  Avg net:      $${s.avg_net_price?.toLocaleString() ?? 'NULL'}`);
      console.log();
    });
  } else {
    console.log('ℹ️  No public schools found with tuition_in_state/tuition_out_of_state data\n');
  }

  // Check overall coverage
  const withTuitionInState = allSchools.filter(s => s.tuition_in_state != null).length;
  const withTuitionOutState = allSchools.filter(s => s.tuition_out_of_state != null).length;
  const withAvgNet = allSchools.filter(s => s.avg_net_price != null).length;

  console.log(`\nOverall coverage:`);
  console.log(`  tuition_in_state: ${withTuitionInState}/${allSchools.length} (${((withTuitionInState/allSchools.length)*100).toFixed(1)}%)`);
  console.log(`  tuition_out_of_state: ${withTuitionOutState}/${allSchools.length} (${((withTuitionOutState/allSchools.length)*100).toFixed(1)}%)`);
  console.log(`  avg_net_price: ${withAvgNet}/${allSchools.length} (${((withAvgNet/allSchools.length)*100).toFixed(1)}%)`);

  process.exit(0);
}

checkData();
