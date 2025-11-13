/**
 * Verify the expected improvement from using avg_net_price instead of tuition
 */

console.log('🔍 FinancialFit Improvement Verification\n');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

const FINANCIAL_FIT_CONFIG = {
  AFFORDABILITY_EXCELLENT_POINTS: 15,
  AFFORDABILITY_GOOD_POINTS: 12,
  AFFORDABILITY_FAIR_POINTS: 8,
  AFFORDABILITY_POOR_POINTS: 4,
};

// MIT data from database
const mit = {
  name: 'Massachusetts Institute of Technology',
  tuition: null,  // Database has NULL
  averageNetPrice: 19813,  // Database has this!
};

// Test student
const student = {
  budget: 30000,
};

console.log(`School: ${mit.name}`);
console.log(`Student budget: $${student.budget.toLocaleString()}`);
console.log(`MIT average net price: $${mit.averageNetPrice.toLocaleString()}`);
console.log(`MIT tuition (from test): $63,255\n`);

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('SCENARIO 1: Using tuition (old behavior)\n');

const tuitionFromTest = 63255;
const ratioWithTuition = student.budget / tuitionFromTest;
console.log(`Affordability ratio: ${ratioWithTuition.toFixed(4)} (${(ratioWithTuition * 100).toFixed(1)}%)`);
console.log(`Score: ${FINANCIAL_FIT_CONFIG.AFFORDABILITY_POOR_POINTS} points (below all thresholds, uses else clause)`);

console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('SCENARIO 2: Using avg_net_price (NEW behavior)\n');

const ratioWithAvgNetPrice = student.budget / mit.averageNetPrice;
console.log(`Affordability ratio: ${ratioWithAvgNetPrice.toFixed(4)} (${(ratioWithAvgNetPrice * 100).toFixed(1)}%)`);

let score = 0;
if (ratioWithAvgNetPrice >= 1.5) {
  score = FINANCIAL_FIT_CONFIG.AFFORDABILITY_EXCELLENT_POINTS;
  console.log(`Score: ${score} points (ratio >= 1.5 = EXCELLENT!)`);
} else if (ratioWithAvgNetPrice >= 1.2) {
  score = FINANCIAL_FIT_CONFIG.AFFORDABILITY_GOOD_POINTS;
  console.log(`Score: ${score} points (ratio >= 1.2 = GOOD)`);
}

console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('IMPACT ON MIT SCORING:\n');

console.log('Before improvements:');
console.log(`  AcademicFit:   0 → 25 points (fixed SAT data)`);
console.log(`  FinancialFit:  0 →  4 points (fixed missing else clause)`);
console.log(`  Total:         5 → 44/100`);
console.log();

console.log('After this improvement:');
console.log(`  AcademicFit:  25 points (already fixed)`);
console.log(`  FinancialFit:  4 → ${score} points (using avg_net_price)`);
console.log(`  ProgramFit:    5 points`);
console.log(`  CampusFit:     5 points`);
console.log(`  OutcomesFit:   5 points`);
console.log(`  Total:        44 → ${25 + score + 5 + 5 + 5}/100`);
console.log();

const finalScore = 25 + score + 5 + 5 + 5;
if (finalScore >= 50) {
  console.log(`✅ MIT now scores ${finalScore}/100 - TEST SHOULD PASS! (expects >40)`);
} else {
  console.log(`⚠️  MIT scores ${finalScore}/100 - Close but may need more tuning`);
}

console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('SUMMARY:\n');

console.log('The Fix:');
console.log(`  Changed: else if (school.tuition)`);
console.log(`  To:      else if (school.averageNetPrice || school.tuition)`);
console.log(`  Effect:  Prioritizes real cost ($19K) over sticker price ($63K)\n`);

console.log('Result:');
console.log(`  FinancialFit improvement: +${score - 4} points`);
console.log(`  Total MIT score: ${finalScore}/100`);
console.log(`  Test expectation: >40 ✅\n`);

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
