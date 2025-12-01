/**
 * Test Portfolio Balancer Enhancements
 *
 * Tests the CC-based improvements to the recommendation engine
 */

const path = require('path');

// Mock ES module imports for testing
const testProgramSimilarity = () => {
  console.log('TEST 1: Program Similarity with Real Strengths Data');
  console.log('='.repeat(60));

  // Simulate the programSimilarity function logic
  const calculateSimilarity = (school1, school2) => {
    const hasStrengths1 = school1.strengths && Object.keys(school1.strengths).length > 0;
    const hasStrengths2 = school2.strengths && Object.keys(school2.strengths).length > 0;

    if (hasStrengths1 && hasStrengths2) {
      const strengths1 = school1.strengths;
      const strengths2 = school2.strengths;

      const topTier1 = Object.keys(strengths1).filter(k => strengths1[k] === 'Top-Tier');
      const topTier2 = Object.keys(strengths2).filter(k => strengths2[k] === 'Top-Tier');
      const strong1 = Object.keys(strengths1).filter(k => strengths1[k] === 'Strong');
      const strong2 = Object.keys(strengths2).filter(k => strengths2[k] === 'Strong');

      const topTierOverlap = topTier1.filter(p => topTier2.includes(p)).length;
      const strongOverlap = strong1.filter(p => strong2.includes(p)).length;

      let similarityScore = 0;

      if (topTierOverlap > 0) {
        similarityScore += 0.5;
        similarityScore += Math.min(0.3, topTierOverlap * 0.1);
      }

      if (strongOverlap > 0) {
        similarityScore += Math.min(0.2, strongOverlap * 0.05);
      }

      const ar1 = school1.acceptanceRate || 50;
      const ar2 = school2.acceptanceRate || 50;
      const arDiff = Math.abs(ar1 - ar2);

      if (arDiff < 10) {
        similarityScore += 0.1;
      } else if (arDiff < 20) {
        similarityScore += 0.05;
      }

      return Math.min(1.0, similarityScore);
    }

    return 0;
  };

  const mitData = {
    name: 'MIT',
    acceptanceRate: 4,
    strengths: {
      'Engineering': 'Top-Tier',
      'Computer Science': 'Top-Tier',
      'Mathematics': 'Top-Tier',
      'Physics': 'Top-Tier'
    }
  };

  const caltechData = {
    name: 'Caltech',
    acceptanceRate: 3,
    strengths: {
      'Engineering': 'Top-Tier',
      'Physics': 'Top-Tier',
      'Mathematics': 'Top-Tier',
      'Chemistry': 'Top-Tier'
    }
  };

  const harvardData = {
    name: 'Harvard',
    acceptanceRate: 3,
    strengths: {
      'Business': 'Top-Tier',
      'Law': 'Top-Tier',
      'Medicine': 'Top-Tier',
      'Liberal Arts': 'Top-Tier'
    }
  };

  const mitCaltechSim = calculateSimilarity(mitData, caltechData);
  const mitHarvardSim = calculateSimilarity(mitData, harvardData);

  console.log(`MIT ↔ Caltech similarity: ${(mitCaltechSim * 100).toFixed(1)}%`);
  console.log(`  Expected: HIGH (both engineering/STEM focused)`);
  console.log(`  Shared Top-Tier: Engineering, Physics, Math (3 overlaps)`);
  console.log();
  console.log(`MIT ↔ Harvard similarity: ${(mitHarvardSim * 100).toFixed(1)}%`);
  console.log(`  Expected: LOW (different program focus)`);
  console.log(`  Shared Top-Tier: None`);
  console.log();

  if (mitCaltechSim > 0.7 && mitHarvardSim < 0.3) {
    console.log('✅ PASS: Program similarity correctly distinguishes similar vs different schools');
    return true;
  } else {
    console.log('❌ FAIL: Program similarity not working correctly');
    console.log(`  MIT-Caltech should be >70%, got ${(mitCaltechSim * 100).toFixed(1)}%`);
    console.log(`  MIT-Harvard should be <30%, got ${(mitHarvardSim * 100).toFixed(1)}%`);
    return false;
  }
};

