/**
 * Test more PDFs to find working URLs
 */

const CDSScraper = require('./scrapers/cdsScraper.cjs');
const axios = require('axios');
const pdfParse = require('pdf-parse');
const fs = require('fs');
const path = require('path');

async function testMorePDFs() {
  const scraper = new CDSScraper();

  // Load schools from final_results that have CDS URLs
  const finalResults = JSON.parse(
    fs.readFileSync(path.join(__dirname, '../../data/scrape_results/final_results.json'), 'utf8')
  );

  const schoolsWithUrls = finalResults.results
    .filter(s => s.cds_found && s.cds_url && s.cds_url.toLowerCase().endsWith('.pdf'))
    .slice(0, 20); // Test first 20

  console.log(`=== TESTING ${schoolsWithUrls.length} SCHOOLS WITH DIRECT PDF URLs ===\n`);

  const results = {
    successful: [],
    failed: [],
    sat_extracted: 0,
    act_extracted: 0
  };

  for (const school of schoolsWithUrls) {
    console.log(`\nTesting: ${school.name}`);
    console.log(`URL: ${school.cds_url}`);

    try {
      const response = await axios.get(school.cds_url, {
        responseType: 'arraybuffer',
        timeout: 30000,
        headers: { 'User-Agent': 'MyPathWiz Data Collector (educational use)' },
        maxRedirects: 5
      });

      const pdfData = await pdfParse(response.data);
      const text = pdfData.text;

      const extractedData = scraper.extractCDSData(text);

      const hasSat = extractedData.sat_25th && extractedData.sat_75th;
      const hasAct = extractedData.act_25th && extractedData.act_75th;

      if (hasSat || hasAct) {
        console.log('  ✓ SUCCESS');
        console.log(`    SAT: ${extractedData.sat_25th}-${extractedData.sat_75th}`);
        console.log(`    ACT: ${extractedData.act_25th}-${extractedData.act_75th}`);
        results.successful.push({
          name: school.name,
          url: school.cds_url,
          data: extractedData
        });
        if (hasSat) results.sat_extracted++;
        if (hasAct) results.act_extracted++;
      } else {
        console.log('  ✗ No test scores extracted');
        results.failed.push({
          name: school.name,
          url: school.cds_url,
          reason: 'No scores in extraction'
        });
      }

      // Small delay to be respectful
      await new Promise(resolve => setTimeout(resolve, 500));

    } catch (error) {
      console.log(`  ✗ ERROR: ${error.message}`);
      results.failed.push({
        name: school.name,
        url: school.cds_url,
        reason: error.message
      });
    }
  }

  console.log('\n=== SUMMARY ===');
  console.log(`Successful: ${results.successful.length}/${schoolsWithUrls.length}`);
  console.log(`SAT scores extracted: ${results.sat_extracted}`);
  console.log(`ACT scores extracted: ${results.act_extracted}`);
  console.log(`Failed: ${results.failed.length}`);

  // Save results
  fs.writeFileSync(
    path.join(__dirname, 'data/pdf_test_results.json'),
    JSON.stringify(results, null, 2)
  );

  console.log('\nResults saved to data/pdf_test_results.json');
}

testMorePDFs().catch(console.error);
