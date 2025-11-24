/**
 * GPA Extraction Test Suite
 *
 * Tests the CDS scraper's ability to extract GPA data from various formats
 */

const CDSScraper = require('../data-import/scrapers/cdsScraper.cjs');

describe('GPA Extraction from CDS PDFs', () => {
  let scraper;

  beforeEach(() => {
    scraper = new CDSScraper({ timeout: 5000 });
  });

  describe('Section C11 GPA Distribution Extraction', () => {
    test('should extract GPA percentiles from clear distribution', () => {
      const cdsText = `
        C11. Percent and number of first-time, first-year (freshman) students enrolled in Fall 2024
        who had high school grade-point averages within each of the following ranges (using 4.0 scale).

        4.00                    45%
        3.75 - 3.99            30%
        3.50 - 3.74            15%
        3.25 - 3.49             8%
        3.00 - 3.24             2%

        C12. Next section
      `;

      const data = scraper.extractCDSData(cdsText);

      expect(data.gpa_25).toBeDefined();
      expect(data.gpa_75).toBeDefined();
      expect(data.gpa_25).toBeGreaterThan(data.gpa_75);
      expect(data.gpa_25).toBeGreaterThanOrEqual(3.75);
      expect(data.gpa_25).toBeLessThanOrEqual(4.0);
      expect(data.gpa_75).toBeGreaterThanOrEqual(3.50);
      expect(data.gpa_75).toBeLessThanOrEqual(4.0);
    });

    test('should handle GPA distribution with "to" keyword', () => {
      const cdsText = `
        C11 Grade Point Average

        4.00                    40.5%
        3.75 to 3.99           35.2%
        3.50 to 3.74           18.3%
        3.25 to 3.49            4.5%
        Below 3.25              1.5%

        C12
      `;

      const data = scraper.extractCDSData(cdsText);

      expect(data.gpa_25).toBeDefined();
      expect(data.gpa_75).toBeDefined();
      expect(data.gpa_25).toBeGreaterThan(data.gpa_75);
    });

    test('should handle decimal format percentages (0.0-1.0)', () => {
      const cdsText = `
        C11. Freshman GPA Distribution

        4.00                    0.50
        3.75 - 3.99            0.25
        3.50 - 3.74            0.15
        3.25 - 3.49            0.08
        Below 3.25              0.02

        C12
      `;

      const data = scraper.extractCDSData(cdsText);

      expect(data.gpa_25).toBeDefined();
      expect(data.gpa_75).toBeDefined();
      expect(data.gpa_25).toBeGreaterThanOrEqual(3.75);
    });

    test('should normalize percentages when total is not 100%', () => {
      const cdsText = `
        C11

        4.00                    30%
        3.75 - 3.99            20%
        3.50 - 3.74            15%
        (Note: Only reporting students with GPA data = 65% of class)

        C12
      `;

      const data = scraper.extractCDSData(cdsText);

      // Should still extract and normalize
      expect(data.gpa_25).toBeDefined();
      expect(data.gpa_75).toBeDefined();
    });

    test('should handle highly selective school distribution', () => {
      const cdsText = `
        C11 GPA Ranges

        4.00                    85%
        3.75 - 3.99            12%
        3.50 - 3.74             3%

        C12
      `;

      const data = scraper.extractCDSData(cdsText);

      expect(data.gpa_25).toBeDefined();
      expect(data.gpa_75).toBeDefined();
      expect(data.gpa_25).toBeCloseTo(4.0, 1);
      expect(data.gpa_75).toBeGreaterThanOrEqual(3.75);
    });

    test('should handle less selective school distribution', () => {
      const cdsText = `
        C11

        4.00                     5%
        3.75 - 3.99            10%
        3.50 - 3.74            15%
        3.25 - 3.49            25%
        3.00 - 3.24            30%
        2.50 - 2.99            12%
        Below 2.50              3%

        C12
      `;

      const data = scraper.extractCDSData(cdsText);

      expect(data.gpa_25).toBeDefined();
      expect(data.gpa_75).toBeDefined();
      expect(data.gpa_25).toBeGreaterThanOrEqual(3.0);
      expect(data.gpa_25).toBeLessThanOrEqual(3.5);
      expect(data.gpa_75).toBeGreaterThanOrEqual(2.5);
      expect(data.gpa_75).toBeLessThanOrEqual(3.25);
    });
  });

  describe('Average GPA Extraction (Fallback)', () => {
    test('should extract average GPA and estimate bounds', () => {
      const cdsText = `
        Freshman Academic Profile
        Average High School GPA: 3.75

        Test Scores...
      `;

      const data = scraper.extractCDSData(cdsText);

      expect(data.gpa_25).toBeDefined();
      expect(data.gpa_75).toBeDefined();
      expect(data.gpa_25).toBeCloseTo(4.1, 1); // 3.75 + 0.35
      expect(data.gpa_75).toBeCloseTo(3.4, 1); // 3.75 - 0.35
    });

    test('should handle "Mean GPA" format', () => {
      const cdsText = `
        Mean High School GPA: 3.50
      `;

      const data = scraper.extractCDSData(cdsText);

      expect(data.gpa_25).toBeDefined();
      expect(data.gpa_75).toBeDefined();
    });

    test('should handle "Median GPA" format', () => {
      const cdsText = `
        Median GPA: 3.85
      `;

      const data = scraper.extractCDSData(cdsText);

      expect(data.gpa_25).toBeDefined();
      expect(data.gpa_75).toBeDefined();
    });

    test('should cap estimated GPA at 4.0', () => {
      const cdsText = `
        Average High School GPA: 3.90
      `;

      const data = scraper.extractCDSData(cdsText);

      expect(data.gpa_25).toBeLessThanOrEqual(4.0);
      expect(data.gpa_75).toBeLessThanOrEqual(4.0);
    });
  });

  describe('GPA Validation', () => {
    test('should reject GPA values > 4.0', () => {
      const cdsText = `
        C11
        4.00    120%
        (Invalid data)
        C12
      `;

      const data = scraper.extractCDSData(cdsText);

      // Should not extract invalid data
      expect(data.gpa_25).toBeNull();
      expect(data.gpa_75).toBeNull();
    });

    test('should reject GPA values < 0.0', () => {
      const cdsText = `
        Average GPA: -1.5
      `;

      const data = scraper.extractCDSData(cdsText);

      expect(data.gpa_25).toBeNull();
      expect(data.gpa_75).toBeNull();
    });

    test('should ensure gpa_25 >= gpa_75 (higher percentile = higher GPA)', () => {
      // This should be handled by the extraction logic
      const cdsText = `
        C11
        4.00                    10%
        3.75 - 3.99            15%
        3.50 - 3.74            20%
        3.25 - 3.49            30%
        3.00 - 3.24            20%
        Below 3.00              5%
        C12
      `;

      const data = scraper.extractCDSData(cdsText);

      if (data.gpa_25 && data.gpa_75) {
        expect(data.gpa_25).toBeGreaterThanOrEqual(data.gpa_75);
      }
    });

    test('should handle edge case: all students have 4.0 GPA', () => {
      const cdsText = `
        C11
        4.00                    100%
        C12
      `;

      const data = scraper.extractCDSData(cdsText);

      expect(data.gpa_25).toEqual(4.0);
      expect(data.gpa_75).toEqual(4.0);
    });
  });

  describe('Missing or Invalid Data', () => {
    test('should return null for GPA when no data present', () => {
      const cdsText = `
        C10. SAT Data
        C11. (No data reported)
        C12. ACT Data
      `;

      const data = scraper.extractCDSData(cdsText);

      expect(data.gpa_25).toBeNull();
      expect(data.gpa_75).toBeNull();
    });

    test('should return null when distribution has insufficient data points', () => {
      const cdsText = `
        C11
        4.00    50%
        (Only one range reported)
        C12
      `;

      const data = scraper.extractCDSData(cdsText);

      expect(data.gpa_25).toBeNull();
      expect(data.gpa_75).toBeNull();
    });

    test('should handle empty CDS text', () => {
      const data = scraper.extractCDSData('');

      expect(data.gpa_25).toBeNull();
      expect(data.gpa_75).toBeNull();
    });
  });

  describe('Real-world CDS Format Variations', () => {
    test('should handle table format with headers', () => {
      const cdsText = `
        C11. Percent and number of first-time, first-year (freshman) students enrolled in Fall 2024

        GPA Range          Percent     Number
        4.00               35.5%       450
        3.75 - 3.99       28.2%       358
        3.50 - 3.74       22.8%       289
        3.25 - 3.49       10.5%       133
        Below 3.25         3.0%        38

        C12
      `;

      const data = scraper.extractCDSData(cdsText);

      expect(data.gpa_25).toBeDefined();
      expect(data.gpa_75).toBeDefined();
    });

    test('should handle concatenated format without spaces', () => {
      const cdsText = `
        C11
        4.00                    40
        3.75-3.99              35
        3.50-3.74              18
        3.25-3.49               5
        Below3.25               2
        C12
      `;

      const data = scraper.extractCDSData(cdsText);

      expect(data.gpa_25).toBeDefined();
      expect(data.gpa_75).toBeDefined();
    });

    test('should handle "High School GPA" label variations', () => {
      const cdsText = `
        Percent of enrolled students with HS GPA in ranges:

        4.00                    50%
        3.75 - 3.99            30%
        3.50 - 3.74            15%
        3.25 - 3.49             5%
      `;

      const data = scraper.extractCDSData(cdsText);

      expect(data.gpa_25).toBeDefined();
      expect(data.gpa_75).toBeDefined();
    });
  });

  describe('Integration with Other Metrics', () => {
    test('should extract GPA alongside SAT/ACT scores', () => {
      const cdsText = `
        C9. SAT Scores
        SAT Composite    1400 1450 1520

        C11. GPA Distribution
        4.00                    60%
        3.75 - 3.99            25%
        3.50 - 3.74            12%
        Below 3.50              3%

        C12
      `;

      const data = scraper.extractCDSData(cdsText);

      // Should extract both test scores and GPA
      expect(data.sat_25th).toBeDefined();
      expect(data.sat_75th).toBeDefined();
      expect(data.gpa_25).toBeDefined();
      expect(data.gpa_75).toBeDefined();
    });
  });
});

