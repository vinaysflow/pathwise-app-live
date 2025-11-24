/**
 * CDS DATA IMPORT & TRANSFORMATION PIPELINE
 *
 * Imports scraped CDS data into Supabase with intelligent transformation:
 * - Handles multiple CDS formats (PDF, HTML, various layouts)
 * - Maps CDS field names to database schema
 * - Merges with existing data (preserves non-null values)
 * - Validates and cleans data before import
 * - Provides detailed import statistics
 *
 * Usage:
 *   node scripts/import_cds_data.cjs
 *   node scripts/import_cds_data.cjs --dry-run
 *   node scripts/import_cds_data.cjs --file custom_results.json
 */

require('dotenv').config();
const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');

// ============================================================================
// CONFIGURATION
// ============================================================================

const DEFAULT_RESULTS_FILE = 'scripts/scraped_data/cds_results.json';

// Field mapping: CDS format → Database schema
const FIELD_MAPPING = {
  // Acceptance data
  'acceptance_rate': 'acceptance_rate',
  'total_applicants': null, // Not in DB schema (used for calculation)
  'total_admitted': null,   // Not in DB schema (used for calculation)
  'total_enrolled': null,   // Not in DB schema (used for calculation)

  // SAT scores
  'sat_25th': 'sat_25th',
  'sat_75th': 'sat_75th',
  'sat_math_25th': null,    // Could map to separate field if available
  'sat_math_75th': null,
  'sat_ebrw_25th': null,
  'sat_ebrw_75th': null,

  // ACT scores
  'act_25th': 'act_25th',
  'act_75th': 'act_75th',
  'act_english_25th': null,
  'act_english_75th': null,
  'act_math_25th': null,
  'act_math_75th': null,

  // GPA data
  'gpa_avg': 'gpa_lower',      // Map average to lower (approximation)
  'gpa_median': 'gpa_upper',   // Map median to upper (approximation)
};

// ============================================================================
// COMMAND LINE ARGS
// ============================================================================

function parseArgs() {
  const args = process.argv.slice(2);

  const dryRun = args.includes('--dry-run');

  const fileIndex = args.indexOf('--file');
  const resultsFile = fileIndex >= 0 && args[fileIndex + 1]
    ? args[fileIndex + 1]
    : DEFAULT_RESULTS_FILE;

  return { dryRun, resultsFile };
}

// ============================================================================
// DATA TRANSFORMATION
// ============================================================================

/**
 * Transform CDS data to database schema
 */
function transformCDSData(cdsRecord) {
  const transformed = {
    id: cdsRecord.school_id,
    updates: {},
    metadata: {
      source: 'CDS',
      confidence: cdsRecord.confidence_score,
      extraction_date: new Date().toISOString(),
      cds_url: cdsRecord.cds_url,
    }
  };

  // Map fields to database schema
  for (const [cdsField, dbField] of Object.entries(FIELD_MAPPING)) {
    if (dbField && cdsRecord.extracted_data && cdsRecord.extracted_data[cdsField] !== null) {
      transformed.updates[dbField] = cdsRecord.extracted_data[cdsField];
    }
  }

  // Special handling: Calculate composite SAT if we have math + EBRW
  if (cdsRecord.extracted_data) {
    const { sat_math_25th, sat_ebrw_25th, sat_math_75th, sat_ebrw_75th } = cdsRecord.extracted_data;

    if (sat_math_25th && sat_ebrw_25th && !transformed.updates.sat_25th) {
      transformed.updates.sat_25th = sat_math_25th + sat_ebrw_25th;
    }

    if (sat_math_75th && sat_ebrw_75th && !transformed.updates.sat_75th) {
      transformed.updates.sat_75th = sat_math_75th + sat_ebrw_75th;
    }
  }

  return transformed;
}

/**
 * Merge new data with existing data (preserve existing non-null values)
 */
async function mergeWithExisting(supabase, schoolId, newData) {
  const { data: existing, error } = await supabase
    .from('schools')
    .select('*')
    .eq('id', schoolId)
    .single();

  if (error || !existing) {
    return newData; // No existing data, use new data as-is
  }

  const merged = { ...newData };

  // For each field, keep existing value if:
  // 1. Existing value is not null
  // 2. New value is null
  // 3. OR existing value has higher priority (from better source)
  for (const field of Object.keys(newData)) {
    if (existing[field] !== null && existing[field] !== undefined) {
      // Keep existing if new is null/undefined
      if (newData[field] === null || newData[field] === undefined) {
        merged[field] = existing[field];
      }
      // Otherwise, prefer CDS data (more authoritative)
    }
  }

  return merged;
}

