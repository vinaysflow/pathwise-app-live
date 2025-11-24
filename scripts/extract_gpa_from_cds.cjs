#!/usr/bin/env node
/**
 * Extract GPA Data from CDS PDFs
 *
 * Re-processes schools with CDS URLs to extract GPA data
 * using the enhanced CDS scraper with GPA extraction capabilities
 */

const { createClient } = require('@supabase/supabase-js');
const CDSScraper = require('./data-import/scrapers/cdsScraper.cjs');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

const OUTPUT_DIR = path.join(__dirname, '../data');
const CHECKPOINT_FILE = path.join(OUTPUT_DIR, 'gpa_extraction_checkpoint.json');

class GPAExtractor {
  constructor() {
    this.scraper = new CDSScraper({ timeout: 15000, maxRetries: 3 });
    this.stats = {
      total: 0,
      processed: 0,
      gpa_found: 0,
      gpa_not_found: 0,
      errors: 0,
      schools_with_gpa: []
    };
    this.checkpoint = this.loadCheckpoint();
  }

  loadCheckpoint() {
    try {
      if (fs.existsSync(CHECKPOINT_FILE)) {
        return JSON.parse(fs.readFileSync(CHECKPOINT_FILE, 'utf8'));
      }
    } catch (error) {
      console.warn('Could not load checkpoint:', error.message);
    }
    return { processed_ids: [] };
  }

  saveCheckpoint() {
    try {
      fs.writeFileSync(CHECKPOINT_FILE, JSON.stringify(this.checkpoint, null, 2));
    } catch (error) {
      console.error('Failed to save checkpoint:', error.message);
    }
  }

  async fetchSchoolsWithCDS() {
    console.log('📥 Fetching schools from database...\n');

    // Fetch schools that have no GPA data but might have other data sources
    const { data: schools, error } = await supabase
      .from('schools')
      .select('id, name, website, cds_url')
      .or('gpa_lower.is.null,gpa_upper.is.null')
      .not('website', 'is', null)
      .order('enrollment', { ascending: false, nullsFirst: false })
      .limit(500); // Process top 500 schools by enrollment

    if (error) {
      throw new Error(`Failed to fetch schools: ${error.message}`);
    }

    console.log(`   ✓ Found ${schools.length} schools to process`);
    console.log(`   ✓ ${this.checkpoint.processed_ids.length} already processed (resuming)\n`);

    // Filter out already processed schools
    const unprocessed = schools.filter(s => !this.checkpoint.processed_ids.includes(s.id));
    return unprocessed;
  }

  async processSchool(school) {
    this.stats.processed++;
    const progress = `[${this.stats.processed}/${this.stats.total}]`;

    try {
      console.log(`${progress} Processing: ${school.name}`);

      // Try to find and scrape CDS
      const result = await this.scraper.scrapeSchool(school);

      if (result.cds_data && (result.cds_data.gpa_25 || result.cds_data.gpa_75)) {
        console.log(`   ✅ GPA Found: ${result.cds_data.gpa_25} / ${result.cds_data.gpa_75}`);

        // Update database
        const { error: updateError } = await supabase
          .from('schools')
          .update({
            gpa_lower: result.cds_data.gpa_75, // 75th percentile = lower GPA of admitted students
            gpa_upper: result.cds_data.gpa_25, // 25th percentile = upper GPA of admitted students
            cds_url: result.cds_url
          })
          .eq('id', school.id);

        if (updateError) {
          console.log(`   ⚠️  Failed to update database: ${updateError.message}`);
        } else {
          this.stats.gpa_found++;
          this.stats.schools_with_gpa.push({
            id: school.id,
            name: school.name,
            gpa_25: result.cds_data.gpa_25,
            gpa_75: result.cds_data.gpa_75,
            cds_url: result.cds_url
          });
        }
      } else if (result.cds_found) {
        console.log(`   ℹ️  CDS found but no GPA data extracted`);
        this.stats.gpa_not_found++;
      } else {
        console.log(`   ℹ️  No CDS found`);
        this.stats.gpa_not_found++;
      }

      // Mark as processed
      this.checkpoint.processed_ids.push(school.id);

      // Save checkpoint every 10 schools
      if (this.stats.processed % 10 === 0) {
        this.saveCheckpoint();
        this.saveProgress();
      }

    } catch (error) {
      console.log(`   ❌ Error: ${error.message}`);
      this.stats.errors++;
    }

    console.log();
  }

