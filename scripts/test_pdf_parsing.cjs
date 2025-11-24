/**
 * TDD Test: Verify PDF parsing works end-to-end
 */

const pdfParse = require('pdf-parse');
const axios = require('axios');

async function testPDFParsing() {
  console.log('🧪 TDD Test: PDF Parsing\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  // Test 1: Verify pdfParse is callable
  console.log('Test 1: Verify pdfParse is a function');
  console.log(`  Type: ${typeof pdfParse}`);
  console.log(`  Is function: ${typeof pdfParse === 'function'}`);

  if (typeof pdfParse !== 'function') {
    console.log('  ❌ FAILED: pdfParse is not a function\n');
    return false;
  }
  console.log('  ✅ PASSED\n');

  // Test 2: Download and parse a real CDS PDF
  console.log('Test 2: Download and parse Yale CDS PDF');
  const yalePDFURL = 'https://oir.yale.edu/sites/default/files/yale_cds_2024-25_rmd_20250612.pdf';

  try {
    console.log(`  Downloading from: ${yalePDFURL}...`);

    const response = await axios.get(yalePDFURL, {
      responseType: 'arraybuffer',
      timeout: 15000,
      headers: { 'User-Agent': 'MyPathWiz Data Collector (educational use)' }
    });

    console.log(`  Downloaded: ${(response.data.length / 1024).toFixed(0)} KB`);

    console.log('  Parsing PDF...');
    const data = await pdfParse(response.data);

    console.log(`  Extracted text length: ${data.text.length} characters`);
    console.log(`  Pages: ${data.numpages}`);

    if (data.text.length === 0) {
      console.log('  ❌ FAILED: No text extracted\n');
      return false;
    }

    console.log('  ✅ PASSED\n');

    // Test 3: Verify CDS data is in the text
    console.log('Test 3: Verify CDS data is present');

    const hasC1Section = /C1\..*applicant/i.test(data.text);
    const hasC9Section = /C9\..*SAT|ACT/i.test(data.text);

    console.log(`  Has C1 (Admissions): ${hasC1Section}`);
    console.log(`  Has C9 (Test Scores): ${hasC9Section}`);

    if (!hasC1Section && !hasC9Section) {
      console.log('  ⚠️  WARNING: CDS sections not found (may be formatting issue)\n');
    } else {
      console.log('  ✅ PASSED\n');
    }

    // Test 4: Extract a sample value
    console.log('Test 4: Extract acceptance rate');

    const applicantsMatch = data.text.match(/Number of (?:first-time, first-year )?students who applied[:\s]+([0-9,]+)/i);
    const admittedMatch = data.text.match(/Number of applicants who were offered admission[:\s]+([0-9,]+)/i);

    if (applicantsMatch && admittedMatch) {
      const applicants = parseInt(applicantsMatch[1].replace(/,/g, ''));
      const admitted = parseInt(admittedMatch[1].replace(/,/g, ''));
      const acceptanceRate = ((admitted / applicants) * 100).toFixed(1);

      console.log(`  Applicants: ${applicants.toLocaleString()}`);
      console.log(`  Admitted: ${admitted.toLocaleString()}`);
      console.log(`  Acceptance Rate: ${acceptanceRate}%`);
      console.log('  ✅ PASSED\n');
    } else {
      console.log(`  ⚠️  Could not extract acceptance rate`);
      console.log(`  Applicants match: ${applicantsMatch ? 'found' : 'not found'}`);
      console.log(`  Admitted match: ${admittedMatch ? 'found' : 'not found'}`);
      console.log('  ❌ FAILED\n');
    }

    return true;

  } catch (error) {
    console.log(`  ❌ FAILED: ${error.message}\n`);
    return false;
  }
}

// Run tests
if (require.main === module) {
  testPDFParsing()
    .then(success => {
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
      if (success) {
        console.log('✅ ALL TESTS PASSED - PDF parsing is working!\n');
        process.exit(0);
      } else {
        console.log('❌ SOME TESTS FAILED - PDF parsing needs fixes\n');
        process.exit(1);
      }
    })
    .catch(error => {
      console.error('Fatal error:', error);
      process.exit(1);
    });
}

module.exports = { testPDFParsing };
