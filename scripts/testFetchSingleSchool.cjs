/**
 * TEST - Fetch data for ONE school to verify the script works
 */

const { createClient } = require('@supabase/supabase-js');
const https = require('https');

const SCORECARD_API_KEY = 'rjmPpIX71lrAy3EUF9Fif9b4zL0M13JaojHT3lWu';
const SCORECARD_BASE_URL = 'https://api.data.gov/ed/collegescorecard/v1/schools.json';

const supabase = createClient(
  'https://eqejrzlsftwocbbvmqwr.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMzQ2MDMsImV4cCI6MjA3NzYxMDYwM30.h4unSTcRtzafVK-YuU8zVqFChM3P1OlDS49nZOfDtUI'
);

async function testFetch() {
  console.log('🧪 TEST: Fetch SAT/GPA data for ONE school\n');
  console.log('='.repeat(80));

  // Get Caltech (we know it exists from verification)
  const { data: schools } = await supabase
    .from('schools')
    .select('college_scorecard_id, name, sat_25th_math, sat_75th_math')
    .ilike('name', '%California Institute%')
    .limit(1);

  if (!schools || schools.length === 0) {
    console.log('❌ School not found');
    process.exit(1);
  }

  const school = schools[0];
  console.log(`Found: ${school.name}`);
  console.log(`College Scorecard ID: ${school.college_scorecard_id}`);
  console.log(`Current SAT Math 25th: ${school.sat_25th_math ?? 'NULL'}`);
  console.log(`Current SAT Math 75th: ${school.sat_75th_math ?? 'NULL'}\n`);

  // Fetch from College Scorecard
  console.log('📡 Fetching from College Scorecard API...');
  const fields = [
    'latest.admissions.sat_scores.25th_percentile.math',
    'latest.admissions.sat_scores.75th_percentile.math',
    'latest.admissions.sat_scores.25th_percentile.critical_reading',
    'latest.admissions.sat_scores.75th_percentile.critical_reading',
    'latest.admissions.act_scores.25th_percentile.cumulative',
    'latest.admissions.act_scores.75th_percentile.cumulative',
  ].join(',');

  const url = `${SCORECARD_BASE_URL}?api_key=${SCORECARD_API_KEY}&id=${school.college_scorecard_id}&fields=${fields}`;

  https.get(url, (res) => {
    let data = '';
    res.on('data', (chunk) => { data += chunk; });
    res.on('end', async () => {
      try {
        const json = JSON.parse(data);
        const apiData = json.results && json.results.length > 0 ? json.results[0] : null;

        if (!apiData) {
          console.log('❌ No data returned from API');
          process.exit(1);
        }

        console.log('\n📊 Data from College Scorecard:');
        console.log('─'.repeat(80));
        console.log(`SAT Math 25th: ${apiData.latest?.admissions?.sat_scores?.['25th_percentile']?.math ?? 'NULL'}`);
        console.log(`SAT Math 75th: ${apiData.latest?.admissions?.sat_scores?.['75th_percentile']?.math ?? 'NULL'}`);
        console.log(`SAT Reading 25th: ${apiData.latest?.admissions?.sat_scores?.['25th_percentile']?.critical_reading ?? 'NULL'}`);
        console.log(`SAT Reading 75th: ${apiData.latest?.admissions?.sat_scores?.['75th_percentile']?.critical_reading ?? 'NULL'}`);
        console.log(`ACT 25th: ${apiData.latest?.admissions?.act_scores?.['25th_percentile']?.cumulative ?? 'NULL'}`);
        console.log(`ACT 75th: ${apiData.latest?.admissions?.act_scores?.['75th_percentile']?.cumulative ?? 'NULL'}`);

        const satMath25 = apiData.latest?.admissions?.sat_scores?.['25th_percentile']?.math;
        const satMath75 = apiData.latest?.admissions?.sat_scores?.['75th_percentile']?.math;

        if (satMath25 && satMath75) {
          console.log('\n✅ Success! SAT data is available from College Scorecard');
          console.log('='.repeat(80));
          console.log('Ready to run full fetch script: node scripts/fetchCompleteSchoolData.cjs');
        } else {
          console.log('\n⚠️  Warning: SAT Math data not available for this school');
          console.log('   This is normal - not all schools report SAT scores to College Scorecard');
        }

        process.exit(0);
      } catch (err) {
        console.error('❌ Error parsing API response:', err);
        process.exit(1);
      }
    });
  }).on('error', (err) => {
    console.error('❌ HTTP error:', err);
    process.exit(1);
  });
}

testFetch();
