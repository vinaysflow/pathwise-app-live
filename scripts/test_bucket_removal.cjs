/**
 * Test Bucket Removal Logic
 *
 * Verifies that when a school is added from a specific category,
 * it's removed from the correct bucket in the UI.
 */

console.log('🧪 Testing Bucket Removal Logic\n');
console.log('=' .repeat(60));

// Simulate matchedSchools state
let matchedSchools = {
  reach: [
    { id: 1, name: 'MIT', category: 'reach' },
    { id: 2, name: 'Stanford', category: 'reach' },
    { id: 3, name: 'Harvard', category: 'reach' }
  ],
  match: [
    { id: 4, name: 'UC Berkeley', category: 'match' },
    { id: 5, name: 'UCLA', category: 'match' },
    { id: 6, name: 'USC', category: 'match' }
  ],
  safety: [
    { id: 7, name: 'UC Davis', category: 'safety' },
    { id: 8, name: 'SJSU', category: 'safety' }
  ]
};

console.log('Initial state:');
console.log(`  Reach: ${matchedSchools.reach.length} schools`);
console.log(`  Match: ${matchedSchools.match.length} schools`);
console.log(`  Safety: ${matchedSchools.safety.length} schools`);
console.log('');

// Helper function to simulate removal (mimics ResultsPage logic)
function removeSchool(schoolToRemove) {
  console.log(`\n🗑️  Removing: ${schoolToRemove.name} (ID: ${schoolToRemove.id}, Category: ${schoolToRemove.category})`);

  const normalizedSchoolId = schoolToRemove.id;

  const reachBefore = matchedSchools.reach.length;
  const matchBefore = matchedSchools.match.length;
  const safetyBefore = matchedSchools.safety.length;

  // This mimics the setMatchedSchools logic in ResultsPage
  matchedSchools = {
    reach: matchedSchools.reach.filter(s => s.id !== normalizedSchoolId),
    match: matchedSchools.match.filter(s => s.id !== normalizedSchoolId),
    safety: matchedSchools.safety.filter(s => s.id !== normalizedSchoolId)
  };

  const reachAfter = matchedSchools.reach.length;
  const matchAfter = matchedSchools.match.length;
  const safetyAfter = matchedSchools.safety.length;

  console.log(`  Reach: ${reachBefore} → ${reachAfter} (${reachBefore - reachAfter === 0 ? '✓ unchanged' : '⚠️ changed by ' + (reachBefore - reachAfter)})`);
  console.log(`  Match: ${matchBefore} → ${matchAfter} (${matchBefore - matchAfter === 0 ? '✓ unchanged' : '⚠️ changed by ' + (matchBefore - matchAfter)})`);
  console.log(`  Safety: ${safetyBefore} → ${safetyAfter} (${safetyBefore - safetyAfter === 0 ? '✓ unchanged' : '⚠️ changed by ' + (safetyBefore - safetyAfter)})`);

  // Verify correct bucket was updated
  const expectedChanges = {
    reach: schoolToRemove.category === 'reach' ? 1 : 0,
    match: schoolToRemove.category === 'match' ? 1 : 0,
    safety: schoolToRemove.category === 'safety' ? 1 : 0
  };

  const actualChanges = {
    reach: reachBefore - reachAfter,
    match: matchBefore - matchAfter,
    safety: safetyBefore - safetyAfter
  };

  let correct = true;
  if (actualChanges.reach !== expectedChanges.reach) {
    console.log(`  ❌ ERROR: Reach bucket changed by ${actualChanges.reach}, expected ${expectedChanges.reach}`);
    correct = false;
  }
  if (actualChanges.match !== expectedChanges.match) {
    console.log(`  ❌ ERROR: Match bucket changed by ${actualChanges.match}, expected ${expectedChanges.match}`);
    correct = false;
  }
  if (actualChanges.safety !== expectedChanges.safety) {
    console.log(`  ❌ ERROR: Safety bucket changed by ${actualChanges.safety}, expected ${expectedChanges.safety}`);
    correct = false;
  }

  if (correct) {
    console.log(`  ✅ CORRECT: Only ${schoolToRemove.category} bucket updated`);
  }

  return correct;
}

console.log('\n' + '=' .repeat(60));
console.log('TEST SCENARIOS:');
console.log('=' .repeat(60));

let allPassed = true;

// Test 1: Remove a match school
allPassed = removeSchool({ id: 4, name: 'UC Berkeley', category: 'match' }) && allPassed;

// Test 2: Remove a reach school
allPassed = removeSchool({ id: 1, name: 'MIT', category: 'reach' }) && allPassed;

// Test 3: Remove a safety school
allPassed = removeSchool({ id: 7, name: 'UC Davis', category: 'safety' }) && allPassed;

// Test 4: Remove another match school to verify match bucket continues to work
allPassed = removeSchool({ id: 5, name: 'UCLA', category: 'match' }) && allPassed;

console.log('\n' + '=' .repeat(60));
console.log('FINAL STATE:');
console.log('=' .repeat(60));
console.log(`  Reach: ${matchedSchools.reach.length} schools`);
console.log(`  Match: ${matchedSchools.match.length} schools`);
console.log(`  Safety: ${matchedSchools.safety.length} schools`);

console.log('\n' + '=' .repeat(60));

if (allPassed) {
  console.log('\n✅ ALL TESTS PASSED! Bucket removal logic is working correctly.\n');
  console.log('Each school is removed from its correct category bucket.');
  console.log('');
} else {
  console.log('\n❌ TESTS FAILED! Bucket removal has issues.\n');
  process.exit(1);
}
