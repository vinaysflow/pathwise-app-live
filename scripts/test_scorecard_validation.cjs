/**
 * Phase 3: Data Validation Tests (TDD - RED/GREEN)
 *
 * Test validation rules for College Scorecard import
 * Ensures data quality before importing to database
 */

const { mapScorecardToSchema } = require('./test_scorecard_sample.cjs');

// Validation functions
function validateAcceptanceRate(rate) {
  if (rate === null || rate === undefined) return true; // NULL is acceptable
  return rate >= 0.1 && rate <= 99.9;
}

function validateSATScore(score) {
  if (score === null || score === undefined) return true;
  return score >= 400 && score <= 1600;
}

function validateSATRange(sat25, sat75) {
  if (sat25 === null || sat75 === null) return true;
  if (!validateSATScore(sat25) || !validateSATScore(sat75)) return false;
  return sat25 <= sat75;
}

function validateACTScore(score) {
  if (score === null || score === undefined) return true;
  return score >= 1 && score <= 36;
}

function validateACTRange(act25, act75) {
  if (act25 === null || act75 === null) return true;
  if (!validateACTScore(act25) || !validateACTScore(act75)) return false;
  return act25 <= act75;
}

function validateEnrollment(enrollment) {
  if (enrollment === null || enrollment === undefined) return true;
  return enrollment > 0 && enrollment < 100000; // Reasonable upper limit
}

function validateSchoolName(name) {
  if (!name || name === 'NULL') return false;
  return name.length > 0 && name.length <= 255;
}

function validateStateCode(state) {
  if (!state || state === 'NULL') return false;
  return state.length === 2; // Two-letter state code
}

function validateSchoolType(type) {
  if (!type) return false;
  return ['Public', 'Private', 'For-profit'].includes(type);
}

