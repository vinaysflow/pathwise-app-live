/**
 * TDD TESTS: Field of Study Data Extraction
 *
 * Tests MUST pass before implementation is considered complete.
 *
 * Test Coverage:
 * 1. CSV Parsing - read and parse Field of Study CSV
 * 2. Data Filtering - filter to Bachelor's programs only
 * 3. Tier Inference - calculate tier based on school + program metrics
 * 4. Program Grouping - group programs by school UNITID
 * 5. JSON Transformation - convert to { program: tier } format
 * 6. Edge Cases - missing data, null values, boundary conditions
 * 7. Database Schema - verify output matches expected format
 */

const fs = require('fs');
const path = require('path');

console.log('🧪 TDD TESTS: Field of Study Data Extraction\n');

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

const test = (name, fn) => {
  totalTests++;
  try {
    const result = fn();
    if (result === true || result === undefined) {
      passedTests++;
      console.log(`✅ PASS: ${name}`);
    } else {
      failedTests++;
      console.log(`❌ FAIL: ${name}`);
    }
  } catch (error) {
    failedTests++;
    console.log(`❌ ERROR: ${name}`);
    console.log(`   ${error.message}`);
  }
};

// Import functions to test (will fail initially - that's expected in TDD)
let extractPrograms, inferTier, transformToJSON, parseCSVRow;

try {
  const module = require('./populateStrengthsFromFieldOfStudy.cjs');
  extractPrograms = module.extractPrograms;
  inferTier = module.inferTier;
  transformToJSON = module.transformToJSON;
  parseCSVRow = module.parseCSVRow;
} catch (e) {
  console.log('⚠️  Module not yet created (expected in TDD) - tests will guide implementation\n');
}

console.log('═'.repeat(70));
console.log('TEST SUITE 1: CSV PARSING');
console.log('═'.repeat(70));
console.log();

test('parseCSVRow - parses valid CSV row into object', () => {
  if (!parseCSVRow) return false;

  const row = '100654,001002,Alabama A & M University,Public,1,1101,Computer Science.,3,Bachelor\'s Degree,45,65000';
  const result = parseCSVRow(row);

  return result.unitid === '100654' &&
         result.programName === 'Computer Science.' &&
         result.credLevel === '3' &&
         result.enrollment === 45 &&
         result.medianEarnings === 65000;
});

test('parseCSVRow - handles missing earnings (PrivacySuppressed)', () => {
  if (!parseCSVRow) return false;

  const row = '100654,001002,School Name,Public,1,1101,Biology,3,Bachelor\'s Degree,30,PrivacySuppressed';
  const result = parseCSVRow(row);

  return result.medianEarnings === null || result.medianEarnings === 0;
});

test('parseCSVRow - handles missing enrollment (NULL)', () => {
  if (!parseCSVRow) return false;

  const row = '100654,001002,School Name,Public,1,1101,History,3,Bachelor\'s Degree,NULL,45000';
  const result = parseCSVRow(row);

  return result.enrollment === null || result.enrollment === 0;
});

test('parseCSVRow - filters out non-Bachelor programs (credLevel !== 3)', () => {
  if (!parseCSVRow) return false;

  const row = '100654,001002,School Name,Public,1,1101,MBA,5,Master\'s Degree,100,80000';
  const result = parseCSVRow(row);

  // Should return null or undefined for non-bachelor programs
  return result === null || result === undefined || result.credLevel !== '3';
});

console.log();
console.log('═'.repeat(70));
console.log('TEST SUITE 2: TIER INFERENCE ALGORITHM');
console.log('═'.repeat(70));
console.log();

test('inferTier - Elite school (accept < 10%) + popular program = Top-Tier', () => {
  if (!inferTier) return false;

  const school = { acceptance_rate: 5, name: 'MIT' };
  const program = { medianEarnings: 75000, enrollment: 100 };

  return inferTier(school, program) === 'Top-Tier';
});

test('inferTier - High-earning program (>$70K) = Top-Tier', () => {
  if (!inferTier) return false;

  const school = { acceptance_rate: 50, name: 'State U' };
  const program = { medianEarnings: 85000, enrollment: 20 };

  return inferTier(school, program) === 'Top-Tier';
});

test('inferTier - Selective school (accept < 30%) + decent earnings = Strong', () => {
  if (!inferTier) return false;

  const school = { acceptance_rate: 25, name: 'Good College' };
  const program = { medianEarnings: 55000, enrollment: 40 };

  return inferTier(school, program) === 'Strong';
});

