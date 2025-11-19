/**
 * ============================================================================
 * Production CDS Scraper - Full Dataset Enrichment
 * ============================================================================
 *
 * Orchestrates full-scale CDS scraping with:
 * - Tier-based incremental scraping (manual → top 200 → public → private)
 * - Checkpointing and resume capability
 * - Real-time validation
 * - Progress tracking
 * - Error handling and retry logic
 *
 * Usage:
 *   node scripts/runProductionScrape.cjs              # Start from beginning
 *   node scripts/runProductionScrape.cjs --resume     # Resume from checkpoint
 *   node scripts/runProductionScrape.cjs --tier=1     # Run specific tier only
 */

// Load environment variables
require('dotenv').config();

const { createClient } = require('@supabase/supabase-js');
const CDSScraper = require('./data-import/scrapers/cdsScraper.cjs');
const fs = require('fs');
const path = require('path');

// Supabase configuration
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://ddrvxtyhgrvwdkfrqzwk.supabase.co';
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRkcnZ4dHloZ3J2d2RrZnJxendrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzMzNjgxODQsImV4cCI6MjA0ODk0NDE4NH0.nB1hnV_1qV98Xw2WOGVO37iZtJOd2rQLiNMBWkFdlS0';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Configuration
const CONFIG = {
  maxConcurrent: 3,
  timeout: 15000,
  maxRetries: 2,
  delayBetweenBatches: 2000,
  batchSize: 100,
  checkpointDir: path.join(__dirname, '../data/checkpoints'),
  progressFile: path.join(__dirname, '../data/scrape_progress.json'),
  resultsDir: path.join(__dirname, '../data/scrape_results')
};

// Tier definitions
const TIERS = {
  1: {
    name: 'Manual Mapping Schools',
    description: 'Top 50 universities with verified CDS URLs',
    risk: 'LOW',
    filter: (schools, manualMapping) => {
      return schools.filter(s => manualMapping[s.name]);
    },
    expectedCount: 50
  },
  2: {
    name: 'Top 200 Universities',
    description: 'Highly ranked schools (likely to have CDS)',
    risk: 'LOW',
    filter: (schools) => {
      // Filter by acceptance rate as proxy for ranking
      return schools
        .filter(s => s.acceptance_rate && s.acceptance_rate < 30)
        .slice(0, 200);
    },
    expectedCount: 200
  },
  3: {
    name: 'Public Universities',
    description: 'State schools (better CDS compliance)',
    risk: 'MEDIUM',
    filter: (schools) => {
      return schools.filter(s =>
        s.school_type === 'public' ||
        s.control === 'Public' ||
        (s.name && (
          s.name.includes('State University') ||
          s.name.includes('University of') ||
          s.name.match(/\b(UC|CSU|SUNY|UNC)\b/i)
        ))
      );
    },
    expectedCount: 100 // Adjusted for actual dataset size
  },
  4: {
    name: 'Private Universities',
    description: 'Private institutions',
    risk: 'HIGH',
    filter: (schools) => {
      return schools.filter(s =>
        s.school_type === 'private' ||
        s.control === 'Private' ||
        (!s.school_type && !s.control)
      );
    },
    expectedCount: 229 // Adjusted for actual dataset size
  }
};

class ProductionScraper {
  constructor() {
    this.scraper = new CDSScraper({
      timeout: CONFIG.timeout,
      maxRetries: CONFIG.maxRetries,
      googleApiKey: process.env.GOOGLE_API_KEY,
      googleSearchEngineId: process.env.GOOGLE_SEARCH_ENGINE_ID
    });

    this.progress = {
      currentTier: 1,
      totalSchools: 0,
      scrapedSchools: 0,
      successfulScrapes: 0,
      failedScrapes: 0,
      startTime: null,
      errors: []
    };

    this.ensureDirectories();
  }