function validateSchool(school) {
  const errors = [];

  if (!validateSchoolName(school.name)) {
    errors.push('Invalid school name');
  }

  if (!validateAcceptanceRate(school.acceptance_rate)) {
    errors.push(`Invalid acceptance rate: ${school.acceptance_rate}`);
  }

  if (!validateSATRange(school.sat_25th, school.sat_75th)) {
    errors.push(`Invalid SAT range: ${school.sat_25th}-${school.sat_75th}`);
  }

  if (!validateACTRange(school.act_25th, school.act_75th)) {
    errors.push(`Invalid ACT range: ${school.act_25th}-${school.act_75th}`);
  }

  if (!validateEnrollment(school.enrollment)) {
    errors.push(`Invalid enrollment: ${school.enrollment}`);
  }

  if (!validateStateCode(school.state_code)) {
    errors.push(`Invalid state code: ${school.state_code}`);
  }

  if (!validateSchoolType(school.type)) {
    errors.push(`Invalid school type: ${school.type}`);
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

// Test suite
function runValidationTests() {
  console.log('🧪 College Scorecard Validation Tests');
  console.log('='.repeat(80));
  console.log();

  let passed = 0;
  let failed = 0;

  function test(name, fn) {
    try {
      fn();
      console.log(`✅ ${name}`);
      passed++;
    } catch (error) {
      console.log(`❌ ${name}`);
      console.log(`   Error: ${error.message}`);
      failed++;
    }
  }

  function assert(condition, message) {
    if (!condition) {
      throw new Error(message || 'Assertion failed');
    }
  }

  function assertEquals(actual, expected, message) {
    if (actual !== expected) {
      throw new Error(message || `Expected ${expected}, got ${actual}`);
    }
  }

  // Acceptance Rate Tests
  console.log('1️⃣  Acceptance Rate Validation:');
  test('accepts valid acceptance rate (50%)', () => {
    assert(validateAcceptanceRate(50), 'Should accept 50%');
  });

  test('accepts null acceptance rate', () => {
    assert(validateAcceptanceRate(null), 'Should accept null');
  });

  test('rejects acceptance rate > 100%', () => {
    assert(!validateAcceptanceRate(150), 'Should reject 150%');
  });

  test('rejects acceptance rate < 0.1%', () => {
    assert(!validateAcceptanceRate(0.05), 'Should reject 0.05%');
  });

  test('accepts boundary values (0.1% and 99.9%)', () => {
    assert(validateAcceptanceRate(0.1), 'Should accept 0.1%');
    assert(validateAcceptanceRate(99.9), 'Should accept 99.9%');
  });
  console.log();

  // SAT Score Tests
  console.log('2️⃣  SAT Score Validation:');
  test('accepts valid SAT score (1200)', () => {
    assert(validateSATScore(1200), 'Should accept 1200');
  });

  test('accepts null SAT score', () => {
    assert(validateSATScore(null), 'Should accept null');
  });

  test('rejects SAT score < 400', () => {
    assert(!validateSATScore(300), 'Should reject 300');
  });

  test('rejects SAT score > 1600', () => {
    assert(!validateSATScore(1700), 'Should reject 1700');
  });

  test('accepts SAT boundary values (400 and 1600)', () => {
    assert(validateSATScore(400), 'Should accept 400');
    assert(validateSATScore(1600), 'Should accept 1600');
  });

  test('rejects SAT 25th > 75th', () => {
    assert(!validateSATRange(1500, 1400), 'Should reject 1500-1400');
  });

  test('accepts valid SAT range', () => {
    assert(validateSATRange(1200, 1450), 'Should accept 1200-1450');
  });
  console.log();

  // ACT Score Tests
  console.log('3️⃣  ACT Score Validation:');
  test('accepts valid ACT score (28)', () => {
    assert(validateACTScore(28), 'Should accept 28');
  });

  test('accepts null ACT score', () => {
    assert(validateACTScore(null), 'Should accept null');
  });

  test('rejects ACT score < 1', () => {
    assert(!validateACTScore(0), 'Should reject 0');
  });

  test('rejects ACT score > 36', () => {
    assert(!validateACTScore(40), 'Should reject 40');
  });

  test('accepts ACT boundary values (1 and 36)', () => {
    assert(validateACTScore(1), 'Should accept 1');
    assert(validateACTScore(36), 'Should accept 36');
  });

  test('rejects ACT 25th > 75th', () => {
    assert(!validateACTRange(30, 28), 'Should reject 30-28');
  });

  test('accepts valid ACT range', () => {
    assert(validateACTRange(25, 31), 'Should accept 25-31');
  });
  console.log();

  // Enrollment Tests
  console.log('4️⃣  Enrollment Validation:');
  test('accepts valid enrollment (5000)', () => {
    assert(validateEnrollment(5000), 'Should accept 5000');
  });

  test('accepts null enrollment', () => {
    assert(validateEnrollment(null), 'Should accept null');
  });

  test('rejects negative enrollment', () => {
    assert(!validateEnrollment(-100), 'Should reject -100');
  });

  test('rejects zero enrollment', () => {
    assert(!validateEnrollment(0), 'Should reject 0');
  });

  test('rejects unreasonably large enrollment', () => {
    assert(!validateEnrollment(200000), 'Should reject 200000');
  });
  console.log();

  // School Name Tests
  console.log('5️⃣  School Name Validation:');
  test('accepts valid school name', () => {
    assert(validateSchoolName('Yale University'), 'Should accept "Yale University"');
  });

  test('rejects empty school name', () => {
    assert(!validateSchoolName(''), 'Should reject empty string');
  });

  test('rejects null school name', () => {
    assert(!validateSchoolName(null), 'Should reject null');
  });

  test('rejects "NULL" string', () => {
    assert(!validateSchoolName('NULL'), 'Should reject "NULL"');
  });
  console.log();

  // State Code Tests
  console.log('6️⃣  State Code Validation:');
  test('accepts valid state code (CA)', () => {
    assert(validateStateCode('CA'), 'Should accept "CA"');
  });

  test('rejects invalid state code length', () => {
    assert(!validateStateCode('CAL'), 'Should reject "CAL"');
    assert(!validateStateCode('C'), 'Should reject "C"');
  });

  test('rejects null state code', () => {
    assert(!validateStateCode(null), 'Should reject null');
  });
  console.log();

  // School Type Tests
  console.log('7️⃣  School Type Validation:');
  test('accepts "Public"', () => {
    assert(validateSchoolType('Public'), 'Should accept "Public"');
  });

  test('accepts "Private"', () => {
    assert(validateSchoolType('Private'), 'Should accept "Private"');
  });

  test('accepts "For-profit"', () => {
    assert(validateSchoolType('For-profit'), 'Should accept "For-profit"');
  });

  test('rejects invalid type', () => {
    assert(!validateSchoolType('Unknown'), 'Should reject "Unknown"');
  });

  test('rejects null type', () => {
    assert(!validateSchoolType(null), 'Should reject null');
  });
  console.log();

  // Full School Validation Tests
  console.log('8️⃣  Full School Object Validation:');
  test('accepts valid complete school', () => {
    const school = {
      name: 'Yale University',
      acceptance_rate: 3.9,
      sat_25th: 1480,
      sat_75th: 1560,
      act_25th: 33,
      act_75th: 35,
      enrollment: 6000,
      city: 'New Haven',
      state_code: 'CT',
      type: 'Private'
    };
    const result = validateSchool(school);
    assert(result.valid, `Should be valid: ${result.errors.join(', ')}`);
  });

  test('rejects school with invalid acceptance rate', () => {
    const school = {
      name: 'Test University',
      acceptance_rate: 150, // Invalid
      sat_25th: 1200,
      sat_75th: 1400,
      act_25th: 25,
      act_75th: 30,
      enrollment: 5000,
      state_code: 'CA',
      type: 'Public'
    };
    const result = validateSchool(school);
    assert(!result.valid, 'Should be invalid');
    assert(result.errors.some(e => e.includes('acceptance rate')), 'Should report acceptance rate error');
  });

  test('rejects school with SAT 25th > 75th', () => {
    const school = {
      name: 'Test University',
      acceptance_rate: 50,
      sat_25th: 1400, // Invalid: higher than 75th
      sat_75th: 1200,
      act_25th: 25,
      act_75th: 30,
      enrollment: 5000,
      state_code: 'CA',
      type: 'Public'
    };
    const result = validateSchool(school);
    assert(!result.valid, 'Should be invalid');
    assert(result.errors.some(e => e.includes('SAT')), 'Should report SAT error');
  });
  console.log();

  // Mapping Function Tests
  console.log('9️⃣  Scorecard Mapping Function Tests:');
  test('correctly maps Alabama A&M data', () => {
    const scorecardRow = {
      UNITID: '100654',
      INSTNM: 'Alabama A & M University',
      ADM_RATE: '0.6622',
      SATVR25: '420',
      SATMT25: '390',
      SATVR75: '540',
      SATMT75: '520',
      ACTCM25: '14',
      ACTCM75: '19',
      UGDS: '5726',
      CITY: 'Normal',
      STABBR: 'AL',
      CONTROL: '1',
      TUITIONFEE_IN: '10000',
      TUITIONFEE_OUT: '20000'
    };

    const mapped = mapScorecardToSchema(scorecardRow);

    assertEquals(mapped.name, 'Alabama A & M University', 'Name should match');
    assertEquals(mapped.acceptance_rate, 66.22, 'Acceptance rate should be 66.22%');
    assertEquals(mapped.sat_25th, 810, 'SAT 25th should be 810 (420+390)');
    assertEquals(mapped.sat_75th, 1060, 'SAT 75th should be 1060 (540+520)');
    assertEquals(mapped.act_25th, 14, 'ACT 25th should be 14');
    assertEquals(mapped.act_75th, 19, 'ACT 75th should be 19');
    assertEquals(mapped.enrollment, 5726, 'Enrollment should be 5726');
    assertEquals(mapped.city, 'Normal', 'City should be Normal');
    assertEquals(mapped.state_code, 'AL', 'State should be AL');
    assertEquals(mapped.type, 'Public', 'Type should be Public');
  });

  test('handles NULL values correctly', () => {
    const scorecardRow = {
      UNITID: '100000',
      INSTNM: 'Test University',
      ADM_RATE: 'NULL',
      SATVR25: 'NULL',
      SATMT25: 'NULL',
      SATVR75: 'NULL',
      SATMT75: 'NULL',
      ACTCM25: 'NULL',
      ACTCM75: 'NULL',
      UGDS: 'NULL',
      CITY: 'Testville',
      STABBR: 'TX',
      CONTROL: '2'
    };

    const mapped = mapScorecardToSchema(scorecardRow);

    assertEquals(mapped.acceptance_rate, null, 'NULL acceptance_rate should be null');
    assertEquals(mapped.sat_25th, null, 'NULL SAT should be null');
    assertEquals(mapped.act_25th, null, 'NULL ACT should be null');
    assertEquals(mapped.enrollment, null, 'NULL enrollment should be null');
  });

  test('converts decimal acceptance rate to percentage', () => {
    const scorecardRow = {
      INSTNM: 'Test',
      ADM_RATE: '0.039', // 3.9%
      STABBR: 'CA',
      CONTROL: '2'
    };

    const mapped = mapScorecardToSchema(scorecardRow);
    assertEquals(mapped.acceptance_rate, 3.9, 'Should convert 0.039 to 3.9%');
  });

  test('maps CONTROL codes to school types', () => {
    const testCases = [
      { CONTROL: '1', expected: 'Public' },
      { CONTROL: '2', expected: 'Private' },
      { CONTROL: '3', expected: 'For-profit' }
    ];

    testCases.forEach(({ CONTROL, expected }) => {
      const mapped = mapScorecardToSchema({ INSTNM: 'Test', CONTROL, STABBR: 'CA' });
      assertEquals(mapped.type, expected, `CONTROL=${CONTROL} should map to ${expected}`);
    });
  });
  console.log();

  // Summary
  console.log('='.repeat(80));
  console.log('✅ VALIDATION TESTS COMPLETE');
  console.log('='.repeat(80));
  console.log();
  console.log(`📊 Results:`);
  console.log(`   ✅ Passed: ${passed}`);
  console.log(`   ❌ Failed: ${failed}`);
  console.log(`   Total: ${passed + failed}`);
  console.log();

  if (failed === 0) {
    console.log('🎉 All tests passed! Validation rules are working correctly.');
    console.log();
    console.log('🎯 Next Step:');
    console.log('   node scripts/importCollegeScorecard.cjs --dry-run --limit 10');
    console.log();
    return true;
  } else {
    console.log('❌ Some tests failed. Fix validation rules before proceeding.');
    console.log();
    return false;
  }
}

if (require.main === module) {
  const success = runValidationTests();
  process.exit(success ? 0 : 1);
}

module.exports = {
  validateAcceptanceRate,
  validateSATScore,
  validateSATRange,
  validateACTScore,
  validateACTRange,
  validateEnrollment,
  validateSchoolName,
  validateStateCode,
  validateSchoolType,
  validateSchool
};
