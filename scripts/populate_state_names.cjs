/**
 * Populate Full State Names from State Codes
 *
 * Purpose: Update all schools with state_code to have full state name in the 'state' field
 *
 * This is an EASY WIN to improve data quality and user experience:
 * - All schools have state_code (100%)
 * - Most schools missing full state name
 * - Simple mapping from code to name
 *
 * Options:
 *   --dry-run    Simulate updates without database changes (recommended first)
 *   --batch-size N    Number of schools per batch (default: 100)
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

// State code to full name mapping
const STATE_NAMES = {
  'AL': 'Alabama',
  'AK': 'Alaska',
  'AZ': 'Arizona',
  'AR': 'Arkansas',
  'CA': 'California',
  'CO': 'Colorado',
  'CT': 'Connecticut',
  'DE': 'Delaware',
  'DC': 'District of Columbia',
  'FL': 'Florida',
  'GA': 'Georgia',
  'HI': 'Hawaii',
  'ID': 'Idaho',
  'IL': 'Illinois',
  'IN': 'Indiana',
  'IA': 'Iowa',
  'KS': 'Kansas',
  'KY': 'Kentucky',
  'LA': 'Louisiana',
  'ME': 'Maine',
  'MD': 'Maryland',
  'MA': 'Massachusetts',
  'MI': 'Michigan',
  'MN': 'Minnesota',
  'MS': 'Mississippi',
  'MO': 'Missouri',
  'MT': 'Montana',
  'NE': 'Nebraska',
  'NV': 'Nevada',
  'NH': 'New Hampshire',
  'NJ': 'New Jersey',
  'NM': 'New Mexico',
  'NY': 'New York',
  'NC': 'North Carolina',
  'ND': 'North Dakota',
  'OH': 'Ohio',
  'OK': 'Oklahoma',
  'OR': 'Oregon',
  'PA': 'Pennsylvania',
  'RI': 'Rhode Island',
  'SC': 'South Carolina',
  'SD': 'South Dakota',
  'TN': 'Tennessee',
  'TX': 'Texas',
  'UT': 'Utah',
  'VT': 'Vermont',
  'VA': 'Virginia',
  'WA': 'Washington',
  'WV': 'West Virginia',
  'WI': 'Wisconsin',
  'WY': 'Wyoming',
  // US Territories
  'AS': 'American Samoa',
  'GU': 'Guam',
  'MP': 'Northern Mariana Islands',
  'PR': 'Puerto Rico',
  'VI': 'U.S. Virgin Islands',
  'FM': 'Federated States of Micronesia',
  'MH': 'Marshall Islands',
  'PW': 'Palau'
};

// ============================================================================
// CLI Argument Parsing
// ============================================================================

function parseArgs() {
  const args = process.argv.slice(2);

  const dryRun = args.includes('--dry-run');

  const batchSizeIndex = args.indexOf('--batch-size');
  const batchSize = batchSizeIndex >= 0 && args[batchSizeIndex + 1]
    ? parseInt(args[batchSizeIndex + 1])
    : 100;

  return { dryRun, batchSize };
}

// ============================================================================
// Main Function
// ============================================================================

async function populateStateNames() {
  const { dryRun, batchSize } = parseArgs();

  console.log('🌎 Populate State Names from State Codes');
  console.log('='.repeat(80));
  console.log(`🔧 Mode: ${dryRun ? 'DRY RUN (no database changes)' : 'LIVE UPDATE'}`);
  console.log();

  // Initialize Supabase
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
                      process.env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing Supabase credentials in .env file');
  }

  if (!dryRun && !process.env.VITE_SUPABASE_SERVICE_ROLE_KEY) {
    console.warn('⚠️  WARNING: Using anon key for updates. Add VITE_SUPABASE_SERVICE_ROLE_KEY to .env for full permissions.');
    console.log();
  }

  const supabase = createClient(supabaseUrl, supabaseKey);

  // ========================================================================
  // STEP 1: Analyze Current State
  // ========================================================================

  console.log('1️⃣  Analyzing current state...');

  const { data: allSchools, error: fetchError } = await supabase
    .from('schools')
    .select('id, name, state, state_code');

  if (fetchError) {
    throw new Error(`Failed to fetch schools: ${fetchError.message}`);
  }

  const totalSchools = allSchools.length;
  const withStateName = allSchools.filter(s => s.state && s.state.trim() !== '').length;
  const withStateCode = allSchools.filter(s => s.state_code && s.state_code.trim() !== '').length;
  const needsUpdate = allSchools.filter(s =>
    s.state_code && s.state_code.trim() !== '' &&
    (!s.state || s.state.trim() === '' || s.state === s.state_code)
  );

  console.log(`   Total schools: ${totalSchools}`);
  console.log(`   With state_code: ${withStateCode} (${(withStateCode/totalSchools*100).toFixed(1)}%)`);
  console.log(`   With state name: ${withStateName} (${(withStateName/totalSchools*100).toFixed(1)}%)`);
  console.log(`   Need update: ${needsUpdate.length} (${(needsUpdate.length/totalSchools*100).toFixed(1)}%)`);
  console.log();

  if (needsUpdate.length === 0) {
    console.log('✅ All schools already have state names populated!');
    console.log();
    return;
  }

  // ========================================================================
  // STEP 2: Validate State Codes
  // ========================================================================

  console.log('2️⃣  Validating state codes...');

  const validSchools = needsUpdate.filter(s => STATE_NAMES[s.state_code]);
  const invalidSchools = needsUpdate.filter(s => !STATE_NAMES[s.state_code]);

  console.log(`   Valid state codes: ${validSchools.length}`);
  console.log(`   Invalid state codes: ${invalidSchools.length}`);

  if (invalidSchools.length > 0) {
    console.log('   Invalid codes found:');
    const uniqueInvalid = [...new Set(invalidSchools.map(s => s.state_code))];
    uniqueInvalid.forEach(code => {
      const count = invalidSchools.filter(s => s.state_code === code).length;
      console.log(`      ${code}: ${count} schools`);
    });
  }
  console.log();

  // ========================================================================
  // STEP 3: Sample Preview
  // ========================================================================

  console.log('3️⃣  Sample updates...');

  const samples = validSchools.slice(0, 10);
  samples.forEach(school => {
    const stateName = STATE_NAMES[school.state_code];
    console.log(`   ${school.name}`);
    console.log(`      state_code: ${school.state_code} -> state: ${stateName}`);
  });

  if (validSchools.length > 10) {
    console.log(`   ... and ${validSchools.length - 10} more schools`);
  }
  console.log();

  // ========================================================================
  // STEP 4: Batch Updates
  // ========================================================================

  if (!dryRun) {
    console.log('4️⃣  Updating database...');

    const startTime = Date.now();
    let updated = 0;
    let errors = 0;
    const errorDetails = [];

    const totalBatches = Math.ceil(validSchools.length / batchSize);

    for (let i = 0; i < validSchools.length; i += batchSize) {
      const batch = validSchools.slice(i, i + batchSize);
      const batchNum = Math.floor(i / batchSize) + 1;

      process.stdout.write(`   Processing batch ${batchNum}/${totalBatches} (${batch.length} schools)...`);

      for (const school of batch) {
        const stateName = STATE_NAMES[school.state_code];

        const { data, error } = await supabase
          .from('schools')
          .update({ state: stateName })
          .eq('id', school.id)
          .select();

        if (error) {
          errors++;
          errorDetails.push({
            school: school.name,
            stateCode: school.state_code,
            error: error.message
          });
        } else {
          updated++;
        }
      }

      console.log(` Done`);
    }

    const duration = Date.now() - startTime;

    console.log();
    console.log(`   ✅ Updated: ${updated} schools`);
    if (errors > 0) {
      console.log(`   ❌ Errors: ${errors} schools`);
    }
    console.log(`   Duration: ${(duration / 1000).toFixed(1)}s`);
    console.log();

    // Show error details
    if (errorDetails.length > 0) {
      console.log('⚠️  Error Details:');
      errorDetails.slice(0, 10).forEach(err => {
        console.log(`   ${err.school} (${err.stateCode}): ${err.error}`);
      });
      if (errorDetails.length > 10) {
        console.log(`   ... and ${errorDetails.length - 10} more errors`);
      }
      console.log();
    }
  }

  // ========================================================================
  // STEP 5: Verify Results
  // ========================================================================

  if (!dryRun) {
    console.log('5️⃣  Verifying results...');

    const { data: afterUpdate } = await supabase
      .from('schools')
      .select('id, name, state, state_code');

    const afterWithState = afterUpdate.filter(s => s.state && s.state.trim() !== '').length;
    const afterWithoutState = afterUpdate.filter(s => !s.state || s.state.trim() === '').length;

    console.log(`   Schools with state name: ${afterWithState}/${afterUpdate.length} (${(afterWithState/afterUpdate.length*100).toFixed(1)}%)`);
    console.log(`   Schools without state name: ${afterWithoutState}`);
    console.log();
  }

  // ========================================================================
  // FINAL SUMMARY
  // ========================================================================

  console.log('='.repeat(80));
  console.log(`✅ ${dryRun ? 'DRY RUN COMPLETE' : 'UPDATE COMPLETE'}`);
  console.log('='.repeat(80));
  console.log();
  console.log('SUMMARY:');
  console.log(`  Total schools: ${totalSchools}`);

  if (dryRun) {
    console.log(`  Would update: ${validSchools.length} schools`);
    console.log(`  Current coverage: ${(withStateName/totalSchools*100).toFixed(1)}%`);
    console.log(`  After update: ${((withStateName + validSchools.length)/totalSchools*100).toFixed(1)}%`);
  } else {
    console.log(`  Updated: ${validSchools.length} schools`);
  }

  if (invalidSchools.length > 0) {
    console.log(`  Cannot update: ${invalidSchools.length} schools (invalid state codes)`);
  }
  console.log();

  if (dryRun) {
    console.log('🎯 Next: Run without --dry-run to apply updates');
  } else {
    console.log('✅ All state names populated!');
  }
  console.log();
}

if (require.main === module) {
  populateStateNames()
    .then(() => process.exit(0))
    .catch(error => {
      console.error('\n❌ Error:', error.message);
      console.error(error.stack);
      process.exit(1);
    });
}

module.exports = { populateStateNames };