  /**
   * Ensure required directories exist
   */
  ensureDirectories() {
    [CONFIG.checkpointDir, CONFIG.resultsDir, path.dirname(CONFIG.progressFile)].forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }

  /**
   * Load progress from file (for resume)
   */
  loadProgress() {
    if (fs.existsSync(CONFIG.progressFile)) {
      const data = JSON.parse(fs.readFileSync(CONFIG.progressFile, 'utf8'));
      console.log(`📋 Resuming from tier ${data.currentTier}, ${data.scrapedSchools} schools completed\n`);
      return data;
    }
    return null;
  }

  /**
   * Save progress to file
   */
  saveProgress() {
    fs.writeFileSync(CONFIG.progressFile, JSON.stringify(this.progress, null, 2));
  }

  /**
   * Fetch all schools from database
   */
  async fetchSchools() {
    console.log('📥 Fetching schools from database...\n');

    const { data: schools, error } = await supabase
      .from('schools')
      .select('*')
      .order('id');

    if (error) throw error;

    console.log(`✓ Fetched ${schools.length} schools\n`);
    return schools;
  }

  /**
   * Scrape a single tier
   */
  async scrapeTier(tierNumber, schools, isResume = false) {
    const tier = TIERS[tierNumber];

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`📦 TIER ${tierNumber}: ${tier.name}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`Description: ${tier.description}`);
    console.log(`Risk Level: ${tier.risk}`);
    console.log(`Expected: ~${tier.expectedCount} schools\n`);

    // Filter schools for this tier
    const tierSchools = tier.filter(schools, this.scraper.manualMapping);

    console.log(`✓ Found ${tierSchools.length} schools in this tier\n`);

    if (tierSchools.length === 0) {
      console.log('⚠️  No schools found for this tier, skipping...\n');
      return [];
    }

    // Load checkpoint if resuming
    let startIndex = 0;
    const checkpointFile = path.join(CONFIG.checkpointDir, `tier${tierNumber}_progress.json`);

    if (isResume && fs.existsSync(checkpointFile)) {
      const checkpoint = JSON.parse(fs.readFileSync(checkpointFile, 'utf8'));
      startIndex = checkpoint.lastIndex + 1;
      console.log(`📋 Resuming from school ${startIndex + 1}/${tierSchools.length}\n`);
    }

    // Scrape in batches
    const results = [];
    let batchNumber = Math.floor(startIndex / CONFIG.batchSize) + 1;

    for (let i = startIndex; i < tierSchools.length; i += CONFIG.batchSize) {
      const batch = tierSchools.slice(i, i + CONFIG.batchSize);
      const batchSize = batch.length;

      console.log(`\n🔄 Batch ${batchNumber} (Schools ${i + 1}-${i + batchSize} of ${tierSchools.length})\n`);

      // Scrape batch
      const batchResults = await this.scraper.scrapeBatch(batch, {
        maxConcurrent: CONFIG.maxConcurrent,
        onProgress: (completed, total) => {
          process.stdout.write(`\r  Progress: ${completed}/${total} schools`);
        }
      });

      process.stdout.write('\n\n');

      results.push(...batchResults);

      // Update progress
      this.progress.scrapedSchools += batchSize;
      this.progress.successfulScrapes += batchResults.filter(r => r.cds_found).length;
      this.progress.failedScrapes += batchResults.filter(r => !r.cds_found).length;

      // Save checkpoint
      fs.writeFileSync(checkpointFile, JSON.stringify({
        tierNumber,
        lastIndex: i + batchSize - 1,
        timestamp: new Date().toISOString()
      }, null, 2));

      this.saveProgress();

      // Batch statistics
      const foundInBatch = batchResults.filter(r => r.cds_found).length;
      console.log(`  ✓ Batch complete: ${foundInBatch}/${batchSize} CDS URLs found`);
      console.log(`  📊 Overall: ${this.progress.successfulScrapes}/${this.progress.scrapedSchools} (${(this.progress.successfulScrapes / this.progress.scrapedSchools * 100).toFixed(1)}%)\n`);

      // Rate limiting between batches
      if (i + CONFIG.batchSize < tierSchools.length) {
        await this.sleep(CONFIG.delayBetweenBatches);
      }

      batchNumber++;
    }

    // Save tier results
    const tierResultsFile = path.join(CONFIG.resultsDir, `tier${tierNumber}_results.json`);
    fs.writeFileSync(tierResultsFile, JSON.stringify(results, null, 2));

    console.log(`\n✅ Tier ${tierNumber} complete!`);
    console.log(`   CDS URLs found: ${results.filter(r => r.cds_found).length}/${results.length}`);
    console.log(`   Saved to: ${path.basename(tierResultsFile)}\n`);

    return results;
  }

  /**
   * Run full production scrape
   */
  async run(options = {}) {
    const { resume = false, specificTier = null } = options;

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🚀 PRODUCTION CDS SCRAPER');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    this.progress.startTime = new Date().toISOString();

    try {
      // Load progress if resuming
      if (resume) {
        const savedProgress = this.loadProgress();
        if (savedProgress) {
          this.progress = { ...this.progress, ...savedProgress };
        }
      }

      // Fetch all schools
      const schools = await this.fetchSchools();
      this.progress.totalSchools = schools.length;

      // Determine which tiers to run
      const tiersToRun = specificTier
        ? [specificTier]
        : resume
          ? Object.keys(TIERS).filter(t => parseInt(t) >= this.progress.currentTier)
          : Object.keys(TIERS);

      console.log(`📋 Running tiers: ${tiersToRun.join(', ')}\n`);

      // Run each tier
      const allResults = [];

      for (const tierNum of tiersToRun) {
        const tierNumber = parseInt(tierNum);
        this.progress.currentTier = tierNumber;

        const results = await this.scrapeTier(
          tierNumber,
          schools,
          resume && tierNumber === this.progress.currentTier
        );

        allResults.push(...results);

        // Run validation after each tier
        await this.validateResults(results);
      }

      // Final summary
      this.printFinalSummary(allResults);

      // Save final results
      const finalResultsFile = path.join(CONFIG.resultsDir, 'final_results.json');
      fs.writeFileSync(finalResultsFile, JSON.stringify({
        metadata: {
          totalSchools: this.progress.totalSchools,
          scrapedSchools: this.progress.scrapedSchools,
          successfulScrapes: this.progress.successfulScrapes,
          successRate: (this.progress.successfulScrapes / this.progress.scrapedSchools * 100).toFixed(1) + '%',
          startTime: this.progress.startTime,
          endTime: new Date().toISOString()
        },
        results: allResults,
        statistics: this.scraper.getStatistics(allResults)
      }, null, 2));

      console.log(`\n💾 Saved final results to: ${path.basename(finalResultsFile)}\n`);

      return allResults;

    } catch (error) {
      console.error('\n❌ Fatal error:', error.message);
      console.error(error.stack);

      this.progress.errors.push({
        timestamp: new Date().toISOString(),
        error: error.message,
        stack: error.stack
      });

      this.saveProgress();
      throw error;
    }
  }

  /**
   * Validate results after each tier
   */
  async validateResults(results) {
    console.log('🔍 Running validation checks...\n');

    const issues = [];

    results.forEach(result => {
      if (result.cds_data) {
        const data = result.cds_data;

        // Check acceptance rate
        if (data.acceptance_rate !== null && (data.acceptance_rate < 0 || data.acceptance_rate > 100)) {
          issues.push({
            school: result.name,
            field: 'acceptance_rate',
            value: data.acceptance_rate,
            issue: 'Out of range (0-100)'
          });
        }

        // Check SAT scores
        if (data.sat_25th !== null && (data.sat_25th < 400 || data.sat_25th > 1600)) {
          issues.push({
            school: result.name,
            field: 'sat_25th',
            value: data.sat_25th,
            issue: 'Out of range (400-1600)'
          });
        }

        if (data.sat_75th !== null && (data.sat_75th < 400 || data.sat_75th > 1600)) {
          issues.push({
            school: result.name,
            field: 'sat_75th',
            value: data.sat_75th,
            issue: 'Out of range (400-1600)'
          });
        }

        // Check ACT scores
        if (data.act_25th !== null && (data.act_25th < 1 || data.act_25th > 36)) {
          issues.push({
            school: result.name,
            field: 'act_25th',
            value: data.act_25th,
            issue: 'Out of range (1-36)'
          });
        }

        if (data.act_75th !== null && (data.act_75th < 1 || data.act_75th > 36)) {
          issues.push({
            school: result.name,
            field: 'act_75th',
            value: data.act_75th,
            issue: 'Out of range (1-36)'
          });
        }
      }
    });

    if (issues.length > 0) {
      console.log(`⚠️  Found ${issues.length} validation issues:\n`);
      issues.slice(0, 5).forEach(issue => {
        console.log(`  ${issue.school}: ${issue.field} = ${issue.value} (${issue.issue})`);
      });
      if (issues.length > 5) {
        console.log(`  ... and ${issues.length - 5} more\n`);
      }
    } else {
      console.log('✅ All validation checks passed!\n');
    }
  }

  /**
   * Print final summary
   */
  printFinalSummary(results) {
    const stats = this.scraper.getStatistics(results);

    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📊 FINAL SUMMARY');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    console.log(`🏫 Total Schools Scraped: ${stats.total_schools}`);
    console.log(`✅ CDS URLs Found: ${stats.cds_found} (${(stats.cds_found / stats.total_schools * 100).toFixed(1)}%)`);
    console.log(`❌ Not Found: ${stats.cds_not_found} (${(stats.cds_not_found / stats.total_schools * 100).toFixed(1)}%)\n`);

    console.log('📈 DATA EXTRACTED:');
    console.log(`  Acceptance Rates: ${stats.acceptance_rate_found} (${(stats.acceptance_rate_found / stats.total_schools * 100).toFixed(1)}%)`);
    console.log(`  SAT Scores: ${stats.sat_scores_found} (${(stats.sat_scores_found / stats.total_schools * 100).toFixed(1)}%)`);
    console.log(`  ACT Scores: ${stats.act_scores_found} (${(stats.act_scores_found / stats.total_schools * 100).toFixed(1)}%)`);
    console.log(`  Enrollment: ${stats.enrollment_found} (${(stats.enrollment_found / stats.total_schools * 100).toFixed(1)}%)\n`);

    const duration = Date.now() - new Date(this.progress.startTime).getTime();
    const durationMin = (duration / 1000 / 60).toFixed(1);

    console.log(`⏱️  Duration: ${durationMin} minutes`);
    console.log(`❌ Errors: ${stats.errors}\n`);

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  }

  /**
   * Helper: Sleep function
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

/**
 * Main execution
 */
async function main() {
  const args = process.argv.slice(2);
  const resume = args.includes('--resume');
  const tierArg = args.find(arg => arg.startsWith('--tier='));
  const specificTier = tierArg ? parseInt(tierArg.split('=')[1]) : null;

  const scraper = new ProductionScraper();

  try {
    await scraper.run({ resume, specificTier });

    console.log('✅ Production scrape completed successfully!\n');
    console.log('Next steps:');
    console.log('  1. Review results: cat data/scrape_results/final_results.json | jq');
    console.log('  2. Merge data: node scripts/mergeScrapedData.cjs');
    console.log('  3. Validate: node scripts/test_baseline_metrics.cjs --compare\n');

    process.exit(0);

  } catch (error) {
    console.error('❌ Production scrape failed\n');
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = ProductionScraper;