// Test runner
if (require.main === module) {
  console.log('Running GPA Extraction Tests...\n');

  const testResults = {
    passed: 0,
    failed: 0,
    total: 0
  };

  // Run basic smoke test
  const scraper = new CDSScraper({ timeout: 5000 });

  const testCases = [
    {
      name: 'Clear Distribution',
      text: `
        C11
        4.00                    45%
        3.75 - 3.99            30%
        3.50 - 3.74            15%
        3.25 - 3.49             8%
        3.00 - 3.24             2%
        C12
      `,
      expect: (data) => data.gpa_25 && data.gpa_75 && data.gpa_25 > data.gpa_75
    },
    {
      name: 'Average GPA',
      text: 'Average High School GPA: 3.75',
      expect: (data) => data.gpa_25 && data.gpa_75
    },
    {
      name: 'No GPA Data',
      text: 'C11. (No data) C12',
      expect: (data) => !data.gpa_25 && !data.gpa_75
    }
  ];

  testCases.forEach(({ name, text, expect: expectFn }) => {
    testResults.total++;
    try {
      const data = scraper.extractCDSData(text);
      if (expectFn(data)) {
        console.log(`✓ ${name}`);
        testResults.passed++;
      } else {
        console.log(`✗ ${name} - Expectation not met`);
        testResults.failed++;
      }
    } catch (error) {
      console.log(`✗ ${name} - ${error.message}`);
      testResults.failed++;
    }
  });

  console.log(`\nResults: ${testResults.passed}/${testResults.total} passed`);
  process.exit(testResults.failed > 0 ? 1 : 0);
}

module.exports = { };
