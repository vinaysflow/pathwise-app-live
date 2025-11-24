/**
 * Import CDS Scraping Results to Supabase
 *
 * Reads cds_results.json and updates school records in Supabase with:
 * - acceptance_rate
 * - sat_25th, sat_75th (if available)
 * - act_25th, act_75th (if available)
 *
 * Features:
 * - Dry-run mode for safety
 * - Batch updates for efficiency
 * - Validation before import
 * - Detailed logging
 *
 * Usage:
 *   node import_cds_results.cjs              # Dry run (no changes)
 *   node import_cds_results.cjs --apply      # Apply changes to database
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

// Configuration
const CONFIG = {
  RESULTS_FILE: path.join(__dirname, 'scraped_data', 'cds_results.json'),
  BATCH_SIZE: 50, // Update 50 schools at a time
  DRY_RUN: !process.argv.includes('--apply'), // Default to dry-run for safety
};

// Supabase client with service role for updates
const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY
);

// Statistics
const stats = {
  total: 0,
  updated: 0,
  skipped: 0,
  failed: 0,
  fieldsUpdated: {
    acceptance_rate: 0,
    sat_ranges: 0,
    act_ranges: 0,
  }
};

/**
 * Validate a single record before import
 */
function validateRecord(record) {
  const errors = [];

  // Must have school_id
  if (!record.school_id) {
    errors.push('Missing school_id');
  }

  // Must have at least one data point
  const hasData = record.acceptance_rate ||
                  record.sat_25th ||
                  record.act_25th;

  if (!hasData) {
    errors.push('No data to import (all fields null)');
  }

  // Validate acceptance_rate range
  if (record.acceptance_rate !== null) {
    if (record.acceptance_rate < 0 || record.acceptance_rate > 100) {
      errors.push(`Invalid acceptance_rate: ${record.acceptance_rate} (must be 0-100)`);
    }
  }

  // Validate SAT ranges
  if (record.sat_25th !== null || record.sat_75th !== null) {
    if (record.sat_25th < 400 || record.sat_25th > 1600) {
      errors.push(`Invalid sat_25th: ${record.sat_25th} (must be 400-1600)`);
    }
    if (record.sat_75th < 400 || record.sat_75th > 1600) {
      errors.push(`Invalid sat_75th: ${record.sat_75th} (must be 400-1600)`);
    }
    if (record.sat_25th && record.sat_75th && record.sat_25th > record.sat_75th) {
      errors.push(`Invalid SAT range: 25th (${record.sat_25th}) > 75th (${record.sat_75th})`);
    }
  }

  // Validate ACT ranges
  if (record.act_25th !== null || record.act_75th !== null) {
    if (record.act_25th < 1 || record.act_25th > 36) {
      errors.push(`Invalid act_25th: ${record.act_25th} (must be 1-36)`);
    }
    if (record.act_75th < 1 || record.act_75th > 36) {
      errors.push(`Invalid act_75th: ${record.act_75th} (must be 1-36)`);
    }
    if (record.act_25th && record.act_75th && record.act_25th > record.act_75th) {
      errors.push(`Invalid ACT range: 25th (${record.act_25th}) > 75th (${record.act_75th})`);
    }
  }

  return errors;
}

/**
 * Update a single school record
 */
async function updateSchool(record) {
  const updateData = {};

  // Add fields that have values
  if (record.acceptance_rate !== null) {
    updateData.acceptance_rate = record.acceptance_rate;
  }

  if (record.sat_25th !== null) {
    updateData.sat_25 = record.sat_25th;
  }

  if (record.sat_75th !== null) {
    updateData.sat_75 = record.sat_75th;
  }

  if (record.act_25th !== null) {
    updateData.act_25 = record.act_25th;
  }

  if (record.act_75th !== null) {
    updateData.act_75 = record.act_75th;
  }

  // Update data_source metadata
  updateData.last_updated = new Date().toISOString();

  if (CONFIG.DRY_RUN) {
    console.log(`   [DRY RUN] Would update school ${record.school_id}:`, updateData);
    return { success: true, dryRun: true };
  }

  // Perform actual update
  const { data, error } = await supabase
    .from('schools')
    .update(updateData)
    .eq('id', record.school_id);

  if (error) {
    throw error;
  }

  return { success: true, data };
}

/**
 * Process records in batches
 */
