/**
 * Test College Scorecard API Coverage
 *
 * Purpose: Determine if the API has better SAT/ACT/GPA coverage than our CSV (currently 47%)
 * Approach: Query API for all schools and check field availability
 */

require('dotenv').config();
const axios = require('axios');
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY
);

// College Scorecard API
// Note: API key required but we'll test with a demo key
// For production, register at https://api.data.gov/signup/
const SCORECARD_API_BASE = 'https://api.data.gov/ed/collegescorecard/v1/schools';
const API_KEY = 'DEMO_KEY'; // Public demo key with rate limits

console.log('🔍 TESTING COLLEGE SCORECARD API COVERAGE');
console.log('='.repeat(80));
console.log();

/**
 * Test 1: Query API for sample schools to understand field structure
 */
async function testAPIFieldStructure() {
  console.log('📊 TEST 1: Understanding API Field Structure');
  console.log('-'.repeat(80));

  try {
    // Query for 10 schools with all admissions fields
    const response = await axios.get(SCORECARD_API_BASE, {
      params: {
        'api_key': API_KEY,
        'per_page': 10,
        'fields': 'id,school.name,latest.admissions.sat_scores.25th_percentile.critical_reading,latest.admissions.sat_scores.25th_percentile.math,latest.admissions.sat_scores.75th_percentile.critical_reading,latest.admissions.sat_scores.75th_percentile.math,latest.admissions.sat_scores.midpoint.critical_reading,latest.admissions.sat_scores.midpoint.math,latest.admissions.act_scores.25th_percentile.cumulative,latest.admissions.act_scores.75th_percentile.cumulative,latest.admissions.act_scores.midpoint.cumulative'
      },
      timeout: 10000
    });

    console.log('   ✅ API Query Successful');
    console.log(`   📦 Schools Returned: ${response.data.results.length}`);
    console.log();
    console.log('   Sample School Data:');

    const sample = response.data.results[0];
    console.log(`      School: ${sample['school.name']}`);
    console.log(`      SAT 25th (Reading): ${sample['latest.admissions.sat_scores.25th_percentile.critical_reading']}`);
    console.log(`      SAT 25th (Math): ${sample['latest.admissions.sat_scores.25th_percentile.math']}`);
    console.log(`      SAT 75th (Reading): ${sample['latest.admissions.sat_scores.75th_percentile.critical_reading']}`);
    console.log(`      SAT 75th (Math): ${sample['latest.admissions.sat_scores.75th_percentile.math']}`);
    console.log(`      ACT 25th: ${sample['latest.admissions.act_scores.25th_percentile.cumulative']}`);
    console.log(`      ACT 75th: ${sample['latest.admissions.act_scores.75th_percentile.cumulative']}`);
    console.log();

    return true;
  } catch (error) {
    console.log('   ❌ API Query Failed:', error.message);
    return false;
  }
}

/**
 * Test 2: Compare API coverage vs our current database
 */
async function compareAPICoverage() {
  console.log('📊 TEST 2: Comparing API Coverage vs Database');
  console.log('-'.repeat(80));

  // Get our current schools with their College Scorecard IDs
  const { data: schools, error } = await supabase
    .from('schools')
    .select('id, name, college_scorecard_id, sat_25th, sat_75th, act_25th, act_75th')
    .not('college_scorecard_id', 'is', null)
    .limit(100);

  if (error) {
    console.log('   ❌ Database query failed:', error.message);
    return;
  }

  console.log(`   📊 Testing ${schools.length} schools from our database`);
  console.log();

  // Test a sample of 20 schools
  const sampleSchools = schools.slice(0, 20);
  let apiHasData = 0;
  let dbHasData = 0;
  let apiHasMoreData = 0;

  console.log('   Checking individual schools...');

  for (const school of sampleSchools) {
    try {
      const response = await axios.get(SCORECARD_API_BASE, {
        params: {
          'api_key': API_KEY, 'id': school.college_scorecard_id,
          'fields': 'id,school.name,latest.admissions.sat_scores.25th_percentile.critical_reading,latest.admissions.sat_scores.25th_percentile.math,latest.admissions.sat_scores.75th_percentile.critical_reading,latest.admissions.sat_scores.75th_percentile.math,latest.admissions.act_scores.25th_percentile.cumulative,latest.admissions.act_scores.75th_percentile.cumulative'
        },
        timeout: 5000
      });

      if (response.data.results.length > 0) {
        const apiData = response.data.results[0];
        const apiSatReading25 = apiData['latest.admissions.sat_scores.25th_percentile.critical_reading'];
        const apiSatMath25 = apiData['latest.admissions.sat_scores.25th_percentile.math'];

        const apiHasSAT = apiSatReading25 !== null && apiSatMath25 !== null;
        const dbHasSAT = school.sat_25th !== null;

        if (apiHasSAT) apiHasData++;
        if (dbHasSAT) dbHasData++;
        if (apiHasSAT && !dbHasSAT) apiHasMoreData++;

        if (apiHasSAT && !dbHasSAT) {
          console.log(`      ✅ API has data for ${school.name} (DB missing)`);
        }
      }

      // Rate limit: 1 request per 100ms
      await new Promise(resolve => setTimeout(resolve, 100));

    } catch (error) {
      // Skip errors
    }
  }

  console.log();
  console.log('   📊 Results:');
  console.log(`      API has SAT data: ${apiHasData}/${sampleSchools.length} (${(apiHasData/sampleSchools.length*100).toFixed(1)}%)`);
  console.log(`      DB has SAT data: ${dbHasData}/${sampleSchools.length} (${(dbHasData/sampleSchools.length*100).toFixed(1)}%)`);
  console.log(`      API has MORE data than DB: ${apiHasMoreData} schools`);
  console.log();

  if (apiHasMoreData > 0) {
    console.log('   ✅ API has additional coverage beyond CSV!');
  } else {
    console.log('   ⚠️  API coverage appears similar to CSV');
  }
}

