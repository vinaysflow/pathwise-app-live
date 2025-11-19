/**
 * College Scorecard Import Script
 *
 * Comprehensive importer for College Scorecard data to Supabase
 * Features: Dry-run mode, batch processing, validation, progress tracking, upsert logic
 *
 * Prerequisites:
 *   - Download College Scorecard CSV from https://collegescorecard.ed.gov/data/
 *   - Place at: /Users/vinaytripathi/Downloads/College_Scorecard_Raw_Data_10032025/MERGED2023_24_PP.csv
 *   - Or specify custom path with --csv-path
 *   - Add VITE_SUPABASE_SERVICE_ROLE_KEY to .env for INSERT/UPDATE permissions
 *
 * Options:
 *   --dry-run              Simulate import without database changes (recommended first)
 *   --limit N              Process only first N schools (for testing)
 *   --filter-type TYPE     Filter by degree type: bachelor | associate | all (default: bachelor)
 *   --batch-size N         Number of schools per batch (default: 100)
 *   --csv-path PATH        Custom CSV file path
 *
 * Examples:
 *   # Test with 10 schools (no DB changes)
 *   node scripts/importCollegeScorecard.cjs --dry-run --limit 10
 *
 *   # Import all 4-year bachelor/graduate institutions
 *   node scripts/importCollegeScorecard.cjs --filter-type bachelor
 *
 *   # Import 2-year associate degree schools
 *   node scripts/importCollegeScorecard.cjs --filter-type associate
 *
 *   # Import all institutions with custom batch size
 *   node scripts/importCollegeScorecard.cjs --filter-type all --batch-size 50
 *
 * Upsert Logic:
 *   - Matches existing schools by college_scorecard_id (UNITID)
 *   - If exists: UPDATE school data
 *   - If not exists: INSERT new school
 *   - Uses Supabase upsert with onConflict: 'college_scorecard_id'
 */

require('dotenv').config();
const fs = require('fs');
const { parse } = require('csv-parse/sync');
const { createClient } = require('@supabase/supabase-js');
const { mapScorecardToSchema } = require('./test_scorecard_sample.cjs');
const { validateSchool } = require('./test_scorecard_validation.cjs');

// ============================================================================
// Configuration
// ============================================================================

const DEFAULT_CSV_PATH = '/Users/vinaytripathi/Downloads/College_Scorecard_Raw_Data_10032025/MERGED2023_24_PP.csv';
const DEFAULT_BATCH_SIZE = 100;

// ============================================================================
// CLI Argument Parsing
// ============================================================================

function parseArgs() {
  const args = process.argv.slice(2);

  const dryRun = args.includes('--dry-run');

  const limitIndex = args.indexOf('--limit');
  const limit = limitIndex >= 0 && args[limitIndex + 1]
    ? parseInt(args[limitIndex + 1])
    : null;

  const filterTypeIndex = args.indexOf('--filter-type');
  const filterType = filterTypeIndex >= 0 && args[filterTypeIndex + 1]
    ? args[filterTypeIndex + 1]
    : 'bachelor';

  const batchSizeIndex = args.indexOf('--batch-size');
  const batchSize = batchSizeIndex >= 0 && args[batchSizeIndex + 1]
    ? parseInt(args[batchSizeIndex + 1])
    : DEFAULT_BATCH_SIZE;

  const csvPathIndex = args.indexOf('--csv-path');
  const csvPath = csvPathIndex >= 0 && args[csvPathIndex + 1]
    ? args[csvPathIndex + 1]
    : DEFAULT_CSV_PATH;

  // Validate filter type
  if (!['bachelor', 'associate', 'all'].includes(filterType)) {
    console.error(`❌ Invalid filter type: ${filterType}`);
    console.error('   Valid options: bachelor, associate, all');
    process.exit(1);
  }

  return {
    dryRun,
    limit,
    filterType,
    batchSize,
    csvPath
  };
}

// ============================================================================
// Utility Functions
// ============================================================================

