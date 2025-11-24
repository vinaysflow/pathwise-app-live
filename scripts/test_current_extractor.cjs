/**
 * Test Current CDS Extractor on Sample PDFs
 *
 * Tests the existing extractor logic on Yale, Harvard, and UNC PDFs
 * to see if it can already handle the identified patterns.
 */

const fs = require('fs');
const path = require('path');
const CDSScraper = require('./data-import/scrapers/cdsScraper.cjs');

console.log('🧪 Testing Current CDS Extractor');
console.log('='.repeat(80));
console.log();

const scraper = new CDSScraper();

// Test files
const testFiles = [
  {
    name: 'Yale University',
    file: '/tmp/cds_Yale_University.txt',
    expected: {
      sat_25th: 1480,
      sat_75th: 1560,
      act_25th: 33,
      act_75th: 35
    }
  },
  {
    name: 'Harvard University',
    file: '/tmp/cds_Harvard_University.txt',
    expected: {
      sat_25th: 740, // Reading 25th
      sat_75th: 800, // Math 75th (combined they don't show composite in this format)
      act_25th: 34,
      act_75th: 36
    }
  },
  {
    name: 'UNC Chapel Hill',
    file: '/tmp/cds_University_of_North_Carolina_at_Chapel_Hill.txt',
    expected: null // We'll see what we get
  }
];

console.log('📋 Test Results:');
console.log();

for (const test of testFiles) {
  if (!fs.existsSync(test.file)) {
    console.log(`⚠️  ${test.name}: File not found`);
    console.log();
    continue;
  }

  const cdsText = fs.readFileSync(test.file, 'utf8');
  const extracted = scraper.extractCDSData(cdsText);

  console.log(`🎓 ${test.name}`);
  console.log('-'.repeat(80));

  // Show what was extracted
  console.log('Extracted Data:');
  console.log(`  Acceptance Rate: ${extracted.acceptance_rate !== null ? extracted.acceptance_rate + '%' : 'NOT FOUND'}`);
  console.log(`  SAT 25th: ${extracted.sat_25th !== null ? extracted.sat_25th : 'NOT FOUND'}`);
  console.log(`  SAT 75th: ${extracted.sat_75th !== null ? extracted.sat_75th : 'NOT FOUND'}`);
  console.log(`  SAT Average: ${extracted.sat_average !== null ? extracted.sat_average : 'NOT FOUND'}`);
  console.log(`  ACT 25th: ${extracted.act_25th !== null ? extracted.act_25th : 'NOT FOUND'}`);
  console.log(`  ACT 75th: ${extracted.act_75th !== null ? extracted.act_75th : 'NOT FOUND'}`);
  console.log(`  Enrollment: ${extracted.total_enrollment !== null ? extracted.total_enrollment.toLocaleString() : 'NOT FOUND'}`);

  // Compare with expected (if available)
  if (test.expected) {
    console.log();
    console.log('Expected vs Actual:');
    const checks = [
      { field: 'SAT 25th', expected: test.expected.sat_25th, actual: extracted.sat_25th },
      { field: 'SAT 75th', expected: test.expected.sat_75th, actual: extracted.sat_75th },
      { field: 'ACT 25th', expected: test.expected.act_25th, actual: extracted.act_25th },
      { field: 'ACT 75th', expected: test.expected.act_75th, actual: extracted.act_75th }
    ];

    for (const check of checks) {
      if (check.expected !== undefined) {
        const match = check.actual === check.expected;
        const icon = match ? '✅' : '❌';
        console.log(`  ${icon} ${check.field}: Expected ${check.expected}, Got ${check.actual}`);
      }
    }
  }

  console.log();
}

console.log('='.repeat(80));
console.log('✅ Testing Complete');
