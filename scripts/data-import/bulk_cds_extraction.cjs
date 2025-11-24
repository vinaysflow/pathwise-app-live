/**
 * Bulk CDS Extraction - Extract test scores from all 287 schools with CDS URLs
 */

const CDSScraper = require('./scrapers/cdsScraper.cjs');
const fs = require('fs');
const path = require('path');

async function bulkExtraction() {
  console.log('=== BULK CDS EXTRACTION ===\n');

  const scraper = new CDSScraper();

  // Load schools with CDS URLs
  const finalResults = JSON.parse(
    fs.readFileSync(path.join(__dirname, '../../data/scrape_results/final_results.json'), 'utf8')
  );

  const schoolsWithUrls = finalResults.results.filter(s => s.cds_found && s.cds_url);

  console.log(`Found ${schoolsWithUrls.length} schools with CDS URLs`);
  console.log('Starting extraction...\n');

  const results = [];
  const stats = {
    total: schoolsWithUrls.length,
    pdf_accessible: 0,
    pdf_not_accessible: 0,
    sat_extracted: 0,
    act_extracted: 0,
    both_extracted: 0,
    neither_extracted: 0,
    errors: []
  };

  let processed = 0;

  for (const school of schoolsWithUrls) {
    processed++;

    // Progress indicator every 10 schools
    if (processed % 10 === 0 || processed === 1) {
      console.log(`[${processed}/${stats.total}] Processing...`);
    }

    try {
      const result = await scraper.scrapeSchool(school);

      const hasSat = result.cds_data && (result.cds_data.sat_25th || result.cds_data.sat_75th);
      const hasAct = result.cds_data && (result.cds_data.act_25th || result.cds_data.act_75th);

      if (result.cds_data) {
        stats.pdf_accessible++;

        if (hasSat) stats.sat_extracted++;
        if (hasAct) stats.act_extracted++;

        if (hasSat && hasAct) {
          stats.both_extracted++;
        } else if (!hasSat && !hasAct) {
          stats.neither_extracted++;
        }
      } else if (!result.cds_error) {
        // PDF exists but no data extracted
        stats.pdf_not_accessible++;
      }

      if (result.cds_error) {
        stats.errors.push({
          school: school.name,
          error: result.cds_error
        });
      }

      results.push(result);

      // Be respectful - delay between requests
      await new Promise(resolve => setTimeout(resolve, 500));

    } catch (error) {
      console.error(`Error processing ${school.name}:`, error.message);
      stats.errors.push({
        school: school.name,
        error: error.message
      });
    }
  }

  console.log('\n=== EXTRACTION COMPLETE ===\n');

  console.log('STATISTICS:');
  console.log(`Total schools: ${stats.total}`);
  console.log(`PDFs successfully accessed: ${stats.pdf_accessible} (${Math.round(stats.pdf_accessible/stats.total*100)}%)`);
  console.log(`PDFs not accessible: ${stats.pdf_not_accessible}`);
  console.log(`\nTest score extraction:`);
  console.log(`  SAT scores: ${stats.sat_extracted} schools (${Math.round(stats.sat_extracted/stats.pdf_accessible*100)}% of accessible)`);
  console.log(`  ACT scores: ${stats.act_extracted} schools (${Math.round(stats.act_extracted/stats.pdf_accessible*100)}% of accessible)`);
  console.log(`  Both SAT & ACT: ${stats.both_extracted} schools`);
  console.log(`  Neither: ${stats.neither_extracted} schools (likely test-optional)`);
  console.log(`\nErrors: ${stats.errors.length}`);

  // Group errors by type
  const errorTypes = {};
  stats.errors.forEach(e => {
    const key = e.error || 'Unknown';
    errorTypes[key] = (errorTypes[key] || 0) + 1;
  });

  console.log('\nError breakdown:');
  Object.entries(errorTypes).forEach(([error, count]) => {
    console.log(`  ${error}: ${count}`);
  });

  // Save results
  const output = {
    metadata: {
      extraction_date: new Date().toISOString(),
      total_schools: stats.total,
      scraper_version: '2.0'
    },
    statistics: stats,
    results: results
  };

  const outputPath = path.join(__dirname, '../../data/scrape_results/bulk_extraction_nov_2025.json');
  fs.writeFileSync(outputPath, JSON.stringify(output, null, 2));

  console.log(`\n✓ Results saved to: ${outputPath}`);

  // Save just the schools with extracted scores for easy import
  const schoolsWithScores = results.filter(r =>
    r.cds_data && (r.cds_data.sat_25th || r.cds_data.act_25th)
  );

  const importData = schoolsWithScores.map(r => ({
    id: r.id,
    name: r.name,
    sat_25th: r.cds_data.sat_25th,
    sat_75th: r.cds_data.sat_75th,
    act_25th: r.cds_data.act_25th,
    act_75th: r.cds_data.act_75th,
    acceptance_rate: r.cds_data.acceptance_rate,
    source: 'CDS PDF',
    cds_url: r.cds_url
  }));

  const importPath = path.join(__dirname, 'data/cds_scores_for_import.json');
  fs.writeFileSync(importPath, JSON.stringify(importData, null, 2));

  console.log(`✓ Import data saved to: ${importPath}`);
  console.log(`\nSchools ready for import: ${importData.length}`);
}

bulkExtraction().catch(console.error);