test('inferTier - Medium enrollment + decent earnings = Strong', () => {
  if (!inferTier) return false;

  const school = { acceptance_rate: 60, name: 'Large U' };
  const program = { medianEarnings: 52000, enrollment: 150 };

  return inferTier(school, program) === 'Strong';
});

test('inferTier - Average program = Solid', () => {
  if (!inferTier) return false;

  const school = { acceptance_rate: 70, name: 'Average College' };
  const program = { medianEarnings: 40000, enrollment: 15 };

  return inferTier(school, program) === 'Solid';
});

test('inferTier - Handles missing earnings gracefully', () => {
  if (!inferTier) return false;

  const school = { acceptance_rate: 50, name: 'Some School' };
  const program = { medianEarnings: null, enrollment: 25 };

  const tier = inferTier(school, program);
  return tier === 'Solid' || tier === 'Strong'; // Fallback logic
});

test('inferTier - Handles missing enrollment gracefully', () => {
  if (!inferTier) return false;

  const school = { acceptance_rate: 20, name: 'Selective School' };
  const program = { medianEarnings: 60000, enrollment: null };

  const tier = inferTier(school, program);
  return tier === 'Top-Tier' || tier === 'Strong'; // Based on earnings only
});

test('inferTier - Very low acceptance (<5%) overrides everything to Top-Tier', () => {
  if (!inferTier) return false;

  const school = { acceptance_rate: 3, name: 'Harvard' };
  const program = { medianEarnings: 30000, enrollment: 5 }; // Even low earnings

  return inferTier(school, program) === 'Top-Tier';
});

console.log();
console.log('═'.repeat(70));
console.log('TEST SUITE 3: JSON TRANSFORMATION');
console.log('═'.repeat(70));
console.log();

test('transformToJSON - converts program array to object with tiers', () => {
  if (!transformToJSON) return false;

  const programs = [
    { programName: 'Computer Science', tier: 'Top-Tier' },
    { programName: 'Biology', tier: 'Strong' },
    { programName: 'English', tier: 'Solid' }
  ];

  const result = transformToJSON(programs);

  return typeof result === 'object' &&
         result['Computer Science'] === 'Top-Tier' &&
         result['Biology'] === 'Strong' &&
         result['English'] === 'Solid';
});

test('transformToJSON - cleans program names (removes trailing periods)', () => {
  if (!transformToJSON) return false;

  const programs = [
    { programName: 'Computer Science.', tier: 'Top-Tier' }
  ];

  const result = transformToJSON(programs);

  return result['Computer Science'] === 'Top-Tier';
});

test('transformToJSON - handles duplicate programs (keeps highest tier)', () => {
  if (!transformToJSON) return false;

  const programs = [
    { programName: 'Engineering', tier: 'Solid' },
    { programName: 'Engineering', tier: 'Top-Tier' } // Duplicate with higher tier
  ];

  const result = transformToJSON(programs);

  // Should keep Top-Tier, not Solid
  return result['Engineering'] === 'Top-Tier';
});

test('transformToJSON - returns empty object for empty array', () => {
  if (!transformToJSON) return false;

  const result = transformToJSON([]);

  return typeof result === 'object' && Object.keys(result).length === 0;
});

console.log();
console.log('═'.repeat(70));
console.log('TEST SUITE 4: PROGRAM EXTRACTION (Integration)');
console.log('═'.repeat(70));
console.log();

test('extractPrograms - extracts programs for a given UNITID', () => {
  if (!extractPrograms) return false;

  const mockCSVData = [
    { unitid: '100654', programName: 'Computer Science', credLevel: '3', enrollment: 50, medianEarnings: 70000 },
    { unitid: '100654', programName: 'Biology', credLevel: '3', enrollment: 40, medianEarnings: 50000 },
    { unitid: '999999', programName: 'Other School Program', credLevel: '3', enrollment: 30, medianEarnings: 45000 }
  ];

  const school = { college_scorecard_id: '100654', acceptance_rate: 15 };
  const result = extractPrograms(school, mockCSVData);

  return result['Computer Science'] === 'Top-Tier' &&
         result['Biology'] === 'Strong' &&
         result['Other School Program'] === undefined; // Different school
});

test('extractPrograms - handles school with no programs in CSV', () => {
  if (!extractPrograms) return false;

  const mockCSVData = [
    { unitid: '100654', programName: 'CS', credLevel: '3', enrollment: 50, medianEarnings: 70000 }
  ];

  const school = { college_scorecard_id: '999999', acceptance_rate: 50 }; // No matching UNITID
  const result = extractPrograms(school, mockCSVData);

  return typeof result === 'object' && Object.keys(result).length === 0;
});

