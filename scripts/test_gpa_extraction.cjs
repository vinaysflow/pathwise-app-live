#!/usr/bin/env node
/**
 * Manual GPA Extraction Test
 * Tests the CDS scraper GPA extraction with various formats
 */

const CDSScraper = require('./data-import/scrapers/cdsScraper.cjs');

console.log('🧪 GPA EXTRACTION TEST SUITE');
console.log('='.repeat(80));
console.log();

const scraper = new CDSScraper({ timeout: 5000 });

const testCases = [
  {
    name: 'Test 1: Clear GPA Distribution (Highly Selective)',
    text: `
      C11. Percent and number of first-time, first-year students with GPA ranges

      4.00                    45%
      3.75 - 3.99            30%
      3.50 - 3.74            15%
      3.25 - 3.49             8%
      3.00 - 3.24             2%

      C12. Next section
    `,
    expectedGPA25Range: [3.85, 4.0],
    expectedGPA75Range: [3.5, 3.9]
  },
  {
    name: 'Test 2: GPA Distribution with "to" keyword',
    text: `
      C11 Grade Point Average

      4.00                    40.5%
      3.75 to 3.99           35.2%
      3.50 to 3.74           18.3%
      3.25 to 3.49            4.5%
      Below 3.25              1.5%

      C12
    `,
    expectedGPA25Range: [3.75, 4.0],
    expectedGPA75Range: [3.5, 3.87]
  },
  {
    name: 'Test 3: Less Selective School Distribution',
    text: `
      C11

      4.00                     5%
      3.75 - 3.99            10%
      3.50 - 3.74            15%
      3.25 - 3.49            25%
      3.00 - 3.24            30%
      2.50 - 2.99            12%
      Below 2.50              3%

      C12
    `,
    expectedGPA25Range: [3.5, 3.75], // Top 25% cumulative is at 3.50-3.74 range
    expectedGPA75Range: [3.0, 3.25]  // Top 75% cumulative is at 3.00-3.24 range
  },
  {
    name: 'Test 4: Average GPA Extraction',
    text: `
      Freshman Academic Profile
      Average High School GPA: 3.75

      Test Scores...
    `,
    expectedGPA25Range: [3.9, 4.2], // Should be capped at 4.0
    expectedGPA75Range: [3.3, 3.5]
  },
  {
    name: 'Test 5: Mean GPA Format',
    text: `
      Mean High School GPA: 3.50
    `,
    expectedGPA25Range: [3.7, 4.0],
    expectedGPA75Range: [3.0, 3.3]
  },
  {
    name: 'Test 6: Highly Selective (85% with 4.0)',
    text: `
      C11 GPA Ranges

      4.00                    85%
      3.75 - 3.99            12%
      3.50 - 3.74             3%

      C12
    `,
    expectedGPA25Range: [3.95, 4.0],
    expectedGPA75Range: [3.75, 4.0]
  },
  {
    name: 'Test 7: No GPA Data',
    text: `
      C11. (No data reported)
      C12. ACT Data
    `,
    expectedGPA25Range: null,
    expectedGPA75Range: null
  },
  {
    name: 'Test 8: Decimal Format Percentages',
    text: `
      C11. Freshman GPA Distribution

      4.00                    0.50
      3.75 - 3.99            0.25
      3.50 - 3.74            0.15
      3.25 - 3.49            0.08
      Below 3.25              0.02

      C12
    `,
    expectedGPA25Range: [3.8, 4.0],
    expectedGPA75Range: [3.5, 3.87]
  },
  {
    name: 'Test 9: All Students 4.0 GPA',
    text: `
      C11
      4.00                    100%
      C12
    `,
    expectedGPA25Range: [4.0, 4.0],
    expectedGPA75Range: [4.0, 4.0]
  }
];

let passed = 0;
let failed = 0;

testCases.forEach((testCase, index) => {
  console.log(`📝 ${testCase.name}`);
  console.log('-'.repeat(80));

  try {
    const data = scraper.extractCDSData(testCase.text);

    console.log(`   Raw extracted data:`);
    console.log(`   gpa_25: ${data.gpa_25}`);
    console.log(`   gpa_75: ${data.gpa_75}`);

    // Validate results
    let testPassed = true;
    const errors = [];

    // Check if data exists when expected
    if (testCase.expectedGPA25Range === null) {
      if (data.gpa_25 !== null) {
        testPassed = false;
        errors.push(`Expected no GPA data, but got gpa_25 = ${data.gpa_25}`);
      }
      if (data.gpa_75 !== null) {
        testPassed = false;
        errors.push(`Expected no GPA data, but got gpa_75 = ${data.gpa_75}`);
      }
    } else {
      // Check GPA values are defined
      if (!data.gpa_25 || !data.gpa_75) {
        testPassed = false;
        errors.push('Expected GPA data but got null');
      } else {
        // Validate ranges
        if (data.gpa_25 < testCase.expectedGPA25Range[0] || data.gpa_25 > testCase.expectedGPA25Range[1]) {
          testPassed = false;
          errors.push(`gpa_25 ${data.gpa_25} not in expected range [${testCase.expectedGPA25Range[0]}, ${testCase.expectedGPA25Range[1]}]`);
        }
        if (data.gpa_75 < testCase.expectedGPA75Range[0] || data.gpa_75 > testCase.expectedGPA75Range[1]) {
          testPassed = false;
          errors.push(`gpa_75 ${data.gpa_75} not in expected range [${testCase.expectedGPA75Range[0]}, ${testCase.expectedGPA75Range[1]}]`);
        }

        // Validate basic constraints
        if (data.gpa_25 < data.gpa_75) {
          testPassed = false;
          errors.push(`gpa_25 (${data.gpa_25}) should be >= gpa_75 (${data.gpa_75})`);
        }
        if (data.gpa_25 > 4.0 || data.gpa_75 > 4.0) {
          testPassed = false;
          errors.push('GPA values exceed 4.0');
        }
        if (data.gpa_25 < 0 || data.gpa_75 < 0) {
          testPassed = false;
          errors.push('GPA values are negative');
        }
      }
    }

    if (testPassed) {
      console.log(`   ✅ PASSED`);
      passed++;
    } else {
      console.log(`   ❌ FAILED:`);
      errors.forEach(err => console.log(`      - ${err}`));
      failed++;
    }

  } catch (error) {
    console.log(`   ❌ ERROR: ${error.message}`);
    failed++;
  }

  console.log();
});

console.log('='.repeat(80));
console.log(`\n📊 TEST RESULTS: ${passed}/${testCases.length} passed, ${failed}/${testCases.length} failed\n`);

if (failed > 0) {
  console.log('❌ Some tests failed. Review the GPA extraction logic.');
  process.exit(1);
} else {
  console.log('✅ All tests passed! GPA extraction is working correctly.');
  process.exit(0);
}
