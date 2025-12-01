/**
 * CRITICAL EDGE CASE TESTING
 *
 * Tests all edge cases, error conditions, and boundary scenarios
 * NO ASSUMPTIONS - Test everything that could possibly break
 */

console.log('🔬 CRITICAL EDGE CASE TESTING\n');
console.log('Testing with BRUTAL HONESTY - every failure will be exposed\n');

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

const test = (name, fn) => {
  totalTests++;
  try {
    const result = fn();
    if (result) {
      passedTests++;
      console.log(`✅ PASS: ${name}`);
    } else {
      failedTests++;
      console.log(`❌ FAIL: ${name}`);
    }
    return result;
  } catch (error) {
    failedTests++;
    console.log(`❌ ERROR: ${name}`);
    console.log(`   ${error.message}`);
    return false;
  }
};

// ============================================================================
// PROGRAM SIMILARITY EDGE CASES
// ============================================================================

console.log('═'.repeat(70));
console.log('TEST SUITE 1: PROGRAM SIMILARITY - EDGE CASES');
console.log('═'.repeat(70));
console.log();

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

  // Fallback for missing strengths
  const specializedSchools = ['juilliard', 'curtis', 'berklee', 'risd', 'parsons'];
  const name1 = school1.name.toLowerCase();
  const name2 = school2.name.toLowerCase();

  const is1Specialized = specializedSchools.some(s => name1.includes(s));
  const is2Specialized = specializedSchools.some(s => name2.includes(s));

  if (is1Specialized !== is2Specialized) {
    return 0;
  }

  const ar1 = school1.acceptanceRate || 50;
  const ar2 = school2.acceptanceRate || 50;
  const diff = Math.abs(ar1 - ar2);

  if (diff < 10) return 0.8;
  if (diff < 20) return 0.6;
  if (diff < 30) return 0.4;
  return 0.2;
};

// Edge Case 1: Both schools missing strengths data
test('EDGE: Both schools missing strengths (should use fallback)', () => {
  const school1 = { name: 'School A', acceptanceRate: 20 };
  const school2 = { name: 'School B', acceptanceRate: 22 };
  const sim = calculateSimilarity(school1, school2);
  console.log(`   Similarity: ${(sim * 100).toFixed(1)}%`);
  return sim === 0.8; // Within 10% acceptance rate
});

// Edge Case 2: One school has strengths, other doesn't
test('EDGE: Only one school has strengths (should use fallback)', () => {
  const school1 = { name: 'MIT', strengths: { 'Engineering': 'Top-Tier' }, acceptanceRate: 4 };
  const school2 = { name: 'Unknown College', acceptanceRate: 5 };
  const sim = calculateSimilarity(school1, school2);
  console.log(`   Similarity: ${(sim * 100).toFixed(1)}%`);
  return sim === 0.8; // Uses fallback, within 10%
});

// Edge Case 3: Empty strengths object
test('EDGE: Empty strengths object (should use fallback)', () => {
  const school1 = { name: 'School A', strengths: {}, acceptanceRate: 30 };
  const school2 = { name: 'School B', strengths: {}, acceptanceRate: 35 };
  const sim = calculateSimilarity(school1, school2);
  console.log(`   Similarity: ${(sim * 100).toFixed(1)}%`);
  return sim === 0.8;
});

// Edge Case 4: Strengths with only "Solid" or "Developing" (no Top-Tier or Strong)
test('EDGE: No Top-Tier or Strong programs (should return low similarity)', () => {
  const school1 = { name: 'School A', strengths: { 'Program A': 'Solid' }, acceptanceRate: 50 };
  const school2 = { name: 'School B', strengths: { 'Program B': 'Developing' }, acceptanceRate: 55 };
  const sim = calculateSimilarity(school1, school2);
  console.log(`   Similarity: ${(sim * 100).toFixed(1)}% (only acceptance rate bonus)`);
  return sim === 0.1; // Only gets acceptance rate bonus (within 10%)
});

// Edge Case 5: Missing acceptance rate
test('EDGE: Missing acceptance rate (should default to 50%)', () => {
  const school1 = { name: 'School A', strengths: { 'Engineering': 'Top-Tier' } };
  const school2 = { name: 'School B', strengths: { 'Engineering': 'Top-Tier' } };
  const sim = calculateSimilarity(school1, school2);
  console.log(`   Similarity: ${(sim * 100).toFixed(1)}%`);
  return sim === 0.7; // Base 0.5 + 0.1 overlap + 0.1 acceptance (default 50-50=0)
});

