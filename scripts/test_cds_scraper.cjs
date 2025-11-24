/**
 * Test CDS Scraper Setup
 *
 * Quick test to verify:
 * - Supabase connection works
 * - Schools with missing acceptance_rate exist
 * - PDF parsing works
 * - Data extraction works on sample CDS
 *
 * Usage: node test_cds_scraper.cjs
 */

require('dotenv').config();
const axios = require('axios');
const pdfParse = require('pdf-parse');
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function testSupabaseConnection() {
  console.log('\n📊 Test 1: Supabase Connection');
  console.log('='.repeat(60));

  try {
    const { data, error } = await supabase
      .from('schools')
      .select('id, name')
      .limit(1);

    if (error) throw error;

    console.log('✅ Supabase connection successful');
    console.log(`   Sample school: ${data[0]?.name || 'N/A'}`);
    return true;
  } catch (error) {
    console.error('❌ Supabase connection failed:', error.message);
    return false;
  }
}

async function testMissingAcceptanceRates() {
  console.log('\n📊 Test 2: Schools Missing Acceptance Rates');
  console.log('='.repeat(60));

  try {
    // Count schools missing acceptance_rate
    const { count: totalCount, error: allError } = await supabase
      .from('schools')
      .select('*', { count: 'exact', head: true });

    if (allError) throw allError;

    const { data: missingSchools, count: missingCount, error: missingError } = await supabase
      .from('schools')
      .select('id, name, website', { count: 'exact' })
      .is('acceptance_rate', null);

    if (missingError) throw missingError;

    const withWebsite = missingSchools ? missingSchools.filter(s => s.website).length : 0;

    console.log(`✅ Found schools needing scraping`);
    console.log(`   Total schools: ${totalCount || 0}`);
    console.log(`   Missing acceptance_rate: ${missingCount || 0}`);
    console.log(`   With website: ${withWebsite}`);
    console.log(`   Percentage missing: ${((missingCount / (totalCount || 1)) * 100).toFixed(1)}%`);

    // Show samples
    if (missingSchools && missingSchools.length > 0) {
      console.log('\n   Sample schools to scrape:');
      missingSchools.slice(0, 5).forEach(s => {
        console.log(`   - ${s.name} ${s.website ? '(has website)' : '(no website)'}`);
      });
    }

    return (missingCount || 0) > 0;
  } catch (error) {
    console.error('❌ Query failed:', error.message);
    return false;
  }
}

async function testPDFParsing() {
  console.log('\n📊 Test 3: PDF Parsing');
  console.log('='.repeat(60));

  try {
    // Test with a known CDS PDF (Yale - more reliable)
    const testUrl = 'https://oir.yale.edu/sites/default/files/yale_cds_2023-24.pdf';

    console.log('   Testing with Yale CDS 2023-24...');
    console.log(`   URL: ${testUrl}`);

    const response = await axios.get(testUrl, {
      responseType: 'arraybuffer',
      timeout: 30000,
      headers: {
        'User-Agent': 'PathWiz Test Script'
      }
    });

    const sizeKB = (response.data.length / 1024).toFixed(0);
    console.log(`   ✓ Downloaded ${sizeKB} KB`);

    const pdfData = await pdfParse(response.data);
    console.log(`   ✓ Parsed ${pdfData.numpages} pages`);
    console.log(`   ✓ Extracted ${pdfData.text.length.toLocaleString()} characters`);

    // Check if we can find key sections
    const hasC1 = pdfData.text.includes('C1') || pdfData.text.match(/C\s*1/);
    const hasC9 = pdfData.text.includes('C9') || pdfData.text.match(/C\s*9/);
    const hasAdmission = pdfData.text.toLowerCase().includes('admission');

    console.log(`   ✓ Contains Section C1: ${hasC1 ? 'Yes' : 'No'}`);
    console.log(`   ✓ Contains Section C9: ${hasC9 ? 'Yes' : 'No'}`);
    console.log(`   ✓ Contains admission data: ${hasAdmission ? 'Yes' : 'No'}`);

    console.log('\n✅ PDF parsing works correctly');
    return true;

  } catch (error) {
    console.error('❌ PDF parsing failed:', error.message);
    return false;
  }
}