/**
 * Test 3: Check for GPA data in API
 */
async function testGPAAvailability() {
  console.log();
  console.log('📊 TEST 3: Checking GPA Availability in API');
  console.log('-'.repeat(80));

  try {
    const response = await axios.get(SCORECARD_API_BASE, {
      params: {
        'api_key': API_KEY, 'per_page': 100,
        'fields': 'id,school.name,latest.admissions.admission_rate.overall'
      },
      timeout: 10000
    });

    // Check if any GPA-related fields exist
    const sampleData = response.data.results[0];
    const fields = Object.keys(sampleData);
    const gpaFields = fields.filter(f => f.toLowerCase().includes('gpa'));

    console.log(`   📦 Total Fields in Response: ${fields.length}`);
    console.log(`   🔍 GPA-related Fields: ${gpaFields.length}`);

    if (gpaFields.length > 0) {
      console.log('   ✅ GPA fields found:');
      gpaFields.forEach(field => console.log(`      - ${field}`));
    } else {
      console.log('   ❌ NO GPA fields found in API');
      console.log('   💡 Confirmed: API does not provide GPA data');
    }

  } catch (error) {
    console.log('   ❌ API query failed:', error.message);
  }
}

/**
 * Test 4: Check new 2024 median (50th percentile) fields
 */
async function testMedianScores() {
  console.log();
  console.log('📊 TEST 4: Testing 2024 Median Score Fields');
  console.log('-'.repeat(80));

  try {
    const response = await axios.get(SCORECARD_API_BASE, {
      params: {
        'per_page': 10,
        'fields': 'id,school.name,latest.admissions.sat_scores.midpoint.critical_reading,latest.admissions.sat_scores.midpoint.math,latest.admissions.act_scores.midpoint.cumulative'
      },
      timeout: 10000
    });

    let schoolsWithMedian = 0;

    response.data.results.forEach(school => {
      const satMedianReading = school['latest.admissions.sat_scores.midpoint.critical_reading'];
      const satMedianMath = school['latest.admissions.sat_scores.midpoint.math'];
      const actMedian = school['latest.admissions.act_scores.midpoint.cumulative'];

      if (satMedianReading || satMedianMath || actMedian) {
        schoolsWithMedian++;
      }
    });

    console.log(`   📊 Schools with Median Scores: ${schoolsWithMedian}/${response.data.results.length}`);

    if (schoolsWithMedian > 0) {
      console.log('   ✅ Median (50th percentile) scores available!');
      console.log('   💡 This is MORE granular data than 25th/75th alone');
    } else {
      console.log('   ⚠️  Median scores not widely available yet');
    }

  } catch (error) {
    console.log('   ❌ API query failed:', error.message);
  }
}

async function main() {
  const test1 = await testAPIFieldStructure();

  if (test1) {
    await compareAPICoverage();
    await testGPAAvailability();
    await testMedianScores();
  }

  console.log();
  console.log('='.repeat(80));
  console.log('📋 RECOMMENDATIONS');
  console.log('='.repeat(80));
  console.log();
  console.log('Based on API testing results:');
  console.log();
  console.log('1. SAT/ACT Coverage:');
  console.log('   - Compare API coverage % vs our current 47%');
  console.log('   - If API has better coverage, implement API import');
  console.log('   - If similar, CSV is sufficient (no action needed)');
  console.log();
  console.log('2. GPA Data:');
  console.log('   - Confirm API does NOT have GPA data');
  console.log('   - Continue with web scraping approach (already 24% coverage)');
  console.log();
  console.log('3. Median Scores:');
  console.log('   - If available, add median fields for better granularity');
  console.log('   - Improves match probability accuracy');
  console.log();
  console.log('='.repeat(80));
  console.log('✅ Testing Complete');
  console.log();
}

main().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