// ============================================================================
// IMPORT PIPELINE
// ============================================================================

async function importCDSData() {
  const { dryRun, resultsFile } = parseArgs();

  console.log('\n📥 CDS DATA IMPORT PIPELINE\n');
  console.log('═'.repeat(70));
  console.log(`Mode: ${dryRun ? 'DRY RUN (no changes)' : 'LIVE (will update database)'}`);
  console.log(`Source: ${resultsFile}`);
  console.log('═'.repeat(70) + '\n');

  // Step 1: Load scraped data
  console.log('📂 Loading scraped CDS data...');

  if (!fs.existsSync(resultsFile)) {
    console.error(`❌ Results file not found: ${resultsFile}`);
    console.error('   Run the scraper first: node scripts/production_cds_scraper.cjs');
    process.exit(1);
  }

  const rawData = fs.readFileSync(resultsFile, 'utf-8');
  const scrapedData = JSON.parse(rawData);

  console.log(`   ✅ Loaded ${scrapedData.schools ? scrapedData.schools.length : 0} schools\n`);

  // Step 2: Initialize Supabase
  const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY
  );

  // Step 3: Transform and import data
  console.log('🔄 Transforming and importing data...\n');

  const stats = {
    total: scrapedData.schools ? scrapedData.schools.length : 0,
    successful: 0,
    failed: 0,
    skipped: 0,
    fieldsUpdated: {
      acceptance_rate: 0,
      sat_25th: 0,
      sat_75th: 0,
      act_25th: 0,
      act_75th: 0,
      gpa_lower: 0,
      gpa_upper: 0,
    }
  };

  for (const school of (scrapedData.schools || [])) {
    try {
      // Skip if extraction failed or confidence too low
      if (!school.success || school.confidence_score < 30) {
        stats.skipped++;
        if (stats.skipped <= 5) {
          console.log(`   ⏭️  ${school.school_name || 'Unknown'}: Skipped (confidence: ${school.confidence_score}%)`);
        }
        continue;
      }

      // Transform CDS data to DB schema
      const transformed = transformCDSData(school);

      if (Object.keys(transformed.updates).length === 0) {
        stats.skipped++;
        continue;
      }

      // Merge with existing data if not dry run
      let finalData = transformed.updates;
      if (!dryRun) {
        finalData = await mergeWithExisting(supabase, school.school_id, transformed.updates);
      }

      // Track which fields we're updating
      for (const field of Object.keys(finalData)) {
        if (stats.fieldsUpdated[field] !== undefined) {
          stats.fieldsUpdated[field]++;
        }
      }

      // Update database (if not dry run)
      if (!dryRun) {
        const { error } = await supabase
          .from('schools')
          .update(finalData)
          .eq('id', school.school_id);

        if (error) {
          console.error(`   ❌ ${school.school_name}: ${error.message}`);
          stats.failed++;
          continue;
        }
      }

      stats.successful++;

      // Show sample of successful imports
      if (stats.successful <= 10) {
        const updatedFields = Object.keys(finalData).join(', ');
        console.log(`   ✅ ${school.school_name} (${school.confidence_score}% confidence)`);
        console.log(`      Updated: ${updatedFields}`);
      }

    } catch (error) {
      console.error(`   ❌ ${school.school_name || 'Unknown'}: ${error.message}`);
      stats.failed++;
    }
  }

  // Step 4: Display statistics
  console.log('\n' + '─'.repeat(70));
  console.log('\n📊 IMPORT SUMMARY\n');
  console.log(`Total records processed: ${stats.total}`);
  console.log(`Successfully imported: ${stats.successful} ✅`);
  console.log(`Failed: ${stats.failed} ❌`);
  console.log(`Skipped (low confidence): ${stats.skipped} ⏭️`);
  console.log();
  console.log('Fields updated:');
  for (const [field, count] of Object.entries(stats.fieldsUpdated)) {
    if (count > 0) {
      console.log(`  - ${field}: ${count}`);
    }
  }

  if (dryRun) {
    console.log('\n⚠️  DRY RUN - No changes made to database');
    console.log('   Run without --dry-run to apply changes\n');
  } else {
    console.log('\n✅ Import complete!\n');

    // Calculate expected coverage improvement
    const acceptanceRateUpdates = stats.fieldsUpdated.acceptance_rate;
    if (acceptanceRateUpdates > 0) {
      console.log(`📈 Estimated coverage improvement:`);
      console.log(`   Acceptance rate: +${acceptanceRateUpdates} schools\n`);
    }
  }
}

// Run import
importCDSData()
  .then(() => process.exit(0))
  .catch(error => {
    console.error('\n❌ Fatal error:', error);
    process.exit(1);
  });