  async extractGPA() {
    console.log('🔍 GPA EXTRACTION FROM CDS PDFS');
    console.log('='.repeat(80));
    console.log();

    try {
      // Fetch schools
      const schools = await this.fetchSchoolsWithCDS();
      this.stats.total = schools.length;

      if (this.stats.total === 0) {
        console.log('✅ No schools to process. All done!\n');
        return;
      }

      console.log(`🚀 Starting extraction for ${this.stats.total} schools...`);
      console.log(`   (Processing with rate limiting to respect website policies)\n`);

      // Process schools in batches with rate limiting
      const BATCH_SIZE = 5;
      const DELAY_BETWEEN_BATCHES = 10000; // 10 seconds

      for (let i = 0; i < schools.length; i += BATCH_SIZE) {
        const batch = schools.slice(i, i + BATCH_SIZE);

        // Process batch sequentially to avoid overwhelming servers
        for (const school of batch) {
          await this.processSchool(school);
          // Small delay between individual requests
          await this.sleep(2000);
        }

        // Delay between batches
        if (i + BATCH_SIZE < schools.length) {
          console.log(`⏸️  Pausing for ${DELAY_BETWEEN_BATCHES / 1000}s before next batch...\n`);
          await this.sleep(DELAY_BETWEEN_BATCHES);
        }
      }

      // Final save
      this.saveCheckpoint();
      this.saveProgress();

      // Print final statistics
      this.printSummary();

    } catch (error) {
      console.error('\n❌ Fatal error:', error.message);
      console.error(error.stack);
      process.exit(1);
    }
  }

  saveProgress() {
    const progressFile = path.join(OUTPUT_DIR, 'gpa_extraction_progress.json');
    try {
      fs.writeFileSync(progressFile, JSON.stringify({
        timestamp: new Date().toISOString(),
        stats: this.stats
      }, null, 2));
    } catch (error) {
      console.warn('Failed to save progress:', error.message);
    }
  }

  printSummary() {
    console.log('='.repeat(80));
    console.log('\n📊 EXTRACTION SUMMARY');
    console.log('='.repeat(80));
    console.log();
    console.log(`   Total Processed:     ${this.stats.processed}`);
    console.log(`   GPA Found:           ${this.stats.gpa_found} (${Math.round(this.stats.gpa_found / this.stats.processed * 100)}%)`);
    console.log(`   GPA Not Found:       ${this.stats.gpa_not_found}`);
    console.log(`   Errors:              ${this.stats.errors}`);
    console.log();

    if (this.stats.schools_with_gpa.length > 0) {
      console.log('✅ Schools with GPA data extracted:');
      console.log();
      this.stats.schools_with_gpa.slice(0, 10).forEach(school => {
        console.log(`   ${school.name.padEnd(50)} ${school.gpa_75}-${school.gpa_25}`);
      });

      if (this.stats.schools_with_gpa.length > 10) {
        console.log(`   ... and ${this.stats.schools_with_gpa.length - 10} more`);
      }
    }

    console.log();
    console.log('='.repeat(80));

    // Calculate coverage
    this.calculateCoverage();
  }

  async calculateCoverage() {
    console.log('\n📈 DATABASE COVERAGE ANALYSIS');
    console.log('='.repeat(80));
    console.log();

    try {
      // Get total schools
      const { count: totalCount } = await supabase
        .from('schools')
        .select('*', { count: 'exact', head: true });

      // Get schools with GPA data
      const { count: gpaCount } = await supabase
        .from('schools')
        .select('*', { count: 'exact', head: true })
        .not('gpa_lower', 'is', null)
        .not('gpa_upper', 'is', null);

      const coveragePercent = (gpaCount / totalCount * 100).toFixed(2);

      console.log(`   Total Schools:         ${totalCount}`);
      console.log(`   Schools with GPA:      ${gpaCount} (${coveragePercent}%)`);
      console.log(`   Schools without GPA:   ${totalCount - gpaCount} (${(100 - coveragePercent).toFixed(2)}%)`);
      console.log();

      // Save coverage report
      const coverageReport = {
        timestamp: new Date().toISOString(),
        total_schools: totalCount,
        schools_with_gpa: gpaCount,
        coverage_percent: parseFloat(coveragePercent),
        extraction_stats: this.stats
      };

      const reportFile = path.join(OUTPUT_DIR, 'gpa_coverage_report.json');
      fs.writeFileSync(reportFile, JSON.stringify(coverageReport, null, 2));
      console.log(`   📝 Coverage report saved to: ${reportFile}`);

    } catch (error) {
      console.warn('Could not calculate coverage:', error.message);
    }

    console.log();
    console.log('='.repeat(80));
    console.log('✅ EXTRACTION COMPLETE');
    console.log();
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Run extractor
if (require.main === module) {
  const extractor = new GPAExtractor();
  extractor.extractGPA()
    .then(() => {
      console.log('\n✅ GPA extraction completed successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n❌ Fatal error:', error);
      process.exit(1);
    });
}

module.exports = GPAExtractor;
