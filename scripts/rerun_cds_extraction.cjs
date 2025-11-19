/**
 * Re-run CDS extraction on all 287 found PDFs using improved regex
 */

require('dotenv').config();

const CDSScraper = require('./data-import/scrapers/cdsScraper.cjs');
const fs = require('fs');
const path = require('path');

async function rerunExtraction() {
  console.log('🔄 Re-running CDS Extraction with Improved Regex');
  console.log('='.repeat(80));
  console.log('\n📁 Loading previous scrape results...\n');

  // Load previous results
  const finalResults = require('../data/scrape_results/final_results.json');

  const schoolsWithUrls = finalResults.results.filter(r => r.cds_found && r.cds_url);

  console.log(`✓ Found ${schoolsWithUrls.length} schools with CDS URLs\n`);
  console.log(`📊 Previous extraction stats:`);
  console.log(`   Acceptance rates: ${finalResults.statistics.acceptance_rate_found}`);
  console.log(`   SAT scores: ${finalResults.statistics.sat_scores_found}`);
  console.log(`   ACT scores: ${finalResults.statistics.act_scores_found}`);
  console.log(`   Enrollment: ${finalResults.statistics.enrollment_found}\n`);

  // Initialize scraper with improved extraction
  const scraper = new CDSScraper({
    timeout: 30000,
    maxRetries: 2
  });

  console.log('🚀 Starting re-extraction...\n');

  const results = await scraper.scrapeBatch(schoolsWithUrls, {
    maxConcurrent: 3,
    onProgress: (completed, total) => {
      process.stdout.write(`\r  Progress: ${completed}/${total} schools (${(completed/total*100).toFixed(1)}%)`);
    }
  });

  process.stdout.write('\n\n');

  // Calculate statistics
  const stats = scraper.getStatistics(results);

  console.log('='.repeat(80));
  console.log('📊 RE-EXTRACTION RESULTS');
  console.log('='.repeat(80));
  console.log();
  console.log(`✅ CDS URLs Re-processed: ${stats.total_schools}`);
  console.log(`📈 DATA EXTRACTED:`);
  console.log(`   Acceptance Rates: ${stats.acceptance_rate_found} (${(stats.acceptance_rate_found/stats.total_schools*100).toFixed(1)}%)`);
  console.log(`   SAT Scores: ${stats.sat_scores_found} (${(stats.sat_scores_found/stats.total_schools*100).toFixed(1)}%)`);
  console.log(`   ACT Scores: ${stats.act_scores_found} (${(stats.act_scores_found/stats.total_schools*100).toFixed(1)}%)`);
  console.log(`   Enrollment: ${stats.enrollment_found} (${(stats.enrollment_found/stats.total_schools*100).toFixed(1)}%)`);
  console.log();

  // Compare with previous
  console.log('📈 IMPROVEMENT:');
  console.log(`   Acceptance Rates: ${finalResults.statistics.acceptance_rate_found} → ${stats.acceptance_rate_found} (+${stats.acceptance_rate_found - finalResults.statistics.acceptance_rate_found})`);
  console.log(`   SAT Scores: ${finalResults.statistics.sat_scores_found} → ${stats.sat_scores_found} (+${stats.sat_scores_found - finalResults.statistics.sat_scores_found})`);
  console.log(`   ACT Scores: ${finalResults.statistics.act_scores_found} → ${stats.act_scores_found} (+${stats.act_scores_found - finalResults.statistics.act_scores_found})`);
  console.log(`   Enrollment: ${finalResults.statistics.enrollment_found} → ${stats.enrollment_found} (+${stats.enrollment_found - finalResults.statistics.enrollment_found})`);
  console.log();

  // Show sample extractions
  console.log('✨ SAMPLE EXTRACTIONS:');
  console.log('-'.repeat(80));

  const withData = results.filter(r => r.cds_data && (
    r.cds_data.acceptance_rate !== null ||
    r.cds_data.sat_25th !== null ||
    r.cds_data.act_25th !== null
  )).slice(0, 10);

  withData.forEach(school => {
    console.log(`\n${school.name}:`);
    if (school.cds_data.acceptance_rate !== null) {
      console.log(`  Acceptance: ${school.cds_data.acceptance_rate}%`);
    }
    if (school.cds_data.sat_25th !== null && school.cds_data.sat_75th !== null) {
      console.log(`  SAT: ${school.cds_data.sat_25th}-${school.cds_data.sat_75th}`);
    }
    if (school.cds_data.act_25th !== null && school.cds_data.act_75th !== null) {
      console.log(`  ACT: ${school.cds_data.act_25th}-${school.cds_data.act_75th}`);
    }
    if (school.cds_data.total_enrollment !== null) {
      console.log(`  Enrollment: ${school.cds_data.total_enrollment.toLocaleString()}`);
    }
  });

  console.log('\n' + '-'.repeat(80));

  // Save improved results
  const outputPath = path.join(__dirname, '../data/scrape_results/improved_extraction_results.json');
  fs.writeFileSync(outputPath, JSON.stringify({
    metadata: {
      extraction_date: new Date().toISOString(),
      total_schools: stats.total_schools,
      improved_regex: true
    },
    results,
    statistics: stats
  }, null, 2));

  console.log(`\n💾 Saved results to: ${path.basename(outputPath)}\n`);
  console.log('='.repeat(80));

  if (stats.acceptance_rate_found > finalResults.statistics.acceptance_rate_found ||
      stats.sat_scores_found > finalResults.statistics.sat_scores_found ||
      stats.act_scores_found > finalResults.statistics.act_scores_found) {
    console.log('✅ SUCCESS - Extraction improved!\n');
    return true;
  } else {
    console.log('⚠️  WARNING - No improvement detected\n');
    return false;
  }
}

if (require.main === module) {
  rerunExtraction()
    .then(success => {
      process.exit(success ? 0 : 1);
    })
    .catch(error => {
      console.error('\n❌ Error:', error.message);
      console.error(error.stack);
      process.exit(1);
    });
}

module.exports = { rerunExtraction };