console.log();
console.log('═'.repeat(70));
console.log('TEST SUITE 5: EDGE CASES & BOUNDARY CONDITIONS');
console.log('═'.repeat(70));
console.log();

test('EDGE: Acceptance rate exactly 10% (boundary)', () => {
  if (!inferTier) return false;

  const school = { acceptance_rate: 10.0 };
  const program = { medianEarnings: 60000, enrollment: 60 };

  const tier = inferTier(school, program);
  return tier === 'Top-Tier' || tier === 'Strong'; // Either is acceptable at boundary
});

test('EDGE: Earnings exactly $70,000 (boundary)', () => {
  if (!inferTier) return false;

  const school = { acceptance_rate: 50 };
  const program = { medianEarnings: 70000, enrollment: 30 };

  return inferTier(school, program) === 'Top-Tier';
});

test('EDGE: Enrollment exactly 50 (boundary)', () => {
  if (!inferTier) return false;

  const school = { acceptance_rate: 8 };
  const program = { medianEarnings: 50000, enrollment: 50 };

  return inferTier(school, program) === 'Top-Tier';
});

test('EDGE: Zero enrollment program', () => {
  if (!inferTier) return false;

  const school = { acceptance_rate: 20 };
  const program = { medianEarnings: 60000, enrollment: 0 };

  const tier = inferTier(school, program);
  return typeof tier === 'string' && tier.length > 0; // Should still return a tier
});

test('EDGE: Negative earnings (data error)', () => {
  if (!inferTier) return false;

  const school = { acceptance_rate: 30 };
  const program = { medianEarnings: -5000, enrollment: 40 };

  const tier = inferTier(school, program);
  return tier === 'Solid'; // Treat as missing/invalid data
});

test('EDGE: Program name with special characters', () => {
  if (!transformToJSON) return false;

  const programs = [
    { programName: 'Art & Design', tier: 'Strong' },
    { programName: 'English/Creative Writing', tier: 'Solid' }
  ];

  const result = transformToJSON(programs);

  return result['Art & Design'] === 'Strong' &&
         result['English/Creative Writing'] === 'Solid';
});

console.log();
console.log('═'.repeat(70));
console.log('TEST SUITE 6: OUTPUT FORMAT VALIDATION');
console.log('═'.repeat(70));
console.log();

test('OUTPUT: Result is valid JSON object', () => {
  if (!transformToJSON) return false;

  const programs = [
    { programName: 'CS', tier: 'Top-Tier' }
  ];

  const result = transformToJSON(programs);

  try {
    JSON.stringify(result);
    return true;
  } catch (e) {
    return false;
  }
});

test('OUTPUT: Tier values are only valid strings', () => {
  if (!inferTier) return false;

  const validTiers = ['Top-Tier', 'Strong', 'Solid', 'Developing'];

  const school = { acceptance_rate: 50 };
  const program1 = { medianEarnings: 80000, enrollment: 50 };
  const program2 = { medianEarnings: 55000, enrollment: 40 };
  const program3 = { medianEarnings: 35000, enrollment: 20 };

  const tier1 = inferTier(school, program1);
  const tier2 = inferTier(school, program2);
  const tier3 = inferTier(school, program3);

  return validTiers.includes(tier1) &&
         validTiers.includes(tier2) &&
         validTiers.includes(tier3);
});

test('OUTPUT: Object keys are strings without trailing dots', () => {
  if (!transformToJSON) return false;

  const programs = [
    { programName: 'Computer Science.', tier: 'Top-Tier' },
    { programName: 'Biology.', tier: 'Strong' }
  ];

  const result = transformToJSON(programs);
  const keys = Object.keys(result);

  return keys.every(key => !key.endsWith('.'));
});

console.log();
console.log('═'.repeat(70));
console.log('TEST REPORT');
console.log('═'.repeat(70));
console.log();
console.log(`Total Tests: ${totalTests}`);
console.log(`✅ Passed: ${passedTests}`);
console.log(`❌ Failed: ${failedTests}`);
console.log();

const successRate = ((passedTests / totalTests) * 100).toFixed(1);
console.log(`Success Rate: ${successRate}%`);
console.log();

if (failedTests === 0) {
  console.log('🎉 ALL TESTS PASSING - Implementation is complete!');
  process.exit(0);
} else {
  console.log('⚠️  TESTS FAILING - Continue implementing until all pass');
  process.exit(1);
}