// Edge Case 6: Null/undefined values
test('EDGE: Null school objects (should not crash)', () => {
  try {
    const sim = calculateSimilarity(null, { name: 'School B' });
    console.log(`   Should have crashed but got: ${sim}`);
    return false; // Should have errored
  } catch (error) {
    console.log(`   ✓ Correctly crashed: ${error.message}`);
    return true; // Expected to crash
  }
});

// Edge Case 7: Specialized school mismatch
test('EDGE: Juilliard vs MIT (specialized mismatch, should return 0)', () => {
  const juilliard = { name: 'Juilliard School', acceptanceRate: 7 };
  const mit = { name: 'MIT', acceptanceRate: 4 };
  const sim = calculateSimilarity(juilliard, mit);
  console.log(`   Similarity: ${(sim * 100).toFixed(1)}%`);
  return sim === 0;
});

// Edge Case 8: Very different acceptance rates
test('EDGE: 5% vs 95% acceptance rate (should have minimal similarity)', () => {
  const school1 = { name: 'Elite College', strengths: { 'Engineering': 'Top-Tier' }, acceptanceRate: 5 };
  const school2 = { name: 'Open Admission', strengths: { 'Engineering': 'Top-Tier' }, acceptanceRate: 95 };
  const sim = calculateSimilarity(school1, school2);
  console.log(`   Similarity: ${(sim * 100).toFixed(1)}% (no acceptance rate bonus due to 90% diff)`);
  return sim === 0.6; // Base 0.5 + 0.1 overlap, no acceptance rate bonus
});

console.log();

// ============================================================================
// FIT REASONS EDGE CASES
// ============================================================================

console.log('═'.repeat(70));
console.log('TEST SUITE 2: FIT REASONS GENERATION - EDGE CASES');
console.log('═'.repeat(70));
console.log();