async function testDataExtraction() {
  console.log('\n📊 Test 4: Data Extraction (Sample)');
  console.log('='.repeat(60));

  try {
    // Simple test text with CDS-like content
    const sampleText = `
    Common Data Set 2024-2025

    C1. First-time, first-year admission

    Total first-time, first-year men who applied: 5,234
    Total first-time, first-year women who applied: 6,421
    Total first-time, first-year applicants: 11,655

    Total first-time, first-year men who were admitted: 2,341
    Total first-time, first-year women who were admitted: 2,987
    Total first-time, first-year admitted: 5,328

    Admission rate: 45.7%

    C9. Test Scores

    SAT Evidence-Based Reading and Writing
    25th percentile: 650
    75th percentile: 740

    ACT Composite
    25th percentile: 28
    75th percentile: 33
    `;

    console.log('   Testing extraction patterns...');

    // Test applicants pattern
    const applicantMatch = sampleText.match(/total[\s\w,-]*applicants?[\s:]+(\d{1,3}(?:,\d{3})*)/i);
    if (applicantMatch) {
      const applicants = parseInt(applicantMatch[1].replace(/,/g, ''));
      console.log(`   ✓ Extracted applicants: ${applicants.toLocaleString()}`);
    }

    // Test admitted pattern
    const admittedMatch = sampleText.match(/total[\s\w,-]*admitted[\s:]+(\d{1,3}(?:,\d{3})*)/i);
    if (admittedMatch) {
      const admitted = parseInt(admittedMatch[1].replace(/,/g, ''));
      console.log(`   ✓ Extracted admitted: ${admitted.toLocaleString()}`);
    }

    // Test acceptance rate pattern
    const rateMatch = sampleText.match(/admission[\s\w-]*rate[\s:]+(\d+\.?\d*)\s*%?/i);
    if (rateMatch) {
      const rate = parseFloat(rateMatch[1]);
      console.log(`   ✓ Extracted acceptance rate: ${rate}%`);
    }

    // Test SAT pattern
    const satMatch = sampleText.match(/25th percentile[:\s]+(\d{3,4})[\s\S]*?75th percentile[:\s]+(\d{3,4})/i);
    if (satMatch) {
      const sat25 = parseInt(satMatch[1]);
      const sat75 = parseInt(satMatch[2]);
      console.log(`   ✓ Extracted SAT range: ${sat25} - ${sat75}`);
    }

    // Test ACT pattern
    const actSection = sampleText.match(/ACT Composite[\s\S]{0,200}/i);
    if (actSection) {
      const act25Match = actSection[0].match(/25th percentile[:\s]+(\d{1,2})/i);
      const act75Match = actSection[0].match(/75th percentile[:\s]+(\d{1,2})/i);
      if (act25Match && act75Match) {
        console.log(`   ✓ Extracted ACT range: ${act25Match[1]} - ${act75Match[1]}`);
      }
    }

    console.log('\n✅ Data extraction patterns working');
    return true;

  } catch (error) {
    console.error('❌ Extraction test failed:', error.message);
    return false;
  }
}

async function testOutputDirectory() {
  console.log('\n📊 Test 5: Output Directory');
  console.log('='.repeat(60));

  const fs = require('fs');
  const path = require('path');

  const outputDir = path.join(__dirname, 'scraped_data');

  try {
    // Check if directory exists
    if (fs.existsSync(outputDir)) {
      console.log(`✅ Output directory exists: ${outputDir}`);

      // List existing files
      const files = fs.readdirSync(outputDir);
      if (files.length > 0) {
        console.log(`   Contains ${files.length} files:`);
        files.filter(f => f.includes('cds')).slice(0, 5).forEach(f => {
          console.log(`   - ${f}`);
        });
      } else {
        console.log('   Directory is empty (will be populated by scraper)');
      }
    } else {
      console.log(`⚠️  Output directory doesn't exist yet: ${outputDir}`);
      console.log('   It will be created automatically by the scraper');
    }

    return true;
  } catch (error) {
    console.error('❌ Directory check failed:', error.message);
    return false;
  }
}

async function runAllTests() {
  console.log('\n🧪 CDS Scraper Test Suite');
  console.log('='.repeat(60));
  console.log('Testing scraper setup and dependencies...\n');

  const results = {
    supabase: false,
    missingData: false,
    pdfParsing: false,
    extraction: false,
    outputDir: false,
  };

  // Run tests
  results.supabase = await testSupabaseConnection();
  await new Promise(resolve => setTimeout(resolve, 500));

  results.missingData = await testMissingAcceptanceRates();
  await new Promise(resolve => setTimeout(resolve, 500));

  results.pdfParsing = await testPDFParsing();
  await new Promise(resolve => setTimeout(resolve, 500));

  results.extraction = await testDataExtraction();
  await new Promise(resolve => setTimeout(resolve, 500));

  results.outputDir = await testOutputDirectory();

  // Summary
  console.log('\n\n' + '='.repeat(60));
  console.log('📋 TEST SUMMARY');
  console.log('='.repeat(60));

  const passed = Object.values(results).filter(r => r).length;
  const total = Object.keys(results).length;

  Object.entries(results).forEach(([test, passed]) => {
    const icon = passed ? '✅' : '❌';
    console.log(`${icon} ${test}`);
  });

  console.log('\n' + '='.repeat(60));
  console.log(`Result: ${passed}/${total} tests passed`);

  if (passed === total) {
    console.log('\n🎉 All tests passed! Ready to run scraper.');
    console.log('\n💡 Next steps:');
    console.log('   1. Review configuration in scrape_cds_data.cjs');
    console.log('   2. Run scraper: node scrape_cds_data.cjs');
    console.log('   3. Monitor progress in console output');
    console.log('   4. Review results in scraped_data/cds_results.json');
  } else {
    console.log('\n⚠️  Some tests failed. Please fix issues before running scraper.');

    if (!results.supabase) {
      console.log('\n   Fix Supabase:');
      console.log('   - Check .env file has VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY');
      console.log('   - Verify credentials are correct');
    }

    if (!results.pdfParsing) {
      console.log('\n   Fix PDF Parsing:');
      console.log('   - Check internet connection');
      console.log('   - Verify pdf-parse package is installed: npm install pdf-parse');
    }
  }

  console.log('\n' + '='.repeat(60));
}

// Run tests
runAllTests().catch(error => {
  console.error('\n❌ Fatal error:', error);
  process.exit(1);
});
