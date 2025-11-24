/**
 * Targeted Data Enrichment for Admission Probability Engine
 *
 * Purpose: Fill missing acceptance_rate and GPA data to meet production requirements
 *
 * Current State:
 * - Only 71% of schools have acceptance_rate (need 95%+)
 * - Only 24% of schools have GPA data (need 50%+)
 *
 * This script:
 * 1. Reads College Scorecard CSV (65MB, ~7000 schools)
 * 2. Matches schools in database by name similarity
 * 3. Updates ONLY missing acceptance_rate and GPA fields
 * 4. Preserves all existing data (no overwrites)
 *
 * Usage:
 *   # Dry run (see what would be updated)
 *   node scripts/enrich_admission_data.cjs --dry-run
 *
 *   # Enrich only acceptance_rate
 *   node scripts/enrich_admission_data.cjs --field acceptance_rate
 *
 *   # Enrich both acceptance_rate and GPA data
 *   node scripts/enrich_admission_data.cjs --field all
 *
 *   # Limit to N schools (for testing)
 *   node scripts/enrich_admission_data.cjs --limit 100 --dry-run
 */

require('dotenv').config();
const fs = require('fs');
const { parse } = require('csv-parse/sync');
const { createClient } = require('@supabase/supabase-js');

// ============================================================================
// Configuration
// ============================================================================

const CSV_PATH = '/Users/vinaytripathi/Downloads/College_Scorecard_Raw_Data_10032025/MERGED2023_24_PP.csv';

// Field mappings from College Scorecard to our schema
const FIELD_MAP = {
  acceptance_rate: 'ADM_RATE',           // Scorecard: 0.0391 → Our DB: 3.91
  gpa_25: 'SATMTMID',                    // We'll derive from SAT if needed
  gpa_75: 'SATMTMID',
  sat_25th: 'SAT_AVG_25',
  sat_75th: 'SAT_AVG_75',
  act_25th: 'ACTCMMID',
  act_75th: 'ACTCMMID'
};

// ============================================================================
// Parse CLI Arguments
// ============================================================================

function parseArgs() {
  const args = process.argv.slice(2);

  const dryRun = args.includes('--dry-run');

  const limitIndex = args.indexOf('--limit');
  const limit = limitIndex >= 0 && args[limitIndex + 1]
    ? parseInt(args[limitIndex + 1])
    : null;

  const fieldIndex = args.indexOf('--field');
  const field = fieldIndex >= 0 && args[fieldIndex + 1]
    ? args[fieldIndex + 1]
    : 'all';

  if (!['acceptance_rate', 'gpa', 'all'].includes(field)) {
    console.error(`❌ Invalid field: ${field}`);
    console.error('   Valid options: acceptance_rate, gpa, all');
    process.exit(1);
  }

  return { dryRun, limit, field };
}

// ============================================================================
// String Similarity (for school name matching)
// ============================================================================

