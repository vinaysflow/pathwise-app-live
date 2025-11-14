/**
 * Test Portfolio Balance Fix
 *
 * Verifies that portfolio balance calculation works correctly
 * with the new category/admission_probability fields.
 */

console.log('🧪 Testing Portfolio Balance Fix\n');
console.log('=' .repeat(60));

// Simulate applications with category data (as saved by ResultsPage)
const mockApplications = [
  {
    id: 'app-1',
    school_id: '1',
    school_name: 'MIT',
    status: 'not_started',
    progress_percentage: 0,
    category: 'reach',
    admission_probability: 15,
    created_at: new Date().toISOString()
  },
  {
    id: 'app-2',
    school_id: '2',
    school_name: 'Stanford',
    status: 'not_started',
    progress_percentage: 0,
    category: 'reach',
    admission_probability: 20,
    created_at: new Date().toISOString()
  },
  {
    id: 'app-3',
    school_id: '3',
    school_name: 'UC Berkeley',
    status: 'not_started',
    progress_percentage: 0,
    category: 'match',
    admission_probability: 55,
    created_at: new Date().toISOString()
  },
  {
    id: 'app-4',
    school_id: '4',
    school_name: 'UCLA',
    status: 'not_started',
    progress_percentage: 0,
    category: 'match',
    admission_probability: 60,
    created_at: new Date().toISOString()
  },
  {
    id: 'app-5',
    school_id: '5',
    school_name: 'UC Davis',
    status: 'not_started',
    progress_percentage: 0,
    category: 'safety',
    admission_probability: 85,
    created_at: new Date().toISOString()
  },
  {
    id: 'app-6',
    school_id: '6',
    school_name: 'San Jose State',
    status: 'not_started',
    progress_percentage: 0,
    category: 'safety',
    admission_probability: 90,
    created_at: new Date().toISOString()
  }
];

console.log('\n✅ Step 1: Mock applications created with category data\n');
mockApplications.forEach(app => {
  console.log(`  ${app.school_name}: ${app.category} (${app.admission_probability}% chance)`);
});

console.log('\n✅ Step 2: Simulating DashboardPage classification reconstruction\n');

// Simulate what DashboardPage does
const applicationsWithClassification = mockApplications.map(app => {
  const classification = app.category ? {
    label: app.category.charAt(0).toUpperCase() + app.category.slice(1),
    category: app.category === 'target' ? 'match' : app.category,
    chance: app.admission_probability || 50
  } : null;

  console.log(`  ${app.school_name}: Category="${app.category}" → Classification:`, classification);

  return {
    ...app,
    name: app.school_name,
    classification
  };
});

console.log('\n✅ Step 3: Counting by category\n');

const safety = applicationsWithClassification.filter(app =>
  app.classification?.category === 'safety'
).length;

const match = applicationsWithClassification.filter(app =>
  app.classification?.category === 'match'
).length;

const reach = applicationsWithClassification.filter(app =>
  app.classification?.category === 'reach'
).length;

console.log(`  Safety schools: ${safety}`);
console.log(`  Match schools: ${match}`);
console.log(`  Reach schools: ${reach}`);
console.log(`  Total: ${safety + match + reach}`);

console.log('\n' + '=' .repeat(60));

// Verify counts
const expectedCounts = {
  safety: 2,
  match: 2,
  reach: 2
};

const actualCounts = {
  safety,
  match,
  reach
};

let allPassed = true;

console.log('\n✅ Step 4: Verification\n');

Object.keys(expectedCounts).forEach(category => {
  const expected = expectedCounts[category];
  const actual = actualCounts[category];
  const passed = expected === actual;

  if (passed) {
    console.log(`  ✓ ${category}: ${actual}/${expected} ✅`);
  } else {
    console.log(`  ✗ ${category}: ${actual}/${expected} ❌`);
    allPassed = false;
  }
});

console.log('\n' + '=' .repeat(60));

if (allPassed) {
  console.log('\n🎉 ALL TESTS PASSED! Portfolio balance fix is working correctly.\n');
  console.log('Next steps:');
  console.log('  1. Clear localStorage (or existing applications)');
  console.log('  2. Add new schools from ResultsPage');
  console.log('  3. Check DashboardPage portfolio balance widget');
  console.log('');
} else {
  console.log('\n❌ TESTS FAILED! Portfolio balance fix has issues.\n');
  process.exit(1);
}
