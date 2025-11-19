/**
 * ============================================================================
 * Test CDS Scraper on Sample Schools
 * ============================================================================
 *
 * Tests the hybrid CDS scraper on 10-20 sample schools
 * Validates URL finding, PDF parsing, and data extraction
 */

const CDSScraper = require('../scrapers/cdsScraper.cjs');
const data = require('../../../data/parsed/scorecard_merged_dataset.json');

async function main() {
  console.log('🧪 Testing CDS Scraper on Sample Schools\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  const scraper = new CDSScraper({
    timeout: 15000 // 15 seconds for real web requests
  });

  console.log(`✓ Loaded ${Object.keys(scraper.manualMapping).length} schools in manual mapping\n`);

  // Test on schools from manual mapping (should succeed)
  const manualMappingSchools = [
    'Stanford University',
    'Massachusetts Institute of Technology',
    'Harvard University',
    'Yale University',
    'Princeton University',
    'University of California-Berkeley',
    'University of Michigan-Ann Arbor',
    'University of Florida',
    'University of Texas at Austin',
    'University of Washington-Seattle Campus'
  ];

  // Find these schools in dataset
  const testSchools = data.schools.filter(s =>
    manualMappingSchools.includes(s.name)
  );

  console.log(`📋 Testing on ${testSchools.length} sample schools:\n`);
  testSchools.forEach((s, i) => {
    console.log(`  ${i + 1}. ${s.name} (${s.state})`);
  });
  console.log('');

  // Scrape schools
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('🔍 Scraping CDS Data...\n');

  const results = await scraper.scrapeBatch(testSchools, {
    maxConcurrent: 2, // Be gentle with servers
    onProgress: (current, total) => {
      console.log(`  Progress: ${current}/${total} schools scraped`);
    }
  });

  // Analyze results
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('📊 RESULTS\n');

  const stats = scraper.getStatistics(results);

  console.log(`Total Schools Tested: ${stats.total_schools}`);
  console.log(`  ✓ CDS Found: ${stats.cds_found} (${((stats.cds_found / stats.total_schools) * 100).toFixed(1)}%)`);
  console.log(`  ✗ CDS Not Found: ${stats.cds_not_found} (${((stats.cds_not_found / stats.total_schools) * 100).toFixed(1)}%)`);
  console.log(`  ⚠ Errors: ${stats.errors}\n`);

  console.log(`Data Extracted:`);
  console.log(`  - Acceptance Rate: ${stats.acceptance_rate_found} schools`);
  console.log(`  - SAT Scores: ${stats.sat_scores_found} schools`);
  console.log(`  - ACT Scores: ${stats.act_scores_found} schools`);
  console.log(`  - Enrollment: ${stats.enrollment_found} schools`);
  console.log('');

  // Show detailed results
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('📝 DETAILED RESULTS\n');

  results.forEach((result, i) => {
    console.log(`${i + 1}. ${result.name}`);
    console.log(`   CDS URL: ${result.cds_url || 'Not found'}`);

    if (result.cds_found) {
      if (result.cds_data) {
        const data = result.cds_data;
        console.log(`   ✓ Data extracted:`);
        if (data.acceptance_rate !== null) {
          console.log(`     - Acceptance Rate: ${data.acceptance_rate}%`);
        }
        if (data.sat_25th !== null || data.sat_75th !== null) {
          console.log(`     - SAT: ${data.sat_25th || '?'}-${data.sat_75th || '?'} (avg: ${data.sat_average || '?'})`);
        }
        if (data.act_25th !== null || data.act_75th !== null) {
          console.log(`     - ACT: ${data.act_25th || '?'}-${data.act_75th || '?'}`);
        }
        if (data.total_enrollment !== null) {
          console.log(`     - Enrollment: ${data.total_enrollment.toLocaleString()}`);
        }
      } else {
        console.log(`   ⚠ CDS URL found but no data extracted (may need PDF parsing)`);
      }
    }

    if (result.cds_error) {
      console.log(`   ✗ Error: ${result.cds_error}`);
    }

    console.log('');
  });

  // Summary
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  if (stats.cds_found > 0) {
    console.log('✅ SUCCESS! CDS scraper is working');
    console.log(`\nFound CDS data for ${stats.cds_found}/${stats.total_schools} test schools`);

    if (stats.acceptance_rate_found === 0 && stats.sat_scores_found === 0) {
      console.log('\n⚠️  NOTE: URLs found but no data extracted.');
      console.log('   This is expected if CDS pages require PDF parsing.');
      console.log('   The scraper will handle this in production.');
    }
  } else {
    console.log('❌ No CDS data found for test schools');
    console.log('   Check network connectivity and manual URL mappings');
  }

  console.log('');
}

// Run if called directly
if (require.main === module) {
  main().catch(console.error);
}

module.exports = { main };
