/**
 * Test PDF extraction on specific schools to debug issues
 */

const CDSScraper = require('./scrapers/cdsScraper.cjs');
const axios = require('axios');
const pdfParse = require('pdf-parse');
const fs = require('fs');

async function testExtraction() {
  const scraper = new CDSScraper();

  // Test cases from schools with known CDS URLs
  const testCases = [
    {
      name: 'Yale University',
      url: 'https://oir.yale.edu/sites/default/files/cds_2024_2025_final_0.pdf'
    },
    {
      name: 'Harvard University',
      url: 'https://oira.harvard.edu/files/2025/06/HarvardUniversity_CDS_2024-2025.pdf'
    },
    {
      name: 'UCLA',
      url: 'https://apb.ucla.edu/campus-statistics/common-data-set'
    },
    {
      name: 'UC Berkeley',
      url: 'https://opa.berkeley.edu/sites/default/files/opa/CDS_2024-25.pdf'
    }
  ];

  console.log('=== TESTING PDF EXTRACTION ===\n');

  for (const testCase of testCases) {
    console.log(`\n--- Testing: ${testCase.name} ---`);
    console.log(`URL: ${testCase.url}`);

    try {
      // Skip non-PDF URLs for now
      if (!testCase.url.toLowerCase().endsWith('.pdf')) {
        console.log('SKIP: Not a direct PDF URL');
        continue;
      }

      // Download PDF
      console.log('Downloading PDF...');
      const response = await axios.get(testCase.url, {
        responseType: 'arraybuffer',
        timeout: 30000,
        headers: { 'User-Agent': 'MyPathWiz Data Collector (educational use)' }
      });

      console.log(`Downloaded: ${response.data.length} bytes`);

      // Parse PDF
      console.log('Parsing PDF...');
      const pdfData = await pdfParse(response.data);
      const text = pdfData.text;

      console.log(`Extracted text: ${text.length} characters`);

      // Save first 10000 chars for inspection
      const samplePath = `/tmp/cds_sample_${testCase.name.replace(/\s+/g, '_')}.txt`;
      fs.writeFileSync(samplePath, text.substring(0, 10000));
      console.log(`Sample saved to: ${samplePath}`);

      // Try extraction
      console.log('\nAttempting data extraction...');
      const extractedData = scraper.extractCDSData(text);

      console.log('Results:');
      console.log('  Acceptance Rate:', extractedData.acceptance_rate || 'NOT FOUND');
      console.log('  SAT 25th:', extractedData.sat_25th || 'NOT FOUND');
      console.log('  SAT 75th:', extractedData.sat_75th || 'NOT FOUND');
      console.log('  ACT 25th:', extractedData.act_25th || 'NOT FOUND');
      console.log('  ACT 75th:', extractedData.act_75th || 'NOT FOUND');

      // Search for test score patterns in the text
      console.log('\nSearching for test score patterns in PDF text...');

      // Look for Section C9
      if (text.includes('C9.') || text.includes('Section C9')) {
        console.log('  ✓ Found Section C9 (test scores section)');
      } else {
        console.log('  ✗ Section C9 not found');
      }

      // Look for SAT mentions
      const satMatches = text.match(/SAT.*?([0-9]{3,4})/gi);
      if (satMatches) {
        console.log('  SAT mentions found:', satMatches.slice(0, 5));
      }

      // Look for ACT mentions
      const actMatches = text.match(/ACT.*?([0-9]{1,2})/gi);
      if (actMatches) {
        console.log('  ACT mentions found:', actMatches.slice(0, 5));
      }

      // Look for percentile mentions
      if (text.includes('25th') || text.includes('75th')) {
        console.log('  ✓ Found percentile mentions');
      }

    } catch (error) {
      console.log('ERROR:', error.message);
    }
  }
}

testExtraction().catch(console.error);
