/**
 * State Data Import Validation Script
 *
 * Purpose: Validate state data coverage before/after College Scorecard import
 *
 * Tests:
 * 1. Check current state coverage in database
 * 2. Analyze state data quality in College Scorecard CSV
 * 3. Predict coverage improvement after import
 * 4. Validate state codes are valid US states
 */

require('dotenv').config();
const fs = require('fs');
const { parse } = require('csv-parse/sync');
const { createClient } = require('@supabase/supabase-js');

const SCORECARD_PATH = '/Users/vinaytripathi/Downloads/College_Scorecard_Raw_Data_10032025/MERGED2023_24_PP.csv';

// Valid US state codes (50 states + DC + territories)
const VALID_STATE_CODES = new Set([
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'DC', 'FL',
  'GA', 'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME',
  'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH',
  'NJ', 'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI',
  'SC', 'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY',
  // US Territories
  'AS', 'GU', 'MP', 'PR', 'VI', 'FM', 'MH', 'PW'
]);

async function validateStateImport() {
  console.log('🔍 State Data Import Validation');
  console.log('='.repeat(80));
  console.log();

  // Initialize Supabase
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
                      process.env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing Supabase credentials in .env file');
  }

  const supabase = createClient(supabaseUrl, supabaseKey);

  // ========================================================================
  // STEP 1: Check Current Database State Coverage
  // ========================================================================

  console.log('1️⃣  Analyzing current database state coverage...');

  const { data: allSchools, error: allError } = await supabase
    .from('schools')
    .select('id, name, state, state_code, college_scorecard_id');

  if (allError) {
    throw new Error(`Failed to fetch schools: ${allError.message}`);
  }

  const totalSchools = allSchools.length;
  const schoolsWithState = allSchools.filter(s => s.state || s.state_code).length;
  const schoolsWithStateCode = allSchools.filter(s => s.state_code).length;
  const schoolsWithStateName = allSchools.filter(s => s.state).length;
  const schoolsWithoutState = allSchools.filter(s => !s.state && !s.state_code).length;
  const schoolsWithScorecardId = allSchools.filter(s => s.college_scorecard_id).length;

  console.log(`   Total schools: ${totalSchools}`);
  console.log(`   With state (any): ${schoolsWithState} (${(schoolsWithState/totalSchools*100).toFixed(1)}%)`);
  console.log(`   With state_code: ${schoolsWithStateCode} (${(schoolsWithStateCode/totalSchools*100).toFixed(1)}%)`);
  console.log(`   With state name: ${schoolsWithStateName} (${(schoolsWithStateName/totalSchools*100).toFixed(1)}%)`);
  console.log(`   Missing state: ${schoolsWithoutState} (${(schoolsWithoutState/totalSchools*100).toFixed(1)}%)`);
  console.log(`   With scorecard ID: ${schoolsWithScorecardId} (${(schoolsWithScorecardId/totalSchools*100).toFixed(1)}%)`);
  console.log();

  // State code distribution
  const stateDistribution = {};
  allSchools.forEach(s => {
    const code = s.state_code || s.state;
    if (code) {
      stateDistribution[code] = (stateDistribution[code] || 0) + 1;
    }
  });

  const topStates = Object.entries(stateDistribution)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  console.log('   Top 10 states by school count:');
  topStates.forEach(([state, count]) => {
    console.log(`      ${state}: ${count} schools`);
  });
  console.log();

  // ========================================================================
  // STEP 2: Analyze College Scorecard State Data
  // ========================================================================

  console.log('2️⃣  Analyzing College Scorecard state data...');

  // Read CSV
  const fileContent = fs.readFileSync(SCORECARD_PATH, 'utf-8');
  const records = parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true
  });

  console.log(`   Total CSV records: ${records.length}`);

  // Filter to 4-year schools (matching import filter)
  const fourYearSchools = records.filter(r =>
    r.PREDDEG === '3' || r.PREDDEG === '4'
  );

  console.log(`   4-year institutions: ${fourYearSchools.length}`);

  // Analyze state data
  const withStabbr = fourYearSchools.filter(r =>
    r.STABBR && r.STABBR !== 'NULL' && r.STABBR !== 'PrivacySuppressed'
  );

  const validStates = withStabbr.filter(r =>
    VALID_STATE_CODES.has(r.STABBR)
  );

  const invalidStates = withStabbr.filter(r =>
    !VALID_STATE_CODES.has(r.STABBR)
  );

  console.log(`   With STABBR: ${withStabbr.length} (${(withStabbr.length/fourYearSchools.length*100).toFixed(1)}%)`);
  console.log(`   Valid state codes: ${validStates.length} (${(validStates.length/fourYearSchools.length*100).toFixed(1)}%)`);
  console.log(`   Invalid state codes: ${invalidStates.length}`);

  if (invalidStates.length > 0) {
    console.log('   Invalid state codes found:');
    const invalidCodes = [...new Set(invalidStates.map(r => r.STABBR))];
    invalidCodes.forEach(code => {
      const count = invalidStates.filter(r => r.STABBR === code).length;
      console.log(`      ${code}: ${count} schools`);
    });
  }
  console.log();

  // State distribution in CSV
  const csvStateDistribution = {};
  validStates.forEach(r => {
    csvStateDistribution[r.STABBR] = (csvStateDistribution[r.STABBR] || 0) + 1;
  });

  const csvTopStates = Object.entries(csvStateDistribution)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  console.log('   Top 10 states in College Scorecard:');
  csvTopStates.forEach(([state, count]) => {
    console.log(`      ${state}: ${count} schools`);
  });
  console.log();

  // ========================================================================
  // STEP 3: Match Schools and Predict Coverage Improvement
  // ========================================================================

  console.log('3️⃣  Predicting coverage improvement...');

  // Schools that have scorecard ID and will get state data
  const schoolsToUpdate = allSchools.filter(s =>
    s.college_scorecard_id && (!s.state && !s.state_code)
  );

  // Match with CSV data
  const scorecardIdMap = {};
  validStates.forEach(r => {
    scorecardIdMap[r.UNITID] = r.STABBR;
  });

  const canBeUpdated = schoolsToUpdate.filter(s =>
    scorecardIdMap[s.college_scorecard_id]
  );

  const cannotBeUpdated = schoolsToUpdate.filter(s =>
    !scorecardIdMap[s.college_scorecard_id]
  );

  console.log(`   Schools missing state with scorecard ID: ${schoolsToUpdate.length}`);
  console.log(`   Can get state from CSV: ${canBeUpdated.length}`);
  console.log(`   Cannot get state from CSV: ${cannotBeUpdated.length}`);
  console.log();

  // Predicted coverage after import
  const predictedWithState = schoolsWithState + canBeUpdated.length;
  const predictedCoverage = (predictedWithState / totalSchools * 100).toFixed(1);

  console.log('   PREDICTED AFTER IMPORT:');
  console.log(`   Schools with state: ${predictedWithState}/${totalSchools} (${predictedCoverage}%)`);
  console.log(`   Improvement: +${canBeUpdated.length} schools (+${(canBeUpdated.length/totalSchools*100).toFixed(1)}%)`);
  console.log();

  // ========================================================================
  // STEP 4: Sample Schools That Will Be Updated
  // ========================================================================

  console.log('4️⃣  Sample schools that will receive state data...');

  const samples = canBeUpdated.slice(0, 10);
  samples.forEach(school => {
    const stateCode = scorecardIdMap[school.college_scorecard_id];
    console.log(`   ${school.name}`);
    console.log(`      Scorecard ID: ${school.college_scorecard_id}`);
    console.log(`      Will get state: ${stateCode}`);
  });

  if (canBeUpdated.length > 10) {
    console.log(`   ... and ${canBeUpdated.length - 10} more schools`);
  }
  console.log();

  // ========================================================================
  // STEP 5: Schools That Cannot Be Updated
  // ========================================================================

  if (cannotBeUpdated.length > 0) {
    console.log('5️⃣  Schools that CANNOT be updated (missing from CSV)...');

    const cannotSamples = cannotBeUpdated.slice(0, 10);
    cannotSamples.forEach(school => {
      console.log(`   ${school.name} (Scorecard ID: ${school.college_scorecard_id})`);
    });

    if (cannotBeUpdated.length > 10) {
      console.log(`   ... and ${cannotBeUpdated.length - 10} more schools`);
    }
    console.log();
  }

  // ========================================================================
  // FINAL SUMMARY
  // ========================================================================

  console.log('='.repeat(80));
  console.log('📊 VALIDATION SUMMARY');
  console.log('='.repeat(80));
  console.log();
  console.log('CURRENT STATE:');
  console.log(`  Total schools: ${totalSchools}`);
  console.log(`  With state data: ${schoolsWithState} (${(schoolsWithState/totalSchools*100).toFixed(1)}%)`);
  console.log(`  Missing state data: ${schoolsWithoutState} (${(schoolsWithoutState/totalSchools*100).toFixed(1)}%)`);
  console.log();
  console.log('COLLEGE SCORECARD DATA:');
  console.log(`  4-year schools with state: ${validStates.length}/${fourYearSchools.length} (${(validStates.length/fourYearSchools.length*100).toFixed(1)}%)`);
  console.log();
  console.log('PREDICTED AFTER IMPORT:');
  console.log(`  Schools with state: ${predictedWithState}/${totalSchools} (${predictedCoverage}%)`);
  console.log(`  Schools still missing: ${totalSchools - predictedWithState} (${((totalSchools - predictedWithState)/totalSchools*100).toFixed(1)}%)`);
  console.log(`  Improvement: +${canBeUpdated.length} schools`);
  console.log();

  const achievesGoal = parseFloat(predictedCoverage) >= 95;
  if (achievesGoal) {
    console.log('✅ GOAL ACHIEVED: 95%+ coverage target will be met!');
  } else {
    console.log(`⚠️  GOAL NOT MET: ${predictedCoverage}% coverage (target: 95%+)`);
    console.log(`   Need ${Math.ceil(totalSchools * 0.95 - predictedWithState)} more schools with state data`);
  }
  console.log();

  console.log('🎯 NEXT STEPS:');
  console.log('   1. Run import: node scripts/importCollegeScorecard.cjs --filter-type bachelor');
  console.log('   2. Re-run this validation to confirm improvement');
  console.log();

  return {
    current: {
      total: totalSchools,
      withState: schoolsWithState,
      coverage: schoolsWithState / totalSchools * 100
    },
    predicted: {
      withState: predictedWithState,
      coverage: parseFloat(predictedCoverage)
    },
    improvement: {
      schools: canBeUpdated.length,
      percentage: canBeUpdated.length / totalSchools * 100
    },
    achievesGoal
  };
}

if (require.main === module) {
  validateStateImport()
    .then(() => process.exit(0))
    .catch(error => {
      console.error('\n❌ Error:', error.message);
      console.error(error.stack);
      process.exit(1);
    });
}

module.exports = { validateStateImport };