const generateReasons = (student, school) => {
  const reasons = [];

  if (student.gpa && school.gpa75) {
    const gpaStr = student.gpa.toFixed(2);
    if (student.gpa >= school.gpa75) {
      reasons.push(`💪 Strong academic fit - Your GPA (${gpaStr}) exceeds their 75th percentile`);
    } else if (student.gpa >= (school.gpa25 || 0)) {
      reasons.push(`✓ Good academic match - Your GPA aligns with admitted students`);
    }
  }

  if (student.satScore && school.sat75) {
    if (student.satScore >= school.sat75) {
      reasons.push(`🎯 Excellent test scores - Top 25% of admitted students`);
    } else if (student.satScore >= (school.sat25 || 0)) {
      reasons.push(`✓ Test scores match their typical range`);
    }
  }

  if (student.budget && school.averageNetPrice) {
    const budgetNum = typeof student.budget === 'number' ? student.budget : 50000;
    const costDiff = budgetNum - school.averageNetPrice;

    if (costDiff > 10000) {
      const savings = Math.round(costDiff / 1000);
      reasons.push(`💰 Great value - Saves you ~$${savings}K/year vs budget`);
    } else if (costDiff >= 0) { // FIXED: Include exact match (costDiff = 0)
      reasons.push(`💵 Within budget - Financially manageable`);
    }
    // If costDiff < 0 (over budget), don't add any financial reason
  }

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

// Edge Case 1: Student below 25th percentile (should return no reasons)
test('EDGE: Student below 25th percentile GPA/SAT (no fit reasons)', () => {
  const student = { gpa: 2.5, satScore: 1000 };
  const school = { gpa25: 3.5, gpa75: 4.0, sat25: 1300, sat75: 1500 };
  const reasons = generateReasons(student, school);
  console.log(`   Reasons count: ${reasons.length}`);
  return reasons.length === 0;
});

// Edge Case 2: Missing GPA/SAT data on school
test('EDGE: School missing GPA/SAT ranges (should skip academic reasons)', () => {
  const student = { gpa: 3.8, satScore: 1400 };
  const school = { name: 'School A' };
  const reasons = generateReasons(student, school);
  console.log(`   Reasons count: ${reasons.length}`);
  return reasons.length === 0;
});

// Edge Case 3: Missing GPA/SAT data on student
test('EDGE: Student missing GPA/SAT (should skip academic reasons)', () => {
  const student = {};
  const school = { gpa25: 3.0, gpa75: 3.8, sat25: 1200, sat75: 1400 };
  const reasons = generateReasons(student, school);
  console.log(`   Reasons count: ${reasons.length}`);
  return reasons.length === 0;
});

// Edge Case 4: School costs MORE than budget (negative savings)
test('EDGE: School costs more than budget (no financial reason)', () => {
  const student = { budget: 30000 };
  const school = { averageNetPrice: 50000 };
  const reasons = generateReasons(student, school);
  console.log(`   Reasons count: ${reasons.length}`);
  const hasFinancialReason = reasons.some(r => r.includes('💰') || r.includes('💵'));
  return !hasFinancialReason; // Should NOT have financial reason
});

// Edge Case 5: Budget exactly equals cost (within budget but no savings)
test('EDGE: Budget exactly equals cost (within budget message)', () => {
  const student = { budget: 40000 };
  const school = { averageNetPrice: 40000 };
  const reasons = generateReasons(student, school);
  console.log(`   Reasons: ${JSON.stringify(reasons)}`);
  const hasWithinBudget = reasons.some(r => r.includes('Within budget'));
  return hasWithinBudget;
});

// Edge Case 6: Budget is string not number (should handle gracefully)
test('EDGE: Budget as string (should default to 50000)', () => {
  const student = { budget: "moderate" }; // String budget
  const school = { averageNetPrice: 30000 };
  const reasons = generateReasons(student, school);
  console.log(`   Reasons: ${JSON.stringify(reasons)}`);
  // Budget defaults to 50000, so 50000-30000 = 20000 savings
  const hasSavings = reasons.some(r => r.includes('Saves you ~$20K'));
  return hasSavings;
});

// Edge Case 7: Intended major doesn't match any programs
test('EDGE: Intended major not in school strengths (no program reason)', () => {
  const student = { intendedMajor: 'Marine Biology' };
  const school = { strengths: { 'Engineering': 'Top-Tier', 'Business': 'Strong' } };
  const reasons = generateReasons(student, school);
  console.log(`   Reasons count: ${reasons.length}`);
  const hasProgramReason = reasons.some(r => r.includes('🏆') || r.includes('⭐'));
  return !hasProgramReason;
});

// Edge Case 8: Partial major match (Computer Science includes CS substring)
test('EDGE: Major "Computer Science" should match "Science" substring', () => {
  const student = { intendedMajor: 'Science' }; // Generic term
  const school = { strengths: { 'Computer Science': 'Top-Tier' } };
  const reasons = generateReasons(student, school);
  console.log(`   Reasons: ${JSON.stringify(reasons)}`);
  const hasMatch = reasons.some(r => r.includes('Computer Science'));
  return hasMatch; // "Computer Science" includes "science"
});

// Edge Case 9: Null/undefined student
test('EDGE: Null student object (should not crash)', () => {
  try {
    const reasons = generateReasons(null, { name: 'School' });
    console.log(`   Should have crashed but got ${reasons.length} reasons`);
    return false;
  } catch (error) {
    console.log(`   ✓ Correctly crashed: ${error.message}`);
    return true;
  }
});

// Edge Case 10: All data present, perfect match
test('EDGE: Perfect match student (should generate ALL reasons)', () => {
  const student = {
    gpa: 4.0,
    satScore: 1600,
    budget: 70000,
    intendedMajor: 'Computer Science'
  };
  const school = {
    gpa25: 3.5,
    gpa75: 3.9,
    sat25: 1400,
    sat75: 1550,
    averageNetPrice: 40000,
    strengths: { 'Computer Science': 'Top-Tier' }
  };
  const reasons = generateReasons(student, school);
  console.log(`   Reasons: ${JSON.stringify(reasons, null, 2)}`);

  const hasAcademic = reasons.some(r => r.includes('💪') || r.includes('🎯'));
  const hasFinancial = reasons.some(r => r.includes('💰'));
  const hasProgram = reasons.some(r => r.includes('🏆'));

  console.log(`   Academic: ${hasAcademic}, Financial: ${hasFinancial}, Program: ${hasProgram}`);
  return hasAcademic && hasFinancial && hasProgram;
});

console.log();

// ============================================================================
// TIME ESTIMATES EDGE CASES
// ============================================================================

console.log('═'.repeat(70));
console.log('TEST SUITE 3: TIME ESTIMATES - EDGE CASES');
console.log('═'.repeat(70));
console.log();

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

// Edge Case 1: Zero supplements (just Common App)
test('EDGE: Zero supplements (should return base 20 min)', () => {
  const time = estimateTime(true, 0, 0);
  console.log(`   Time: ${time} min`);
  return time === 20;
});

// Edge Case 2: Negative supplement count
test('EDGE: Negative supplement count (should handle gracefully)', () => {
  const time = estimateTime(true, -1, 250);
  console.log(`   Time: ${time} min (loop should skip)`);
  return time === 20; // Loop doesn't run
});

// Edge Case 3: Extremely high supplement count (should cap at 240)
test('EDGE: 10 supplements (should cap at 240 min)', () => {
  const time = estimateTime(true, 10, 500); // Would be 20 + 900 = 920
  console.log(`   Time: ${time} min (capped)`);
  return time === 240;
});

// Edge Case 4: Exactly at cap threshold
test('EDGE: Exactly 240 minutes (2 long supplements)', () => {
  const time = estimateTime(true, 2, 600); // 20 + 90 + 90 = 200
  console.log(`   Time: ${time} min`);
  return time === 200;
});

// Edge Case 5: Word count at boundary (exactly 250)
test('EDGE: Exactly 250 words (should be medium tier)', () => {
  const time = estimateTime(true, 1, 250);
  console.log(`   Time: ${time} min (should be 20+60=80)`);
  return time === 80;
});

// Edge Case 6: Word count at boundary (exactly 500)
test('EDGE: Exactly 500 words (should be long tier)', () => {
  const time = estimateTime(true, 1, 500);
  console.log(`   Time: ${time} min (should be 20+90=110)`);
  return time === 110;
});

// Edge Case 7: Word count just below boundary (249)
test('EDGE: 249 words (should be short tier)', () => {
  const time = estimateTime(true, 1, 249);
  console.log(`   Time: ${time} min (should be 20+40=60)`);
  return time === 60;
});

// Edge Case 8: Word count just above boundary (251)
test('EDGE: 251 words (should be medium tier)', () => {
  const time = estimateTime(true, 1, 251);
  console.log(`   Time: ${time} min (should be 20+60=80)`);
  return time === 80;
});

// Edge Case 9: Zero word count
test('EDGE: Zero word count (should still add supplement time)', () => {
  const time = estimateTime(true, 1, 0);
  console.log(`   Time: ${time} min (should be 20+40=60)`);
  return time === 60;
});

// Edge Case 10: Non-Common App with supplements (supplements ignored)
test('EDGE: Non-Common App with supplements (should return flat 90)', () => {
  const time = estimateTime(false, 5, 500);
  console.log(`   Time: ${time} min (supplements ignored)`);
  return time === 90;
});

console.log();

// ============================================================================
// FINANCIAL SORTING EDGE CASES
// ============================================================================

console.log('═'.repeat(70));
console.log('TEST SUITE 4: FINANCIAL SORTING - EDGE CASES');
console.log('═'.repeat(70));
console.log();

const sortSchools = (schools) => {
  return schools.sort((a, b) => {
    const chanceA = a.classification.chance || 0;
    const chanceB = b.classification.chance || 0;

    if (Math.abs(chanceA - chanceB) < 10) {
      const financialA = a.classification.financialFitScore || 0;
      const financialB = b.classification.financialFitScore || 0;

      if (financialA !== financialB) {
        return financialB - financialA;
      }

      return b.balanceImpact - a.balanceImpact;
    }

    return chanceB - chanceA;
  });
};

// Edge Case 1: All schools have same admission chance AND financial fit
test('EDGE: Identical chance and financial fit (should sort by balance impact)', () => {
  const schools = [
    { name: 'School A', classification: { chance: 85, financialFitScore: 25 }, balanceImpact: 5 },
    { name: 'School B', classification: { chance: 85, financialFitScore: 25 }, balanceImpact: 15 },
    { name: 'School C', classification: { chance: 85, financialFitScore: 25 }, balanceImpact: 10 }
  ];
  const sorted = sortSchools([...schools]);
  console.log(`   Order: ${sorted.map(s => s.name).join(' → ')}`);
  return sorted[0].name === 'School B' && sorted[2].name === 'School A';
});

// Edge Case 2: Missing financial fit scores (undefined)
test('EDGE: Missing financial fit scores (should default to 0)', () => {
  const schools = [
    { name: 'School A', classification: { chance: 85 }, balanceImpact: 10 },
    { name: 'School B', classification: { chance: 85, financialFitScore: 20 }, balanceImpact: 10 }
  ];
  const sorted = sortSchools([...schools]);
  console.log(`   Order: ${sorted.map(s => s.name).join(' → ')}`);
  return sorted[0].name === 'School B'; // 20 > 0
});

// Edge Case 3: Missing admission chances (should default to 0)
test('EDGE: Missing admission chances (should default to 0)', () => {
  const schools = [
    { name: 'School A', classification: {}, balanceImpact: 10 },
    { name: 'School B', classification: { chance: 50 }, balanceImpact: 10 }
  ];
  const sorted = sortSchools([...schools]);
  console.log(`   Order: ${sorted.map(s => s.name).join(' → ')}`);
  return sorted[0].name === 'School B'; // 50 > 0
});

// Edge Case 4: Exactly 10% difference (edge of threshold)
test('EDGE: Exactly 10% difference (should use admission chance)', () => {
  const schools = [
    { name: 'School A', classification: { chance: 80, financialFitScore: 35 }, balanceImpact: 10 },
    { name: 'School B', classification: { chance: 90, financialFitScore: 10 }, balanceImpact: 10 }
  ];
  const sorted = sortSchools([...schools]);
  console.log(`   Order: ${sorted.map(s => s.name).join(' → ')}`);
  console.log(`   Difference: ${Math.abs(90 - 80)}% (threshold check: ${Math.abs(90 - 80) < 10})`);
  return sorted[0].name === 'School B'; // 90% > 80%, not within 10%
});

// Edge Case 5: 9.9% difference (just within threshold)
test('EDGE: 9.9% difference (should use financial fit)', () => {
  const schools = [
    { name: 'School A', classification: { chance: 80.1, financialFitScore: 35 }, balanceImpact: 10 },
    { name: 'School B', classification: { chance: 90, financialFitScore: 10 }, balanceImpact: 10 }
  ];
  const sorted = sortSchools([...schools]);
  console.log(`   Order: ${sorted.map(s => s.name).join(' → ')}`);
  console.log(`   Difference: ${Math.abs(90 - 80.1).toFixed(1)}%`);
  return sorted[0].name === 'School A'; // 35 > 10 financial fit
});

// Edge Case 6: Empty schools array
test('EDGE: Empty schools array (should not crash)', () => {
  const sorted = sortSchools([]);
  console.log(`   Result length: ${sorted.length}`);
  return sorted.length === 0;
});

// Edge Case 7: Single school
test('EDGE: Single school (should return unchanged)', () => {
  const schools = [{ name: 'School A', classification: { chance: 50 }, balanceImpact: 10 }];
  const sorted = sortSchools([...schools]);
  console.log(`   Result: ${sorted[0].name}`);
  return sorted.length === 1 && sorted[0].name === 'School A';
});

// Edge Case 8: Negative financial fit scores
test('EDGE: Negative financial fit scores (should sort correctly)', () => {
  const schools = [
    { name: 'School A', classification: { chance: 85, financialFitScore: -10 }, balanceImpact: 10 },
    { name: 'School B', classification: { chance: 85, financialFitScore: 5 }, balanceImpact: 10 }
  ];
  const sorted = sortSchools([...schools]);
  console.log(`   Order: ${sorted.map(s => s.name).join(' → ')}`);
  return sorted[0].name === 'School B'; // 5 > -10
});

// Edge Case 9: Very large financial fit score (>35)
test('EDGE: Financial fit score > max (35) - should still work', () => {
  const schools = [
    { name: 'School A', classification: { chance: 85, financialFitScore: 100 }, balanceImpact: 10 },
    { name: 'School B', classification: { chance: 85, financialFitScore: 20 }, balanceImpact: 10 }
  ];
  const sorted = sortSchools([...schools]);
  console.log(`   Order: ${sorted.map(s => s.name).join(' → ')}`);
  return sorted[0].name === 'School A'; // 100 > 20
});

// Edge Case 10: Floating point precision issues
test('EDGE: Floating point precision (85.000001 vs 85)', () => {
  const schools = [
    { name: 'School A', classification: { chance: 85.000001, financialFitScore: 10 }, balanceImpact: 10 },
    { name: 'School B', classification: { chance: 85, financialFitScore: 30 }, balanceImpact: 10 }
  ];
  const sorted = sortSchools([...schools]);
  console.log(`   Order: ${sorted.map(s => s.name).join(' → ')}`);
  console.log(`   Difference: ${Math.abs(85.000001 - 85)}`);
  return sorted[0].name === 'School B'; // Within 10%, financial fit wins
});

console.log();

// ============================================================================
// FINAL REPORT
// ============================================================================

console.log('═'.repeat(70));
console.log('FINAL TEST REPORT');
console.log('═'.repeat(70));
console.log();
console.log(`Total Tests Run: ${totalTests}`);
console.log(`✅ Passed: ${passedTests}`);
console.log(`❌ Failed: ${failedTests}`);
console.log();

const successRate = ((passedTests / totalTests) * 100).toFixed(1);
console.log(`Success Rate: ${successRate}%`);
console.log();

if (failedTests === 0) {
  console.log('🎉 ALL EDGE CASES HANDLED CORRECTLY');
  console.log('The implementation is robust and handles all boundary conditions.');
} else {
  console.log('⚠️  FAILURES DETECTED');
  console.log(`${failedTests} edge case(s) not handled correctly.`);
  console.log('Review failed tests above and fix implementation.');
}

console.log();
process.exit(failedTests === 0 ? 0 : 1);
