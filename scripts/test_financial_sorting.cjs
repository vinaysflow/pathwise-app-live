/**
 * Test Financial Fit Sorting in Recommendations
 *
 * Verifies that schools with similar admission chances are sorted by financial fit
 */

console.log('🧪 Testing Financial Fit Sorting in Recommendations\n');

// Simulate the sorting logic from generateCategoryRecommendations
const sortSchools = (schools) => {
  return schools.sort((a, b) => {
    const chanceA = a.classification.chance || 0;
    const chanceB = b.classification.chance || 0;

    // If chances are similar (within 10%), prioritize financial fit
    if (Math.abs(chanceA - chanceB) < 10) {
      const financialA = a.classification.financialFitScore || 0;
      const financialB = b.classification.financialFitScore || 0;

      if (financialA !== financialB) {
        return financialB - financialA; // Higher financial fit first
      }

      // Tie-breaker: Balance impact
      return b.balanceImpact - a.balanceImpact;
    }

    // Otherwise sort by admission chance
    return chanceB - chanceA;
  });
};

// Test Scenario: 3 safety schools with similar admission chances
const schools = [
  {
    name: 'School A - Expensive',
    classification: {
      category: 'safety',
      chance: 88,
      financialFitScore: 15 // Poor financial fit
    },
    balanceImpact: 10
  },
  {
    name: 'School B - Moderate',
    classification: {
      category: 'safety',
      chance: 85,
      financialFitScore: 25 // Good financial fit
    },
    balanceImpact: 10
  },
  {
    name: 'School C - Great Value',
    classification: {
      category: 'safety',
      chance: 87,
      financialFitScore: 32 // Excellent financial fit
    },
    balanceImpact: 10
  }
];

console.log('TEST: Financial Fit Prioritization');
console.log('='.repeat(60));
console.log('\nInput schools (unsorted):');
schools.forEach(s => {
  console.log(`  ${s.name}: ${s.classification.chance}% chance, ${s.classification.financialFitScore}/35 financial fit`);
});

const sorted = sortSchools([...schools]);

console.log('\nOutput schools (sorted):');
sorted.forEach((s, i) => {
  console.log(`  ${i + 1}. ${s.name}: ${s.classification.chance}% chance, ${s.classification.financialFitScore}/35 financial fit`);
});

console.log('\nExpected order:');
console.log('  1. School C (87% chance, 32 financial fit) - Best financial fit');
console.log('  2. School B (85% chance, 25 financial fit) - Second best financial fit');
console.log('  3. School A (88% chance, 15 financial fit) - Worst financial fit');
console.log('  Note: All chances within 10% (88-85=3%), so sorted by financial fit');

console.log('\nActual order:');
console.log(`  1. ${sorted[0].name}`);
console.log(`  2. ${sorted[1].name}`);
console.log(`  3. ${sorted[2].name}`);

// Verify correct sorting
const correctOrder =
  sorted[0].name === 'School C - Great Value' &&
  sorted[1].name === 'School B - Moderate' &&
  sorted[2].name === 'School A - Expensive';

console.log();
if (correctOrder) {
  console.log('✅ PASS: Financial fit correctly prioritizes within similar admission chances');
  console.log('   Schools with chances within 10% are sorted by financial fit');
} else {
  console.log('❌ FAIL: Financial fit sorting not working correctly');
}

// Test Scenario 2: Wide admission chance differences (should override financial fit)
console.log('\n\nTEST: Admission Chance Overrides Financial Fit (>10% difference)');
console.log('='.repeat(60));

const wideSpreadSchools = [
  {
    name: 'School X - Cheap but Low Chance',
    classification: {
      category: 'safety',
      chance: 70,
      financialFitScore: 35 // Perfect financial fit
    },
    balanceImpact: 10
  },
  {
    name: 'School Y - Expensive but High Chance',
    classification: {
      category: 'safety',
      chance: 95,
      financialFitScore: 10 // Poor financial fit
    },
    balanceImpact: 10
  }
];

console.log('\nInput schools:');
wideSpreadSchools.forEach(s => {
  console.log(`  ${s.name}: ${s.classification.chance}% chance, ${s.classification.financialFitScore}/35 financial fit`);
});

const sortedWide = sortSchools([...wideSpreadSchools]);

console.log('\nOutput schools (sorted):');
sortedWide.forEach((s, i) => {
  console.log(`  ${i + 1}. ${s.name}`);
});

console.log('\nExpected: School Y first (95% > 70%, difference >10%)');
console.log(`Actual: ${sortedWide[0].name} first`);

const admissionOverrides = sortedWide[0].name === 'School Y - Expensive but High Chance';

console.log();
if (admissionOverrides) {
  console.log('✅ PASS: Admission chance correctly overrides financial fit when difference >10%');
} else {
  console.log('❌ FAIL: Admission chance should override financial fit for large differences');
}

console.log('\n' + '='.repeat(60));
console.log('🏁 Testing Complete\n');
console.log(`Test 1 (Financial Fit Prioritization): ${correctOrder ? '✅ PASS' : '❌ FAIL'}`);
console.log(`Test 2 (Admission Chance Override): ${admissionOverrides ? '✅ PASS' : '❌ FAIL'}`);
console.log();

const allPassed = correctOrder && admissionOverrides;
console.log(allPassed ? '✅ ALL TESTS PASSED' : '❌ SOME TESTS FAILED');

process.exit(allPassed ? 0 : 1);