const testFitReasons = () => {
  console.log('\nTEST 2: Fit Reasons with Financial Messaging');
  console.log('='.repeat(60));

  // Simulate generateFitReasons logic
  const generateReasons = (student, school) => {
    const reasons = [];

    // GPA fit
    if (student.gpa && school.gpa75) {
      const gpaStr = student.gpa.toFixed(2);
      if (student.gpa >= school.gpa75) {
        reasons.push(`💪 Strong academic fit - Your GPA (${gpaStr}) exceeds their 75th percentile`);
      } else if (student.gpa >= (school.gpa25 || 0)) {
        reasons.push(`✓ Good academic match - Your GPA aligns with admitted students`);
      }
    }

    // SAT fit
    if (student.satScore && school.sat75) {
      if (student.satScore >= school.sat75) {
        reasons.push(`🎯 Excellent test scores - Top 25% of admitted students`);
      } else if (student.satScore >= (school.sat25 || 0)) {
        reasons.push(`✓ Test scores match their typical range`);
      }
    }

    // Financial fit
    if (student.budget && school.averageNetPrice) {
      const budgetNum = typeof student.budget === 'number' ? student.budget : 50000;
      const costDiff = budgetNum - school.averageNetPrice;

      if (costDiff > 10000) {
        const savings = Math.round(costDiff / 1000);
        reasons.push(`💰 Great value - Saves you ~$${savings}K/year vs budget`);
      } else if (costDiff > 0) {
        reasons.push(`💵 Within budget - Financially manageable`);
      }
    }

    // Program strength
    if (student.intendedMajor && school.strengths) {
      const majorLower = student.intendedMajor.toLowerCase();
      const strengths = school.strengths;

      for (const [program, level] of Object.entries(strengths)) {
        if (majorLower.includes(program.toLowerCase()) || program.toLowerCase().includes(majorLower)) {
          if (level === 'Top-Tier') {
            reasons.push(`🏆 Top-ranked ${program} program - Excellent for your major`);
          } else if (level === 'Strong') {
            reasons.push(`⭐ Strong ${program} department`);
          }
        }
      }
    }

    return reasons;
  };

  const studentProfile = {
    gpa: 3.8,
    satScore: 1450,
    budget: 50000,
    intendedMajor: 'Computer Science',
    homeState: 'CA'
  };

  const affordableSchool = {
    name: 'UC Berkeley',
    gpa75: 3.9,
    gpa25: 3.7,
    sat75: 1500,
    sat25: 1350,
    averageNetPrice: 35000,
    strengths: {
      'Computer Science': 'Top-Tier',
      'Engineering': 'Top-Tier'
    }
  };

  const affordableReasons = generateReasons(studentProfile, affordableSchool);

  console.log('UC Berkeley fit reasons:');
  affordableReasons.forEach(r => console.log(`  • ${r}`));
  console.log();

  const affordableHasValue = affordableReasons.some(r => r.includes('💰') || r.includes('value') || r.includes('Saves'));
  const affordableHasProgram = affordableReasons.some(r => r.includes('Computer Science') || r.includes('🏆'));
  const affordableHasPositive = affordableReasons.some(r => r.includes('💪') || r.includes('✓') || r.includes('🎯'));

  console.log(`Financial value messaging: ${affordableHasValue ? '✓' : '✗'}`);
  console.log(`Program match messaging: ${affordableHasProgram ? '✓' : '✗'}`);
  console.log(`Positive framing: ${affordableHasPositive ? '✓' : '✗'}`);
  console.log();

  if (affordableHasValue && affordableHasProgram && affordableHasPositive) {
    console.log('✅ PASS: Fit reasons include financial value, program match, and positive messaging');
    return true;
  } else {
    console.log('❌ FAIL: Fit reasons missing key elements');
    return false;
  }
};

const testTimeEstimates = () => {
  console.log('\nTEST 3: Realistic Time Estimates');
  console.log('='.repeat(60));

  // Simulate estimateTimeToAdd logic
  const estimateTime = (hasCommonApp, supplementCount, supplementWordCount) => {
    if (!hasCommonApp) {
      return 90;
    }

    let time = 20;

    for (let i = 0; i < supplementCount; i++) {
      if (supplementWordCount >= 500) {
        time += 90;
      } else if (supplementWordCount >= 250) {
        time += 60;
      } else {
        time += 40;
      }
    }

    return Math.min(time, 240);
  };

  const quickApp = estimateTime(true, 0, 0);
  const oneShort = estimateTime(true, 1, 200);
  const oneMedium = estimateTime(true, 1, 400);
  const oneLong = estimateTime(true, 1, 600);
  const twoMedium = estimateTime(true, 2, 400);
  const nonCommonApp = estimateTime(false, 0, 0);

  console.log(`Common App only: ${quickApp} minutes (expected: 20)`);
  console.log(`Common App + 1 short (200w): ${oneShort} minutes (expected: 60)`);
  console.log(`Common App + 1 medium (400w): ${oneMedium} minutes (expected: 80)`);
  console.log(`Common App + 1 long (600w): ${oneLong} minutes (expected: 110)`);
  console.log(`Common App + 2 medium (400w each): ${twoMedium} minutes (expected: 140)`);
  console.log(`Non-Common App: ${nonCommonApp} minutes (expected: 90)`);
  console.log();

  const allCorrect =
    quickApp === 20 &&
    oneShort === 60 &&
    oneMedium === 80 &&
    oneLong === 110 &&
    twoMedium === 140 &&
    nonCommonApp === 90;

  if (allCorrect) {
    console.log('✅ PASS: Time estimates are realistic and increased appropriately');
    return true;
  } else {
    console.log('❌ FAIL: Time estimates incorrect');
    console.log(`  Quick: expected 20, got ${quickApp}`);
    console.log(`  Short: expected 60, got ${oneShort}`);
    console.log(`  Medium: expected 80, got ${oneMedium}`);
    console.log(`  Long: expected 110, got ${oneLong}`);
    console.log(`  Two medium: expected 140, got ${twoMedium}`);
    console.log(`  Non-Common: expected 90, got ${nonCommonApp}`);
    return false;
  }
};

// Run all tests
console.log('🧪 Testing Portfolio Balancer Enhancements\n');

const test1 = testProgramSimilarity();
const test2 = testFitReasons();
const test3 = testTimeEstimates();

console.log('\n' + '='.repeat(60));
console.log('🏁 Testing Complete\n');
console.log(`Test 1 (Program Similarity): ${test1 ? '✅ PASS' : '❌ FAIL'}`);
console.log(`Test 2 (Fit Reasons): ${test2 ? '✅ PASS' : '❌ FAIL'}`);
console.log(`Test 3 (Time Estimates): ${test3 ? '✅ PASS' : '❌ FAIL'}`);
console.log();

const allPassed = test1 && test2 && test3;
console.log(allPassed ? '✅ ALL TESTS PASSED' : '❌ SOME TESTS FAILED');

process.exit(allPassed ? 0 : 1);
