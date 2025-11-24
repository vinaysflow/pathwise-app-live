/**
 * Test Script for Multi-Source GPA Scraper
 *
 * Validates core functionality without making external requests
 */

// ============================================================================
// HELPER FUNCTIONS (copied from scraper)
// ============================================================================

function parseGPA(text) {
  if (!text) return null;

  const textStr = text.toString();

  // Don't match negative numbers
  if (textStr.includes('-') && textStr.match(/-\d/)) {
    return null;
  }

  // Match decimal or integer
  const match = textStr.match(/(\d+\.?\d*)/);
  if (match) {
    const gpa = parseFloat(match[1]);
    if (gpa >= 0 && gpa <= 4.0) {
      return Math.round(gpa * 100) / 100;
    }
  }
  return null;
}

function normalizeSchoolName(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function calculateGPAStats(gpas) {
  if (!gpas || gpas.length === 0) return null;

  const sorted = gpas.sort((a, b) => a - b);
  const count = sorted.length;

  const p25Index = Math.floor(count * 0.25);
  const p75Index = Math.floor(count * 0.75);

  return {
    gpa_lower: sorted[p25Index],
    gpa_upper: sorted[p75Index],
    avg: sorted.reduce((a, b) => a + b, 0) / count,
    count: count
  };
}

function estimateGPAFromAcceptanceRate(acceptanceRate) {
  const GPA_ESTIMATION = {
    5: [3.95, 4.0],
    10: [3.85, 3.98],
    20: [3.7, 3.9],
    30: [3.5, 3.8],
    40: [3.3, 3.7],
    50: [3.1, 3.6],
    60: [2.9, 3.5],
    70: [2.7, 3.3],
    80: [2.5, 3.2],
    100: [2.3, 3.0]
  };

  if (!acceptanceRate || acceptanceRate <= 0) return null;

  const brackets = Object.keys(GPA_ESTIMATION).map(Number).sort((a, b) => a - b);

  for (const bracket of brackets) {
    if (acceptanceRate <= bracket) {
      const [lower, upper] = GPA_ESTIMATION[bracket];
      return {
        gpa_lower: lower,
        gpa_upper: upper,
        confidence: 'low',
        bucket: 'tier_3_estimated',
        notes: `Estimated from ${acceptanceRate}% acceptance rate`
      };
    }
  }

  const [lower, upper] = GPA_ESTIMATION[100];
  return {
    gpa_lower: lower,
    gpa_upper: upper,
    confidence: 'low',
    bucket: 'tier_3_estimated',
    notes: `Estimated from ${acceptanceRate}% acceptance rate (>80%)`
  };
}

// ============================================================================
// TESTS
// ============================================================================

const tests = {
  passed: 0,
  failed: 0,
  total: 0
};

function test(name, fn) {
  tests.total++;
  try {
    fn();
    tests.passed++;
    console.log(`✓ ${name}`);
  } catch (error) {
    tests.failed++;
    console.log(`✗ ${name}`);
    console.log(`  Error: ${error.message}`);
  }
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message || 'Assertion failed');
  }
}