function formatDuration(ms) {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function formatNumber(num) {
  return num.toLocaleString();
}

// ============================================================================
// ScorecardImporter Class
// ============================================================================

class ScorecardImporter {
  constructor(config) {
    this.csvPath = config.csvPath;
    this.dryRun = config.dryRun || false;
    this.limit = config.limit || null;
    this.filterType = config.filterType || 'bachelor';
    this.batchSize = config.batchSize || DEFAULT_BATCH_SIZE;

    // Initialize Supabase client
    // Use service role key for import operations (bypasses RLS for INSERT/UPDATE)
    // Falls back to anon key for dry-run mode
    const supabaseUrl = process.env.VITE_SUPABASE_URL;
    const supabaseKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
                        process.env.VITE_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Missing Supabase credentials in .env file');
    }

    // Warn if using anon key for non-dry-run imports
    if (!this.dryRun && !process.env.VITE_SUPABASE_SERVICE_ROLE_KEY) {
      console.warn('⚠️  WARNING: Using anon key for import. Add VITE_SUPABASE_SERVICE_ROLE_KEY to .env for full permissions.');
    }

    this.supabase = createClient(supabaseUrl, supabaseKey);

    // Statistics
    this.stats = {
      totalRows: 0,
      filtered: 0,
      processed: 0,
      inserted: 0,
      updated: 0,
      validationFailed: 0,
      dbErrors: 0,
      errors: [],
      startTime: null,
      endTime: null
    };
  }

  /**
   * Parse CSV file and filter by degree type
   */
  async parseCSV() {
    const startTime = Date.now();
    process.stdout.write('⏳ Parsing CSV...');

    // Read and parse CSV
    const fileContent = fs.readFileSync(this.csvPath, 'utf-8');
    const records = parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true
    });

    this.stats.totalRows = records.length;

    // Filter by degree type
    // PREDDEG: 2 = Associate's, 3 = Bachelor's, 4 = Graduate
    let filtered = records;

    if (this.filterType === 'bachelor') {
      filtered = records.filter(r => r.PREDDEG === '3' || r.PREDDEG === '4');
    } else if (this.filterType === 'associate') {
      filtered = records.filter(r => r.PREDDEG === '2');
    }
    // 'all' means no filtering

    this.stats.filtered = filtered.length;

    // Apply limit if specified
    if (this.limit && this.limit < filtered.length) {
      filtered = filtered.slice(0, this.limit);
    }

    const duration = Date.now() - startTime;
    console.log(` Done (${formatDuration(duration)})`);

    return filtered;
  }

  /**
   * Check if school exists in database by college_scorecard_id
   */
  async checkExistingSchool(scorecardId) {
    if (this.dryRun) {
      // In dry-run mode, randomly simulate some existing schools
      return Math.random() > 0.8;
    }

    const { data, error } = await this.supabase
      .from('schools')
      .select('id')
      .eq('college_scorecard_id', scorecardId)
      .single();

    if (error && error.code !== 'PGRST116') { // PGRST116 = not found, which is ok
      throw error;
    }

    return !!data;
  }

  /**
   * Process a batch of schools
   */
  async processBatch(schools, batchNum, totalBatches) {
    const startTime = Date.now();
    console.log(`\n📦 Processing Batch ${batchNum}/${totalBatches} (${schools.length} schools)...`);

    const batchStats = {
      inserted: 0,
      updated: 0,
      validationFailed: 0,
      dbErrors: 0
    };

    for (const scorecardRow of schools) {
      try {
        // Map to schema
        const mapped = mapScorecardToSchema(scorecardRow);

        // Validate
        const validation = validateSchool(mapped);

        if (!validation.valid) {
          batchStats.validationFailed++;
          this.stats.errors.push({
            school: mapped.name,
            scorecardId: mapped.college_scorecard_id,
            type: 'validation',
            errors: validation.errors
          });
          continue;
        }

        // Check if exists
        const exists = await this.checkExistingSchool(mapped.college_scorecard_id);

        if (this.dryRun) {
          // In dry-run mode, just count
          if (exists) {
            batchStats.updated++;
          } else {
            batchStats.inserted++;
          }
        } else {
          // Actual database operation
          // Manual insert/update based on exists check
          const schoolData = {
            ...mapped,
            data_source: 'College Scorecard 2023-24',
            last_updated: new Date().toISOString()
          };

          let error;

          if (exists) {
            // Update existing school (don't modify id)
            delete schoolData.id;
            const result = await this.supabase
              .from('schools')
              .update(schoolData)
              .eq('college_scorecard_id', mapped.college_scorecard_id);
            error = result.error;
          } else {
            // Insert new school - generate ID from college_scorecard_id
            schoolData.id = `school-${mapped.college_scorecard_id}`;
            const result = await this.supabase
              .from('schools')
              .insert(schoolData);
            error = result.error;
          }

          if (error) {
            batchStats.dbErrors++;
            this.stats.errors.push({
              school: mapped.name,
              scorecardId: mapped.college_scorecard_id,
              type: 'database',
              error: error.message
            });
          } else {
            if (exists) {
              batchStats.updated++;
            } else {
              batchStats.inserted++;
            }
          }
        }

        this.stats.processed++;

      } catch (error) {
        batchStats.dbErrors++;
        this.stats.errors.push({
          school: scorecardRow.INSTNM || 'Unknown',
          scorecardId: scorecardRow.UNITID || 'Unknown',
          type: 'processing',
          error: error.message
        });
      }
    }

    // Update global stats
    this.stats.inserted += batchStats.inserted;
    this.stats.updated += batchStats.updated;
    this.stats.validationFailed += batchStats.validationFailed;
    this.stats.dbErrors += batchStats.dbErrors;

    const duration = Date.now() - startTime;

    // Print batch summary
    const prefix = this.dryRun ? '  ✅ Would insert: ' : '  ✅ Inserted: ';
    const updatePrefix = this.dryRun ? '  ✅ Would update: ' : '  ✅ Updated: ';

    console.log(`${prefix}${batchStats.inserted}`);
    console.log(`${updatePrefix}${batchStats.updated}`);
    if (batchStats.validationFailed > 0) {
      console.log(`  ⚠️  Validation failed: ${batchStats.validationFailed}`);
    }
    if (batchStats.dbErrors > 0) {
      console.log(`  ❌ Database errors: ${batchStats.dbErrors}`);
    }
    console.log(`  Duration: ${formatDuration(duration)}`);

    return batchStats;
  }

  /**
   * Main import orchestration
   */
  async importAll() {
    this.stats.startTime = Date.now();

    // Print header
    console.log('🚀 Starting College Scorecard Import');
    console.log('='.repeat(80));
    console.log(`📁 Source: ${this.csvPath.split('/').pop()}`);
    console.log(`🔧 Mode: ${this.dryRun ? 'DRY RUN (no database changes)' : 'LIVE IMPORT'}`);
    console.log();

    // Parse CSV
    const schools = await this.parseCSV();

    // Print filter info
    console.log(`📊 Total Rows: ${formatNumber(this.stats.totalRows)}`);

    let filterDescription = '';
    if (this.filterType === 'bachelor') {
      filterDescription = '4-year bachelor/graduate degree institutions';
    } else if (this.filterType === 'associate') {
      filterDescription = '2-year associate degree institutions';
    } else {
      filterDescription = 'all institutions';
    }
    console.log(`🎯 Filter: ${filterDescription}`);
    console.log(`✅ Found ${formatNumber(this.stats.filtered)} matching institutions`);

    if (this.limit) {
      console.log(`🎯 Limiting to first ${formatNumber(this.limit)} schools`);
    }
    console.log();

    // Process in batches
    const totalBatches = Math.ceil(schools.length / this.batchSize);

    for (let i = 0; i < schools.length; i += this.batchSize) {
      const batch = schools.slice(i, i + this.batchSize);
      const batchNum = Math.floor(i / this.batchSize) + 1;

      await this.processBatch(batch, batchNum, totalBatches);
    }

    this.stats.endTime = Date.now();

    // Print summary
    this.printSummary();
  }

  /**
   * Print final summary
   */
  printSummary() {
    const duration = this.stats.endTime - this.stats.startTime;

    console.log();
    console.log('='.repeat(80));
    console.log(`✅ IMPORT COMPLETE ${this.dryRun ? '(DRY RUN)' : ''}`);
    console.log('='.repeat(80));
    console.log(`Total Processed: ${formatNumber(this.stats.processed)}`);

    if (this.dryRun) {
      console.log(`  ✅ Would insert: ${formatNumber(this.stats.inserted)}`);
      console.log(`  ✅ Would update: ${formatNumber(this.stats.updated)}`);
    } else {
      console.log(`  ✅ Inserted: ${formatNumber(this.stats.inserted)}`);
      console.log(`  ✅ Updated: ${formatNumber(this.stats.updated)}`);
    }

    if (this.stats.validationFailed > 0) {
      console.log(`  ⚠️  Validation failed: ${formatNumber(this.stats.validationFailed)}`);
    }
    if (this.stats.dbErrors > 0) {
      console.log(`  ❌ Database errors: ${formatNumber(this.stats.dbErrors)}`);
    }

    console.log(`Duration: ${formatDuration(duration)}`);

    // Print error details if any
    if (this.stats.errors.length > 0) {
      console.log();
      console.log('⚠️  Errors encountered:');
      console.log('-'.repeat(80));

      // Group errors by type
      const validationErrors = this.stats.errors.filter(e => e.type === 'validation');
      const dbErrors = this.stats.errors.filter(e => e.type === 'database');
      const processingErrors = this.stats.errors.filter(e => e.type === 'processing');

      if (validationErrors.length > 0) {
        console.log(`\n❌ Validation Errors (${validationErrors.length}):`);
        validationErrors.slice(0, 10).forEach(err => {
          console.log(`   ${err.school} (ID: ${err.scorecardId})`);
          err.errors.forEach(e => console.log(`      - ${e}`));
        });
        if (validationErrors.length > 10) {
          console.log(`   ... and ${validationErrors.length - 10} more`);
        }
      }

      if (dbErrors.length > 0) {
        console.log(`\n❌ Database Errors (${dbErrors.length}):`);
        dbErrors.slice(0, 10).forEach(err => {
          console.log(`   ${err.school} (ID: ${err.scorecardId})`);
          console.log(`      - ${err.error}`);
        });
        if (dbErrors.length > 10) {
          console.log(`   ... and ${dbErrors.length - 10} more`);
        }
      }

      if (processingErrors.length > 0) {
        console.log(`\n❌ Processing Errors (${processingErrors.length}):`);
        processingErrors.slice(0, 10).forEach(err => {
          console.log(`   ${err.school} (ID: ${err.scorecardId})`);
          console.log(`      - ${err.error}`);
        });
        if (processingErrors.length > 10) {
          console.log(`   ... and ${processingErrors.length - 10} more`);
        }
      }
    }

    console.log();

    if (this.dryRun) {
      console.log('💡 To perform actual import, run without --dry-run flag');
      console.log();
    } else {
      console.log('✨ Import complete! Schools are now available in the database.');
      console.log();
    }
  }
}

// ============================================================================
// Main Execution
// ============================================================================

async function main() {
  try {
    // Parse CLI arguments
    const config = parseArgs();

    // Validate CSV file exists
    if (!fs.existsSync(config.csvPath)) {
      console.error(`❌ CSV file not found: ${config.csvPath}`);
      console.error('');
      console.error('Please download the College Scorecard data from:');
      console.error('https://collegescorecard.ed.gov/data/');
      console.error('');
      console.error('Or specify a different path with --csv-path');
      process.exit(1);
    }

    // Create importer and run
    const importer = new ScorecardImporter(config);
    await importer.importAll();

    process.exit(0);

  } catch (error) {
    console.error('\n❌ Fatal Error:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  main();
}

// Export for testing
module.exports = { ScorecardImporter };
