/**
 * FIELD OF STUDY DATA EXTRACTION
 *
 * Extracts program offerings from College Scorecard Field of Study CSV
 * and populates schools.strengths with tiered program data.
 *
 * Implements TDD - all functions tested in test_field_of_study_extraction.cjs
 */

const fs = require('fs');
const readline = require('readline');
const path = require('path');

// ============================================================================
// TIER INFERENCE ALGORITHM
// ============================================================================

/**
 * Infer program tier based on school selectivity and program metrics
 *
 * @param {Object} school - School data with acceptance_rate
 * @param {Object} program - Program data with medianEarnings, enrollment
 * @returns {string} - 'Top-Tier', 'Strong', 'Solid', or 'Developing'
 */
function inferTier(school, program) {
  const acceptanceRate = school.acceptance_rate || 100;
  const medianEarnings = program.medianEarnings || 0;
  const enrollment = program.enrollment || 0;

  // Handle invalid data
  if (medianEarnings < 0) {
    return 'Solid'; // Treat negative as missing
  }

  // TIER 1: Top-Tier
  // - Ultra-elite schools (< 5% acceptance) get Top-Tier for all programs
  if (acceptanceRate < 5) {
    return 'Top-Tier';
  }

  // - High-earning programs (>= $70K)
  if (medianEarnings >= 70000) {
    return 'Top-Tier';
  }

  // - Elite school + popular program
  if (acceptanceRate <= 10 && enrollment >= 50) {
    return 'Top-Tier';
  }

  // TIER 2: Strong
  // - Selective school + decent earnings
  if (acceptanceRate < 30 && medianEarnings >= 50000) {
    return 'Strong';
  }

  // - Large enrollment + decent earnings
  if (enrollment >= 30 && medianEarnings >= 50000) {
    return 'Strong';
  }

  // - Selective school with reasonable program
  if (acceptanceRate < 20 && enrollment >= 20) {
    return 'Strong';
  }

  // TIER 3: Solid (default for offered programs)
  return 'Solid';
}

// ============================================================================
// CSV PARSING
// ============================================================================

/**
 * Parse a single CSV row into structured program data
 *
 * @param {string} row - CSV row string
 * @returns {Object|null} - Parsed program object or null if not Bachelor's
 */
function parseCSVRow(row) {
  // Split by comma (simple - doesn't handle quoted commas, but Field of Study CSV is clean)
  const fields = row.split(',');

  if (fields.length < 83) {
    return null; // Malformed row
  }

  const unitid = fields[0]; // UNITID
  const programName = fields[6]; // CIPDESC
  const credLevel = fields[7]; // CREDLEV (3 = Bachelor's)
  const enrollmentStr = fields[9]; // IPEDSCOUNT1
  const earningsStr = fields[82]; // EARN_MDN_HI_2YR (column 83, 0-indexed = 82)

  // Filter: Only Bachelor's degree programs
  if (credLevel !== '3') {
    return null;
  }

  // Parse enrollment (handle NULL, NA, PrivacySuppressed)
  let enrollment = 0;
  if (enrollmentStr && enrollmentStr !== 'NULL' && enrollmentStr !== 'NA' && enrollmentStr !== 'PrivacySuppressed') {
    enrollment = parseInt(enrollmentStr, 10) || 0;
  }

  // Parse earnings (handle NULL, NA, PrivacySuppressed)
  let medianEarnings = 0;
  if (earningsStr && earningsStr !== 'NULL' && earningsStr !== 'NA' && earningsStr !== 'PrivacySuppressed') {
    medianEarnings = parseInt(earningsStr, 10) || 0;
  }

  return {
    unitid,
    programName,
    credLevel,
    enrollment,
    medianEarnings
  };
}

// ============================================================================
// JSON TRANSFORMATION
// ============================================================================

/**
 * Transform program array to JSON object { programName: tier }
 *
 * @param {Array} programs - Array of { programName, tier }
 * @returns {Object} - JSON object mapping program to tier
 */
function transformToJSON(programs) {
  const result = {};

  // Tier priority for duplicates (higher = better)
  const tierPriority = {
    'Top-Tier': 4,
    'Strong': 3,
    'Solid': 2,
    'Developing': 1
  };

  programs.forEach(({ programName, tier }) => {
    // Clean program name (remove trailing periods)
    const cleanName = programName.replace(/\.$/, '').trim();

    // Handle duplicates: keep highest tier
    if (result[cleanName]) {
      const existingPriority = tierPriority[result[cleanName]] || 0;
      const newPriority = tierPriority[tier] || 0;

      if (newPriority > existingPriority) {
        result[cleanName] = tier;
      }
    } else {
      result[cleanName] = tier;
    }
  });

  return result;
}

// ============================================================================
// PROGRAM EXTRACTION (Integration)
// ============================================================================

