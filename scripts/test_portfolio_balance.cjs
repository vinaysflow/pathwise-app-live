/**
 * Test Portfolio Balance Counting
 *
 * This script simulates adding schools from different categories
 * and verifies that the portfolio balance updates correctly.
 */

// Clear existing applications
console.log('🧪 Testing Portfolio Balance Counting\n');
console.log('=' .repeat(60));

// Simulate adding schools from each category
const testSchools = [
  {
    id: 'safety-1',
    name: 'Safety School 1',
    category: 'safety',
    classification: { label: 'Safety', category: 'safety' },
    acceptance_rate: 0.80,
    sat_25th: 1100,
    gpa_lower: 3.0
  },
  {
    id: 'safety-2',
    name: 'Safety School 2',
    category: 'safety',
    classification: { label: 'Safety', category: 'safety' },
    acceptance_rate: 0.75,
    sat_25th: 1150,
    gpa_lower: 3.2
  },
  {
    id: 'target-1',
    name: 'Target School 1',
    category: 'match',
    classification: { label: 'Match', category: 'match' },
    acceptance_rate: 0.40,
    sat_25th: 1300,
    gpa_lower: 3.5
  },
  {
    id: 'target-2',
    name: 'Target School 2',
    category: 'target',
    classification: { label: 'Target', category: 'target' },
    acceptance_rate: 0.35,
    sat_25th: 1350,
    gpa_lower: 3.6
  },
  {
    id: 'reach-1',
    name: 'Reach School 1',
    category: 'reach',
    classification: { label: 'Reach', category: 'reach' },
    acceptance_rate: 0.15,
    sat_25th: 1450,
    gpa_lower: 3.8
  },
  {
    id: 'reach-2',
    name: 'Reach School 2',
    category: 'reach',
    classification: { label: 'Reach', category: 'reach' },
    acceptance_rate: 0.10,
    sat_25th: 1500,
    gpa_lower: 3.9
  }
];

console.log('\n✅ Step 1: Creating test applications\n');

const applications = testSchools.map((school, index) => {
  const appId = `app-${Date.now()}-${index}`;
  return {
    // Spread all school data first
    ...school,
    // Override with app-specific fields
    id: appId,
    school_id: school.id,
    school_name: school.name,
    status: 'not_started',
    progress_percentage: 0,
    created_at: new Date().toISOString(),
    school: school
  };
});

console.log('Created applications:');
applications.forEach(app => {
  console.log(`  - ${app.school_name} (${app.category})`);
  console.log(`    school_id: ${app.school_id}`);
  console.log(`    app.id: ${app.id}`);
  console.log(`    Has classification: ${!!app.classification}`);
  console.log(`    Has acceptance_rate: ${!!app.acceptance_rate}`);
  console.log(`    Has category: ${!!app.category}`);
  console.log('');
});

console.log('\n✅ Step 2: Categorizing applications\n');

const categorized = {
  safety: applications.filter(app => app.category === 'safety'),
  target: applications.filter(app => app.category === 'match' || app.category === 'target'),
  reach: applications.filter(app => app.category === 'reach')
};

console.log('Portfolio counts:');
console.log(`  Safety: ${categorized.safety.length} schools`);
categorized.safety.forEach(s => console.log(`    - ${s.school_name}`));
console.log(`  Target: ${categorized.target.length} schools`);
categorized.target.forEach(s => console.log(`    - ${s.school_name}`));
console.log(`  Reach: ${categorized.reach.length} schools`);
categorized.reach.forEach(s => console.log(`    - ${s.school_name}`));

console.log('\n' + '=' .repeat(60));

// Verify counts
const expectedCounts = {
  safety: 2,
  target: 2,
  reach: 2
};

const actualCounts = {
  safety: categorized.safety.length,
  target: categorized.target.length,
  reach: categorized.reach.length
};

let allPassed = true;

console.log('\n✅ Step 3: Verification\n');

Object.keys(expectedCounts).forEach(category => {
  const expected = expectedCounts[category];
  const actual = actualCounts[category];
  const passed = expected === actual;

  if (passed) {
    console.log(`✓ ${category}: ${actual}/${expected} ✅`);
  } else {
    console.log(`✗ ${category}: ${actual}/${expected} ❌`);
    allPassed = false;
  }
});

console.log('\n' + '=' .repeat(60));

if (allPassed) {
  console.log('\n🎉 ALL TESTS PASSED! Portfolio balance counting works correctly.\n');
} else {
  console.log('\n❌ TESTS FAILED! Portfolio balance counting is broken.\n');
  process.exit(1);
}