async function processRecords(records) {
  console.log(`\n🔄 Processing ${records.length} records...`);

  for (let i = 0; i < records.length; i++) {
    const record = records[i];

    try {
      console.log(`\n[${i + 1}/${records.length}] ${record.school_name}`);

      // Validate record
      const validationErrors = validateRecord(record);
      if (validationErrors.length > 0) {
        console.log(`   ⚠️  Validation errors:`);
        validationErrors.forEach(err => console.log(`      - ${err}`));
        stats.skipped++;
        continue;
      }

      // Update school
      const result = await updateSchool(record);

      if (result.success) {
        if (result.dryRun) {
          console.log(`   ✓ Validated (dry run)`);
        } else {
          console.log(`   ✓ Updated successfully`);
        }

        stats.updated++;

        // Track which fields were updated
        if (record.acceptance_rate !== null) stats.fieldsUpdated.acceptance_rate++;
        if (record.sat_25th !== null || record.sat_75th !== null) stats.fieldsUpdated.sat_ranges++;
        if (record.act_25th !== null || record.act_75th !== null) stats.fieldsUpdated.act_ranges++;
      }

    } catch (error) {
      console.error(`   ❌ Error: ${error.message}`);
      stats.failed++;
    }
  }
}

/**
 * Main import function
 */
async function main() {
  console.log('\n📥 CDS Results Importer');
  console.log('='.repeat(80));

  // Check mode
  if (CONFIG.DRY_RUN) {
    console.log('⚠️  DRY RUN MODE - No changes will be made to database');
    console.log('   Run with --apply flag to actually update database');
  } else {
    console.log('✅ APPLY MODE - Changes will be written to database');
  }
  console.log('='.repeat(80));

  // Check if results file exists
  if (!fs.existsSync(CONFIG.RESULTS_FILE)) {
    console.error('\n❌ Error: Results file not found');
    console.error(`   Expected: ${CONFIG.RESULTS_FILE}`);
    console.error('\n   Run scrape_cds_data.cjs first to generate results.');
    process.exit(1);
  }

  // Load results
  console.log(`\n📂 Loading results from: ${path.basename(CONFIG.RESULTS_FILE)}`);
  const results = JSON.parse(fs.readFileSync(CONFIG.RESULTS_FILE, 'utf8'));

  stats.total = results.length;
  console.log(`   ✓ Loaded ${results.length} records`);

  // Preview data
  console.log('\n📊 Data Preview:');
  const withAcceptanceRate = results.filter(r => r.acceptance_rate !== null).length;
  const withSAT = results.filter(r => r.sat_25th !== null).length;
  const withACT = results.filter(r => r.act_25th !== null).length;

  console.log(`   Records with acceptance_rate: ${withAcceptanceRate}`);
  console.log(`   Records with SAT ranges: ${withSAT}`);
  console.log(`   Records with ACT ranges: ${withACT}`);

  // Show sample
  if (results.length > 0) {
    console.log('\n📄 Sample Record:');
    const sample = results[0];
    console.log(`   School: ${sample.school_name}`);
    console.log(`   ID: ${sample.school_id}`);
    if (sample.acceptance_rate) console.log(`   Acceptance Rate: ${sample.acceptance_rate}%`);
    if (sample.sat_25th) console.log(`   SAT Range: ${sample.sat_25th} - ${sample.sat_75th}`);
    if (sample.act_25th) console.log(`   ACT Range: ${sample.act_25th} - ${sample.act_75th}`);
    if (sample.source_url) console.log(`   Source: ${sample.source_url}`);
  }

  // Confirm if not dry run
  if (!CONFIG.DRY_RUN) {
    console.log('\n⚠️  WARNING: About to update database with scraped data');
    console.log('   Press CTRL+C to cancel, or wait 5 seconds to continue...');
    await new Promise(resolve => setTimeout(resolve, 5000));
    console.log('   Proceeding with import...');
  }

  // Process records
  await processRecords(results);

  // Print summary
  console.log('\n\n' + '='.repeat(80));
  console.log('📊 IMPORT SUMMARY');
  console.log('='.repeat(80));
  console.log(`\nTotal Records: ${stats.total}`);
  console.log(`Updated: ${stats.updated}`);
  console.log(`Skipped: ${stats.skipped}`);
  console.log(`Failed: ${stats.failed}`);

  console.log(`\n📈 Fields Updated:`);
  console.log(`   Acceptance Rates: ${stats.fieldsUpdated.acceptance_rate}`);
  console.log(`   SAT Ranges: ${stats.fieldsUpdated.sat_ranges}`);
  console.log(`   ACT Ranges: ${stats.fieldsUpdated.act_ranges}`);

  if (CONFIG.DRY_RUN) {
    console.log('\n💡 This was a DRY RUN - no changes were made');
    console.log('   Run with --apply to actually update the database:');
    console.log('   node import_cds_results.cjs --apply');
  } else {
    console.log('\n✅ Import Complete!');
    console.log('\n💡 Next Steps:');
    console.log('   1. Verify data in Supabase dashboard');
    console.log('   2. Test matching engine with new acceptance rates');
    console.log('   3. Run validation queries to check data quality');
  }

  console.log('\n' + '='.repeat(80));
}

// Run
main().catch(error => {
  console.error('\n❌ Fatal error:', error);
  console.error(error.stack);
  process.exit(1);
});