/**
 * Extract programs for a given school from CSV data
 *
 * @param {Object} school - School data with college_scorecard_id, acceptance_rate
 * @param {Array} csvData - Parsed CSV data rows
 * @returns {Object} - JSON object { program: tier }
 */
function extractPrograms(school, csvData) {
  const schoolUnitid = school.college_scorecard_id ? school.college_scorecard_id.toString() : null;

  if (!schoolUnitid) {
    return {};
  }

  // Filter to this school's programs
  const schoolPrograms = csvData.filter(row =>
    row && row.unitid === schoolUnitid
  );

  // Calculate tier for each program
  const programsWithTiers = schoolPrograms.map(program => ({
    programName: program.programName,
    tier: inferTier(school, program)
  }));

  // Transform to JSON object
  return transformToJSON(programsWithTiers);
}

// ============================================================================
// MAIN EXECUTION (if run directly)
// ============================================================================

async function main() {
  require('dotenv').config();
  const { createClient } = require('@supabase/supabase-js');

  console.log('🚀 Field of Study Data Extraction\n');
  console.log('This script extracts program offerings from College Scorecard CSV');
  console.log('and populates the schools.strengths column with tiered data.\n');

  // Configuration
  const CSV_PATH = '/Users/vinaytripathi/Downloads/College_Scorecard_Raw_Data_10032025/FieldOfStudyData1920_2021_PP.csv';
  const DRY_RUN = process.argv.includes('--dry-run');
  const LIMIT = process.argv.includes('--test') ? 10 : null;

  if (DRY_RUN) {
    console.log('🔍 DRY RUN MODE - Will not update database\n');
  }

  if (LIMIT) {
    console.log(`🧪 TEST MODE - Processing only ${LIMIT} schools\n`);
  }

  // Step 1: Load CSV data
  console.log('📊 Step 1: Loading Field of Study CSV...');
  const csvData = [];
  let lineCount = 0;

  const fileStream = fs.createReadStream(CSV_PATH);
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  for await (const line of rl) {
    lineCount++;

    // Skip header
    if (lineCount === 1) continue;

    const parsed = parseCSVRow(line);
    if (parsed) {
      csvData.push(parsed);
    }

    // Progress indicator
    if (lineCount % 10000 === 0) {
      process.stdout.write(`\r   Processed ${lineCount} lines...`);
    }
  }

  console.log(`\n   ✓ Loaded ${csvData.length} Bachelor's programs from ${lineCount} total rows\n`);

  // Step 2: Fetch schools from database
  console.log('🎓 Step 2: Fetching schools from database...');
  const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
  );

  let query = supabase
    .from('schools')
    .select('id, college_scorecard_id, name, acceptance_rate, strengths');

  if (LIMIT) {
    query = query.limit(LIMIT);
  }

  const { data: schools, error } = await query;

  if (error) {
    console.error('❌ Error fetching schools:', error.message);
    process.exit(1);
  }

  console.log(`   ✓ Fetched ${schools.length} schools\n`);

  // Step 3: Extract programs for each school
  console.log('🔬 Step 3: Extracting programs and inferring tiers...');
  let updated = 0;
  let skipped = 0;
  let noPrograms = 0;

  for (const school of schools) {
    const programs = extractPrograms(school, csvData);

    if (Object.keys(programs).length === 0) {
      noPrograms++;
      continue;
    }

    // Skip if already has strengths (unless force update)
    if (school.strengths && !process.argv.includes('--force')) {
      skipped++;
      continue;
    }

    if (DRY_RUN) {
      console.log(`\n   [DRY RUN] ${school.name}:`);
      console.log(`     Programs: ${Object.keys(programs).length}`);
      console.log(`     Sample: ${JSON.stringify(programs).substring(0, 100)}...`);
      updated++;
    } else {
      // Update database
      const { error: updateError } = await supabase
        .from('schools')
        .update({ strengths: programs })
        .eq('id', school.id);

      if (updateError) {
        console.error(`   ❌ Error updating ${school.name}:`, updateError.message);
      } else {
        updated++;
      }
    }

    // Progress indicator
    if ((updated + skipped + noPrograms) % 100 === 0) {
      process.stdout.write(`\r   Processed ${updated + skipped + noPrograms}/${schools.length} schools...`);
    }
  }

  console.log(`\n\n✅ Extraction complete!\n`);
  console.log(`   Updated: ${updated} schools`);
  console.log(`   Skipped (already had strengths): ${skipped}`);
  console.log(`   No programs found: ${noPrograms}`);
  console.log(`   Coverage: ${((updated / schools.length) * 100).toFixed(1)}%\n`);

  if (DRY_RUN) {
    console.log('🔍 This was a DRY RUN - no changes made to database');
    console.log('   Run without --dry-run to apply changes\n');
  }
}

// Export functions for testing
module.exports = {
  inferTier,
  parseCSVRow,
  transformToJSON,
  extractPrograms
};

// Run main if executed directly
if (require.main === module) {
  main().catch(console.error);
}