function similarity(s1, s2) {
  // Normalize names for comparison
  const normalize = (str) => str
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/university/g, 'u')
    .replace(/college/g, 'c');

  const n1 = normalize(s1);
  const n2 = normalize(s2);

  if (n1 === n2) return 1.0;

  // Levenshtein distance
  const matrix = [];
  for (let i = 0; i <= n2.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= n1.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= n2.length; i++) {
    for (let j = 1; j <= n1.length; j++) {
      if (n2.charAt(i - 1) === n1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }

  const distance = matrix[n2.length][n1.length];
  const maxLen = Math.max(n1.length, n2.length);
  return 1 - (distance / maxLen);
}

// ============================================================================
// Main Enrichment Function
// ============================================================================

async function enrichAdmissionData() {
  const { dryRun, limit, field } = parseArgs();

  console.log('🎯 Targeted Admission Data Enrichment\n');
  console.log('=' .repeat(70));
  console.log(`Mode: ${dryRun ? 'DRY RUN (no changes)' : 'LIVE (will update database)'}`);
  console.log(`Field: ${field}`);
  console.log(`Limit: ${limit || 'none'}`);
  console.log('=' .repeat(70) + '\n');

  // Initialize Supabase (use service role key for updates)
  const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY
  );

  // Step 1: Load College Scorecard CSV
  console.log('📂 Loading College Scorecard data...');
  if (!fs.existsSync(CSV_PATH)) {
    console.error(`❌ CSV not found at: ${CSV_PATH}`);
    process.exit(1);
  }

  const csvContent = fs.readFileSync(CSV_PATH, 'utf-8');
  const scorecardData = parse(csvContent, {
    columns: true,
    skip_empty_lines: true
  });

  console.log(`   ✅ Loaded ${scorecardData.length} schools from Scorecard\n`);

  // Step 2: Fetch schools from database that need enrichment
  console.log('📊 Fetching schools from database...');

  let query = supabase.from('schools').select('*');

  // Filter based on what fields need enrichment
  if (field === 'acceptance_rate') {
    query = query.is('acceptance_rate', null);
  } else if (field === 'gpa') {
    query = query.is('gpa_lower', null).is('gpa_25', null);
  } else {
    // 'all' - get schools missing either field
    query = query.or('acceptance_rate.is.null,gpa_lower.is.null,gpa_25.is.null');
  }

  if (limit) {
    query = query.limit(limit);
  }

  const { data: dbSchools, error } = await query;

  if (error) {
    console.error('❌ Error fetching schools:', error);
    process.exit(1);
  }

  console.log(`   ✅ Found ${dbSchools.length} schools needing enrichment\n`);

  // Step 3: Match and enrich
  console.log('🔄 Matching and enriching schools...\n');

  let matched = 0;
  let updated = 0;
  let skipped = 0;

  const updates = [];

  for (const dbSchool of dbSchools) {
    // Find best match in Scorecard data
    let bestMatch = null;
    let bestScore = 0;

    for (const scorecardSchool of scorecardData) {
      const score = similarity(dbSchool.name, scorecardSchool.INSTNM);
      if (score > bestScore) {
        bestScore = score;
        bestMatch = scorecardSchool;
      }
    }

    // Require at least 0.8 similarity to consider it a match
    if (bestScore < 0.8) {
      skipped++;
      continue;
    }

    matched++;

    // Prepare update data
    const updateData = { id: dbSchool.id };
    let hasUpdates = false;

    // Debug: Check what data we have from College Scorecard
    if (updated <= 2) {
      console.log(`      DEBUG: bestMatch.ADM_RATE = "${bestMatch.ADM_RATE}"`);
      console.log(`      DEBUG: bestMatch.INSTNM = "${bestMatch.INSTNM}"`);
    }

    // Enrich acceptance_rate if missing
    if ((field === 'acceptance_rate' || field === 'all') &&
        !dbSchool.acceptance_rate &&
        bestMatch.ADM_RATE &&
        bestMatch.ADM_RATE !== 'NULL' &&
        bestMatch.ADM_RATE !== 'NA' &&
        bestMatch.ADM_RATE !== 'PrivacySuppressed') {
      // Scorecard stores as decimal (0.0391), we store as percentage (3.91)
      const rate = parseFloat(bestMatch.ADM_RATE);
      if (!isNaN(rate) && rate > 0 && rate <= 1) {
        updateData.acceptance_rate = rate * 100;
        hasUpdates = true;
      }
    } else if ((field === 'acceptance_rate' || field === 'all') && updated <= 2) {
      console.log(`      DEBUG: Skipping - ADM_RATE check failed`);
      console.log(`        - dbSchool.acceptance_rate: ${dbSchool.acceptance_rate}`);
      console.log(`        - bestMatch.ADM_RATE: "${bestMatch.ADM_RATE}"`);
    }

    // Enrich GPA data if missing (SAT to GPA approximation)
    // Note: Scorecard doesn't have GPA directly, but has SAT/ACT
    // For now, we'll enrich SAT data which helps the algorithm
    if ((field === 'gpa' || field === 'all')) {
      if (!dbSchool.sat_25th && bestMatch.SAT_AVG_25 && bestMatch.SAT_AVG_25 !== 'NULL') {
        updateData.sat_25th = parseFloat(bestMatch.SAT_AVG_25);
        hasUpdates = true;
      }

      if (!dbSchool.sat_75th && bestMatch.SAT_AVG_75 && bestMatch.SAT_AVG_75 !== 'NULL') {
        updateData.sat_75th = parseFloat(bestMatch.SAT_AVG_75);
        hasUpdates = true;
      }

      if (!dbSchool.act_25th && bestMatch.ACTCMMID && bestMatch.ACTCMMID !== 'NULL') {
        updateData.act_25th = parseFloat(bestMatch.ACTCMMID);
        hasUpdates = true;
      }
    }

    if (hasUpdates) {
      updates.push(updateData);
      updated++;

      // Show sample of what will be updated
      if (updated <= 10) {
        console.log(`   📝 ${dbSchool.name} (match: ${(bestScore*100).toFixed(0)}%)`);
        if (updateData.acceptance_rate) {
          console.log(`      - acceptance_rate: null → ${updateData.acceptance_rate.toFixed(1)}%`);
        }
        if (updateData.sat_25th) {
          console.log(`      - sat_25th: null → ${updateData.sat_25th}`);
        }
        if (updateData.sat_75th) {
          console.log(`      - sat_75th: null → ${updateData.sat_75th}`);
        }
      }
    }
  }

  // Step 4: Execute updates (if not dry run)
  console.log('\n' + '─'.repeat(70));
  console.log('\n📊 Summary:\n');
  console.log(`   Schools needing enrichment: ${dbSchools.length}`);
  console.log(`   Matched in Scorecard: ${matched}`);
  console.log(`   Will be updated: ${updated}`);
  console.log(`   Skipped (no match): ${skipped}`);

  if (dryRun) {
    console.log('\n⚠️  DRY RUN - No changes made to database');
    console.log('   Run without --dry-run to apply changes\n');
    return;
  }

  if (updates.length === 0) {
    console.log('\n✅ No updates needed\n');
    return;
  }

  console.log('\n🔄 Applying updates to database...');

  // Batch update (100 at a time)
  const BATCH_SIZE = 100;
  let batchNum = 0;

  for (let i = 0; i < updates.length; i += BATCH_SIZE) {
    batchNum++;
    const batch = updates.slice(i, i + BATCH_SIZE);

    console.log(`   Batch ${batchNum}: Updating ${batch.length} schools...`);

    // Update one by one (upsert doesn't work well with partial updates)
    for (const update of batch) {
      const { id, ...updateFields } = update;

      // Debug: Show what we're trying to update
      if (batchNum === 1) {
        console.log(`      DEBUG: Updating ${id} with:`, JSON.stringify(updateFields));
      }

      const { data, error } = await supabase
        .from('schools')
        .update(updateFields)
        .eq('id', id)
        .select();

      if (error) {
        console.error(`      ❌ Error updating school ${id}:`, error.message);
      } else if (batchNum === 1) {
        console.log(`      DEBUG: Update result:`, data ? `${data.length} rows` : 'null');
      }
    }
  }

  console.log('\n✅ Enrichment complete!\n');
  console.log('📊 Re-run data quality check to verify improvement:');
  console.log('   node scripts/check_data_quality.cjs\n');
}

// Run enrichment
enrichAdmissionData()
  .then(() => process.exit(0))
  .catch(error => {
    console.error('\n❌ Fatal error:', error);
    process.exit(1);
  });
