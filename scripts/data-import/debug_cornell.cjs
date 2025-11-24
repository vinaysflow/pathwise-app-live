/**
 * Debug Cornell PDF to understand why extraction failed
 */

const CDSScraper = require('./scrapers/cdsScraper.cjs');
const axios = require('axios');
const pdfParse = require('pdf-parse');
const fs = require('fs');

async function debugCornell() {
  const url = 'http://irp.dpb.cornell.edu/wp-content/uploads/2025/07/CDS-2024-2025-v6-print.pdf';
  const scraper = new CDSScraper();

  try {
    console.log('Downloading Cornell CDS PDF...');
    const response = await axios.get(url, {
      responseType: 'arraybuffer',
      timeout: 30000,
      headers: { 'User-Agent': 'MyPathWiz Data Collector (educational use)' }
    });

    const pdfData = await pdfParse(response.data);
    const text = pdfData.text;

    console.log(`Extracted ${text.length} characters\n`);

    // Save full text for analysis
    fs.writeFileSync('/tmp/cornell_cds_full.txt', text);
    console.log('Saved full text to /tmp/cornell_cds_full.txt\n');

    // Look for Section C9
    const c9Index = text.indexOf('C9.');
    if (c9Index >= 0) {
      console.log('Found Section C9 at position:', c9Index);
      const c9Section = text.substring(c9Index, c9Index + 3000);
      console.log('\n--- SECTION C9 ---');
      console.log(c9Section.substring(0, 1500));
      fs.writeFileSync('/tmp/cornell_c9_section.txt', c9Section);
    } else {
      console.log('Section C9 not found');
    }

    // Try extraction
    const extractedData = scraper.extractCDSData(text);
    console.log('\n--- EXTRACTION RESULTS ---');
    console.log('SAT 25th:', extractedData.sat_25th);
    console.log('SAT 75th:', extractedData.sat_75th);
    console.log('ACT 25th:', extractedData.act_25th);
    console.log('ACT 75th:', extractedData.act_75th);

  } catch (error) {
    console.error('Error:', error.message);
  }
}

debugCornell();
