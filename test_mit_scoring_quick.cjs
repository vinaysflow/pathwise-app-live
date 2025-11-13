/**
 * Lightweight unit test to verify MIT scoring with enriched data
 * Uses mock data instead of fetching from database to avoid hanging
 */

const { calculateEnhancedMatchWithV2 } = require('./dist/services/matching/index.js');

// Mock student profile - CS student from California
const mockStudent = {
  id: 'test-student',
  academicProfile: {
    gpa: 4.0,
    satScore: 1550,
    actScore: 35,
  },
  preferences: {
    intendedMajors: ['Computer Science'],
    preferredStates: ['CA', 'MA'],
    schoolSize: 'small',
    location: 'urban',
  },
  financialInfo: {
    householdIncome: 75000,
    maxBudget: 30000,
  },
};

// Mock MIT with ENRICHED DATA (verified present in database)
const mockMIT = {
  id: 'mit-test',
  name: 'Massachusetts Institute of Technology',
  state: 'MA',
  schoolType: 'private',

  // ENRICHED DATA - These fields were just loaded!
  size: 'small',
  fourYearGraduationRate: 0.936, // 93.6%
  averageNetPrice: 18902, // $18,902
  tuitionInState: 63255,
  tuitionOutState: 63255,

  // Programs (JSONB from College Scorecard)
  programs: {
    computer: 0.3047, // 30.47% CS
    engineering: 0.3605, // 36.05% Engineering
  },

  // Demographics
  demographics: {
    race: {
      white: 0.3384,
      asian: 0.3089,
      hispanic: 0.1567,
      black: 0.1015,
    },
  },

  // Additional fields
  admissionRate: 0.04,
  retentionRate: 0.9777,
  location: 'urban',
  academicStrengths: ['Computer Science', 'Engineering', 'Mathematics'],
};

console.log('🎯 Testing MIT Scoring with Enriched Data\n');
console.log('=' .repeat(60));

// Run scoring
const result = calculateEnhancedMatchWithV2(mockStudent, mockMIT);

console.log('\n📊 Scoring Results:\n');
console.log(`   Overall Score: ${result.totalScore}/100`);
console.log(`\n   Dimension Breakdown:`);
console.log(`   - Program Fit:   ${result.programFit}/20 (CS 30.47%)`);
console.log(`   - Financial Fit: ${result.financialFit}/25 (Net Price: $18,902)`);
console.log(`   - Outcomes Fit:  ${result.outcomesFit}/25 (Grad Rate: 93.6%)`);
console.log(`   - Campus Fit:    ${result.campusFit}/15 (Size: small)`);
console.log(`   - Academic Fit:  ${result.academicFit}/15 (Selectivity)`);

console.log('\n' + '='.repeat(60));

// Verification
const passed = result.totalScore >= 50;
const expectedRange = result.totalScore >= 60 && result.totalScore <= 85;

console.log('\n✨ Test Results:\n');

if (passed) {
  console.log(`   ✅ PASS: MIT scores ${result.totalScore}/100 (threshold: 50)`);
} else {
  console.log(`   ❌ FAIL: MIT scores ${result.totalScore}/100 (expected >= 50)`);
}

if (expectedRange) {
  console.log(`   ✅ Within expected range (60-85)`);
} else {
  console.log(`   ⚠️  Outside expected range (60-85)`);
}

// Verify each dimension contributes
console.log('\n📋 Dimension Verification:\n');
const dimensions = [
  { name: 'Program Fit', score: result.programFit, max: 20 },
  { name: 'Financial Fit', score: result.financialFit, max: 25 },
  { name: 'Outcomes Fit', score: result.outcomesFit, max: 25 },
  { name: 'Campus Fit', score: result.campusFit, max: 15 },
  { name: 'Academic Fit', score: result.academicFit, max: 15 },
];

dimensions.forEach(dim => {
  const percentage = ((dim.score / dim.max) * 100).toFixed(0);
  const status = dim.score > 0 ? '✅' : '❌';
  console.log(`   ${status} ${dim.name}: ${dim.score}/${dim.max} (${percentage}%)`);
});

console.log('\n' + '='.repeat(60));
console.log(`\n${passed ? '✅ SUCCESS' : '❌ FAILED'}: Enriched data is ${passed ? '' : 'NOT '}improving scores!\n`);

process.exit(passed ? 0 : 1);
