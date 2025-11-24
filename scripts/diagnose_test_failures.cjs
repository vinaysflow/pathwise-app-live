/**
 * Diagnose CDS Scraper Test Failures
 * Run each failing test in isolation to see actual errors
 */

const validation = require('./cds_validation.cjs');
const extractionEngine = require('./cds_extraction_engine.cjs');

console.log('🔍 Diagnosing CDS Scraper Test Failures\n');
console.log('═'.repeat(70) + '\n');

// ============================================================================
// Test 1: Consistent data should have no errors
// ============================================================================

console.log('Test 1: Validation - Consistent data should have no errors');
console.log('─'.repeat(70));

const testData1 = {
  total_applicants: 1000,
  total_admitted: 200,
  total_enrolled: 100,
  acceptance_rate: 20,
};

try {
  const result1 = validation.checkConsistency(testData1);
  console.log('Result:', JSON.stringify(result1, null, 2));
  console.log(`Score: ${result1.score}`);
  console.log(`Errors: ${result1.errors.length}`);
  if (result1.errors.length > 0) {
    console.log('ERROR DETAILS:');
    result1.errors.forEach((err, i) => {
      console.log(`  ${i + 1}. ${err}`);
    });
  }
  console.log(result1.errors.length === 0 ? '✅ PASS' : '❌ FAIL');
} catch (error) {
  console.log('❌ ERROR:', error.message);
  console.log('Stack:', error.stack);
}

console.log('\n');

// ============================================================================
// Test 2: Complete valid data should be marked valid
// ============================================================================

console.log('Test 2: Validation - Complete valid data should be marked valid');
console.log('─'.repeat(70));

const testData2 = {
  acceptance_rate: 20,
  total_applicants: 25000,
  total_admitted: 5000,
  sat_25th: 1200,
  sat_75th: 1400,
  act_25th: 27,
  act_75th: 35,
};

try {
  const result2 = validation.validateExtraction(testData2);
  console.log('Result:', JSON.stringify(result2, null, 2));
  console.log(`isValid: ${result2.isValid}`);
  console.log(`confidenceScore: ${result2.confidenceScore}`);
  if (result2.errors && result2.errors.length > 0) {
    console.log('ERROR DETAILS:');
    result2.errors.forEach((err, i) => {
      console.log(`  ${i + 1}. ${err}`);
    });
  }
  console.log(result2.isValid === true ? '✅ PASS' : '❌ FAIL');
} catch (error) {
  console.log('❌ ERROR:', error.message);
  console.log('Stack:', error.stack);
}

console.log('\n');

// ============================================================================
// Test 3: Should extract applicants
// ============================================================================

console.log('Test 3: Extraction - Should extract applicants');
console.log('─'.repeat(70));

const sampleText = `
  COMMON DATA SET 2023-2024

  C1. Applications
  Total first-time applicants: 25,000
  Total admitted: 5,000
  Total enrolled: 2,000

  C9. SAT Scores
  SAT Evidence-Based Reading and Writing: 25th percentile: 650, 75th percentile: 750
  SAT Math: 25th percentile: 680, 75th percentile: 780

  C10. ACT Scores
  ACT Composite: 25th percentile: 30, 75th percentile: 34
`;

try {
  const extractedData = extractionEngine.extractDataFromText(sampleText);
  console.log('Extracted data:', JSON.stringify(extractedData, null, 2));

  console.log('\nChecking specific fields:');
  console.log(`  total_applicants: ${extractedData.total_applicants} (expected: 25000)`);
  console.log(`  total_admitted: ${extractedData.total_admitted} (expected: 5000)`);
  console.log(`  total_enrolled: ${extractedData.total_enrolled} (expected: 2000)`);
  console.log(`  acceptance_rate: ${extractedData.acceptance_rate} (expected: 20)`);
  console.log(`  sat_ebrw_25th: ${extractedData.sat_ebrw_25th} (expected: 650)`);
  console.log(`  act_25th: ${extractedData.act_25th} (expected: 30)`);

  const pass = extractedData.total_applicants === 25000;
  console.log(pass ? '✅ PASS' : '❌ FAIL');
} catch (error) {
  console.log('❌ ERROR:', error.message);
  console.log('Stack:', error.stack);
}

console.log('\n');

// ============================================================================
// Test 4: Valid data should pass validation
// ============================================================================

console.log('Test 4: Validation - Valid data should pass validation');
console.log('─'.repeat(70));

const testData4 = {
  acceptance_rate: 20,
  total_applicants: 25000,
  total_admitted: 5000,
  sat_25th: 1300,
  sat_75th: 1500,
  act_25th: 30,
  act_75th: 34,
};

try {
  const result4 = validation.validateExtraction(testData4);
  console.log('Result:', JSON.stringify(result4, null, 2));
  console.log(`isValid: ${result4.isValid}`);
  console.log(`confidenceScore: ${result4.confidenceScore}`);
  console.log(`errors.length: ${result4.errors ? result4.errors.length : 'N/A'}`);

  if (result4.errors && result4.errors.length > 0) {
    console.log('ERROR DETAILS:');
    result4.errors.forEach((err, i) => {
      console.log(`  ${i + 1}. ${err}`);
    });
  }

  const pass = result4.isValid === true && result4.confidenceScore >= 80 && result4.errors.length === 0;
  console.log(pass ? '✅ PASS' : '❌ FAIL');
} catch (error) {
  console.log('❌ ERROR:', error.message);
  console.log('Stack:', error.stack);
}

console.log('\n');
console.log('═'.repeat(70));
console.log('Diagnosis complete\n');
