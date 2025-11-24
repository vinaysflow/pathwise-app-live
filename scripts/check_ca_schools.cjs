#!/usr/bin/env node
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://ddrvxtyhgrvwdkfrqzwk.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRkcnZ4dHloZ3J2d2RrZnJxendrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzA1OTc4MzYsImV4cCI6MjA0NjE3MzgzNn0.gZc2okTre1l0Di5KNfwe9rZ9ucNJ-q8LH0bjuY4csic'
);

async function checkCASchools() {
  console.log('🔍 Checking CA schools in database...\n');

  // Get all schools
  const { data: allSchools, error: allError } = await supabase
    .from('schools')
    .select('name, state, state_code');

  if (allError) {
    console.error('❌ Error fetching all schools:', allError);
    process.exit(1);
  }

  console.log(`Total schools in database: ${allSchools.length}\n`);

  // Check CA schools with different variations
  const caByState = allSchools.filter(s => s.state === 'CA');
  const caByStateCode = allSchools.filter(s => s.state_code === 'CA');
  const caByStateName = allSchools.filter(s =>
    s.state === 'California' ||
    s.state === 'CALIFORNIA' ||
    s.state === 'california'
  );

  console.log('CA Schools (by state === "CA"):', caByState.length);
  console.log('CA Schools (by state_code === "CA"):', caByStateCode.length);
  console.log('CA Schools (by state name):', caByStateName.length);
  console.log('');

  // Show sample of state field values
  const stateValues = {};
  allSchools.forEach(s => {
    const stateVal = s.state || 'NULL';
    stateValues[stateVal] = (stateValues[stateVal] || 0) + 1;
  });

  console.log('State field distribution (top 20):');
  Object.entries(stateValues)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .forEach(([state, count]) => {
      console.log(`  ${state}: ${count} schools`);
    });

  console.log('');

  // Show sample CA schools
  if (caByState.length > 0) {
    console.log('Sample CA schools (first 10):');
    caByState.slice(0, 10).forEach(s => {
      console.log(`  - ${s.name}`);
    });
  } else if (caByStateCode.length > 0) {
    console.log('Sample CA schools by state_code (first 10):');
    caByStateCode.slice(0, 10).forEach(s => {
      console.log(`  - ${s.name} (state_code: ${s.state_code}, state: ${s.state})`);
    });
  } else {
    console.log('❌ NO CA SCHOOLS FOUND!');
    console.log('');
    console.log('This is the root cause of your issue.');
    console.log('The database does not have CA schools, or the state field is not populated correctly.');
  }

  process.exit(0);
}

checkCASchools().catch(err => {
  console.error('❌ Error:', err);
  process.exit(1);
});