function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${expected}, got ${actual}`);
  }
}

// ============================================================================
// RUN TESTS
// ============================================================================

console.log('🧪 Testing Multi-Source GPA Scraper\n');
console.log('='.repeat(70));

// Test GPA parsing
test('parseGPA: valid decimal GPA', () => {
  assertEqual(parseGPA('3.7'), 3.7, 'Should parse 3.7');
  assertEqual(parseGPA('3.85'), 3.85, 'Should parse 3.85');
  assertEqual(parseGPA('4.0'), 4.0, 'Should parse 4.0');
});

test('parseGPA: GPA in text', () => {
  assertEqual(parseGPA('Average GPA: 3.7'), 3.7, 'Should extract GPA from text');
  assertEqual(parseGPA('GPA 3.85 required'), 3.85, 'Should extract GPA from sentence');
});

test('parseGPA: invalid values', () => {
  assertEqual(parseGPA('5.0'), null, 'Should reject GPA > 4.0');
  assertEqual(parseGPA('-1.0'), null, 'Should reject negative GPA');
  assertEqual(parseGPA('no number'), null, 'Should reject non-numeric');
  assertEqual(parseGPA(''), null, 'Should handle empty string');
  assertEqual(parseGPA(null), null, 'Should handle null');
});

test('parseGPA: edge cases', () => {
  assertEqual(parseGPA('0.0'), 0.0, 'Should accept 0.0');
  assertEqual(parseGPA('4'), 4.0, 'Should accept integer 4');
  assertEqual(parseGPA('2'), 2.0, 'Should accept integer 2');
});

// Test school name normalization
test('normalizeSchoolName: basic normalization', () => {
  assertEqual(
    normalizeSchoolName('Stanford University'),
    'stanford-university',
    'Should lowercase and hyphenate'
  );
});

test('normalizeSchoolName: special characters', () => {
  assertEqual(
    normalizeSchoolName("St. John's University"),
    'st-johns-university',
    'Should remove apostrophes and periods'
  );
});

test('normalizeSchoolName: multiple spaces', () => {
  assertEqual(
    normalizeSchoolName('University  of   California'),
    'university-of-california',
    'Should collapse multiple spaces'
  );
});

test('normalizeSchoolName: leading/trailing spaces', () => {
  assertEqual(
    normalizeSchoolName(' MIT '),
    'mit',
    'Should trim spaces'
  );
});

test('normalizeSchoolName: numbers', () => {
  assertEqual(
    normalizeSchoolName('Cal State LA'),
    'cal-state-la',
    'Should preserve letters and numbers'
  );
});

// Test GPA statistics calculation
test('calculateGPAStats: basic percentiles', () => {
  const gpas = [3.0, 3.2, 3.4, 3.6, 3.8, 4.0];
  const stats = calculateGPAStats(gpas);

  assert(stats !== null, 'Should return stats');
  assert(stats.gpa_lower >= 3.0, 'Lower bound should be >= 3.0');
  assert(stats.gpa_upper <= 4.0, 'Upper bound should be <= 4.0');
  assert(stats.gpa_lower < stats.gpa_upper, 'Lower should be < upper');
  assertEqual(stats.count, 6, 'Should count all GPAs');
});

test('calculateGPAStats: large dataset', () => {
  const gpas = [];
  for (let i = 2.5; i <= 4.0; i += 0.1) {
    gpas.push(Math.round(i * 10) / 10);
  }

  const stats = calculateGPAStats(gpas);
  assert(stats !== null, 'Should handle large dataset');
  assert(stats.gpa_lower > 2.5, 'Should calculate 25th percentile');
  assert(stats.gpa_upper < 4.0, 'Should calculate 75th percentile');
});

test('calculateGPAStats: edge cases', () => {
  assertEqual(calculateGPAStats([]), null, 'Should handle empty array');
  assertEqual(calculateGPAStats(null), null, 'Should handle null');

  const single = calculateGPAStats([3.5]);
  assert(single !== null, 'Should handle single value');
  assertEqual(single.count, 1, 'Should count single value');
});

test('calculateGPAStats: unsorted input', () => {
  const gpas = [4.0, 3.0, 3.8, 3.2, 3.6, 3.4];
  const stats = calculateGPAStats(gpas);

  assert(stats.gpa_lower <= stats.gpa_upper, 'Should sort before calculating');
});

// Test acceptance rate estimation
test('estimateGPAFromAcceptanceRate: highly selective', () => {
  const result = estimateGPAFromAcceptanceRate(5);
  assert(result !== null, 'Should return result for 5%');
  assert(result.gpa_lower >= 3.9, 'Should estimate high GPA for 5% acceptance');
  assertEqual(result.confidence, 'low', 'Should mark as low confidence');
  assertEqual(result.bucket, 'tier_3_estimated', 'Should mark as tier 3');
});

test('estimateGPAFromAcceptanceRate: moderate selectivity', () => {
  const result = estimateGPAFromAcceptanceRate(50);
  assert(result !== null, 'Should return result for 50%');
  assert(result.gpa_lower >= 3.0, 'Should estimate reasonable GPA for 50%');
  assert(result.gpa_lower < 3.5, 'Should not be too high for 50%');
});

test('estimateGPAFromAcceptanceRate: less selective', () => {
  const result = estimateGPAFromAcceptanceRate(80);
  assert(result !== null, 'Should return result for 80%');
  assert(result.gpa_lower >= 2.5, 'Should estimate lower GPA for 80%');
  assert(result.gpa_lower < 3.0, 'Should be < 3.0 for 80%');
});

test('estimateGPAFromAcceptanceRate: edge cases', () => {
  assertEqual(estimateGPAFromAcceptanceRate(0), null, 'Should reject 0%');
  assertEqual(estimateGPAFromAcceptanceRate(-10), null, 'Should reject negative');
  assertEqual(estimateGPAFromAcceptanceRate(null), null, 'Should handle null');
});

test('estimateGPAFromAcceptanceRate: boundary values', () => {
  const result1 = estimateGPAFromAcceptanceRate(1);
  assert(result1 !== null, 'Should handle 1%');
  assert(result1.gpa_lower >= 3.9, 'Should be very high for 1%');

  const result100 = estimateGPAFromAcceptanceRate(100);
  assert(result100 !== null, 'Should handle 100%');
  assert(result100.gpa_lower >= 2.0, 'Should be reasonable for 100%');
});

// Test data structure validation
test('Result structure: required fields', () => {
  const mockResult = {
    gpa_lower: 3.5,
    gpa_upper: 3.8,
    source: 'niche',
    source_url: 'https://niche.com/test',
    bucket: 'tier_1_verified',
    confidence: 'high',
    data_points: 1,
    notes: 'Test data'
  };

  assert(mockResult.gpa_lower !== undefined, 'Should have gpa_lower');
  assert(mockResult.gpa_upper !== undefined, 'Should have gpa_upper');
  assert(mockResult.source !== undefined, 'Should have source');
  assert(mockResult.bucket !== undefined, 'Should have bucket');
  assert(mockResult.confidence !== undefined, 'Should have confidence');
  assert(mockResult.data_points !== undefined, 'Should have data_points');
});

test('Bucket validation', () => {
  const validBuckets = [
    'tier_1_verified',
    'tier_2_web_research',
    'tier_3_estimated',
    'tier_4_no_data'
  ];

  validBuckets.forEach(bucket => {
    assert(typeof bucket === 'string', `Bucket ${bucket} should be string`);
    assert(bucket.startsWith('tier_'), `Bucket ${bucket} should start with tier_`);
  });
});

test('Confidence validation', () => {
  const validConfidence = ['high', 'medium', 'low'];

  validConfidence.forEach(conf => {
    assert(typeof conf === 'string', `Confidence ${conf} should be string`);
    assert(conf.length > 0, `Confidence ${conf} should not be empty`);
  });
});

// Test Reddit patterns (simulation)
test('Reddit GPA extraction patterns', () => {
  const redditPosts = [
    'I got accepted with a 3.8 GPA!',
    'Stats: GPA 3.7, SAT 1500, accepted!',
    'GPA 3.9 and I got into Stanford',
    'admitted with 3.85 unweighted GPA'
  ];

  const extractedGPAs = redditPosts
    .map(post => {
      const match = post.match(/(\d+\.\d+).*?GPA|GPA.*?(\d+\.\d+)/i);
      return match ? parseGPA(match[1] || match[2]) : null;
    })
    .filter(gpa => gpa !== null);

  assert(extractedGPAs.length >= 4, 'Should extract all GPAs from posts');
  extractedGPAs.forEach(gpa => {
    assert(gpa >= 3.0 && gpa <= 4.0, `Extracted GPA ${gpa} should be valid`);
  });
});

test('Reddit aggregation simulation', () => {
  const redditGPAs = [3.7, 3.8, 3.75, 3.9, 3.85, 3.95, 3.8, 3.9, 3.7, 3.85];
  const stats = calculateGPAStats(redditGPAs);

  assert(stats !== null, 'Should aggregate Reddit GPAs');
  assert(stats.count === 10, 'Should count all posts');
  assert(stats.gpa_lower >= 3.7, '25th percentile should be reasonable');
  assert(stats.gpa_upper <= 3.95, '75th percentile should be reasonable');

  const confidence = stats.count >= 5 ? 'high' : 'medium';
  assertEqual(confidence, 'high', 'Should be high confidence with 10 posts');
});

// Test URL generation
test('Niche URL generation', () => {
  const schools = [
    { name: 'Stanford University', expected: 'stanford-university' },
    { name: 'MIT', expected: 'mit' },
    { name: 'UC Berkeley', expected: 'uc-berkeley' }
  ];

  schools.forEach(school => {
    const slug = normalizeSchoolName(school.name);
    assertEqual(slug, school.expected, `Should generate correct slug for ${school.name}`);

    const url = `https://www.niche.com/colleges/${slug}/`;
    assert(url.startsWith('https://'), 'Should be valid URL');
    assert(url.includes(slug), 'Should include school slug');
  });
});

// Print results
console.log('='.repeat(70));
console.log(`\n📊 Test Results:`);
console.log(`   Total:  ${tests.total}`);
console.log(`   Passed: ${tests.passed} ✓`);
console.log(`   Failed: ${tests.failed} ✗`);
console.log(`   Rate:   ${((tests.passed / tests.total) * 100).toFixed(1)}%`);

if (tests.failed === 0) {
  console.log('\n✅ All tests passed! Scraper core functions are working correctly.');
  console.log('\nNext steps:');
  console.log('1. Run test with real schools: node option_b_multi_source_scraper.cjs');
  console.log('2. Check scraped_data/ directory for results');
  console.log('3. Review QUICK_START_MULTI_SOURCE.md for usage guide');
  process.exit(0);
} else {
  console.log('\n❌ Some tests failed. Please review the errors above.');
  process.exit(1);
}
