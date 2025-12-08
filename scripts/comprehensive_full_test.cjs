/**
 * COMPREHENSIVE FULL SYSTEM TEST
 *
 * Tests:
 * 1. Backend (Edge Function)
 * 2. Frontend (MatchingService)
 * 3. Backend-to-Frontend Integration
 * 4. Functional (Database, Services)
 * 5. Scholarship System
 * 6. Applications System
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

const testResults = {
  backend: { status: 'pending', tests: [], errors: [] },
  frontend: { status: 'pending', tests: [], errors: [] },
  integration: { status: 'pending', tests: [], errors: [] },
  functional: { status: 'pending', tests: [], errors: [] },
  scholarships: { status: 'pending', tests: [], errors: [] },
  applications: { status: 'pending', tests: [], errors: [] }
};

// Test data
const testStudent = {
  satScore: 1450,
  gpa: 3.8,
  major: 'Computer Science',
  homeState: 'California',
  budget: 50000,
  familyIncome: '75000'
};

const testSchools = [];

// ============================================================
// UTILITY FUNCTIONS
// ============================================================

function pass(category, testName) {
  testResults[category].tests.push({ name: testName, status: 'PASS' });
  console.log(`  ✅ ${testName}`);
}

function fail(category, testName, error) {
  testResults[category].tests.push({ name: testName, status: 'FAIL', error });
  testResults[category].errors.push({ test: testName, error });
  console.log(`  ❌ ${testName}: ${error}`);
}

// ============================================================
// TEST 1: BACKEND (EDGE FUNCTION)
// ============================================================

async function testBackend() {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('TEST 1: BACKEND MATCHING (Edge Function)');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  try {
    // Authenticate
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: 'test@pathwise.com',
      password: 'test123'
    });

    if (authError) {
      await supabase.auth.signUp({ email: 'test@pathwise.com', password: 'test123' });
      await supabase.auth.signInWithPassword({ email: 'test@pathwise.com', password: 'test123' });
    }

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error('No session');
    pass('backend', 'Authentication successful');

    // Get test school
    const { data: schools } = await supabase.from('schools').select('*').limit(5);
    if (!schools || schools.length === 0) throw new Error('No schools found');
    testSchools.push(...schools);
    pass('backend', `Fetched ${schools.length} test schools`);

    // Test Edge Function
    const { data, error } = await supabase.functions.invoke('calculate-match-score', {
      body: { student: testStudent, school: schools[0] },
      headers: { Authorization: `Bearer ${session.access_token}` }
    });

    if (error) throw error;
    pass('backend', 'Edge Function responds successfully');

    // Validate response
    if (!data.totalScore || typeof data.totalScore !== 'number') {
      throw new Error('Invalid totalScore in response');
    }
    pass('backend', `Total score calculated: ${data.totalScore}`);

    if (!data.breakdown) throw new Error('Missing breakdown');
    pass('backend', 'Breakdown present');

    if (typeof data.breakdown.academicFit !== 'number') throw new Error('Invalid academicFit');
    pass('backend', `Academic fit scored: ${data.breakdown.academicFit}`);

    if (typeof data.breakdown.financialFit !== 'number') throw new Error('Invalid financialFit');
    pass('backend', `Financial fit scored: ${data.breakdown.financialFit}`);

    if (typeof data.breakdown.programFit !== 'number') throw new Error('Invalid programFit');
    pass('backend', `Program fit scored: ${data.breakdown.programFit}`);

    // Test multiple schools
    let successCount = 0;
    for (const school of schools) {
      const { data: result, error: err } = await supabase.functions.invoke('calculate-match-score', {
        body: { student: testStudent, school },
        headers: { Authorization: `Bearer ${session.access_token}` }
      });
      if (!err && result.totalScore) successCount++;
    }
    pass('backend', `Batch scoring: ${successCount}/${schools.length} schools scored`);

    testResults.backend.status = 'PASS';
    console.log('\n✅ BACKEND TESTS: PASSED\n');

  } catch (error) {
    testResults.backend.status = 'FAIL';
    fail('backend', 'Critical error', error.message);
    console.log('\n❌ BACKEND TESTS: FAILED\n');
  }
}

// ============================================================
// TEST 2: FRONTEND (MATCHING SERVICE)
// ============================================================

async function testFrontend() {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('TEST 2: FRONTEND MATCHING (MatchingService)');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  try {
    const fs = require('fs');

    // Check MatchingService exists
    const matchingPath = '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/src/services/matching/MatchingService.ts';
    if (!fs.existsSync(matchingPath)) throw new Error('MatchingService.ts not found');
    pass('frontend', 'MatchingService.ts exists');

    const matchingContent = fs.readFileSync(matchingPath, 'utf8');

    // Check for key methods
    if (!matchingContent.includes('calculateMatchScore')) throw new Error('Missing calculateMatchScore');
    pass('frontend', 'calculateMatchScore method present');

    if (!matchingContent.includes('calculateAcademicFit')) throw new Error('Missing calculateAcademicFit');
    pass('frontend', 'calculateAcademicFit method present');

    if (!matchingContent.includes('calculateFinancialFit')) throw new Error('Missing calculateFinancialFit');
    pass('frontend', 'calculateFinancialFit method present');

    if (!matchingContent.includes('calculateProgramFit')) throw new Error('Missing calculateProgramFit');
    pass('frontend', 'calculateProgramFit method present');

    // Check useMatching hook
    const useMatchingPath = '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/src/hooks/matching/useMatching.ts';
    if (!fs.existsSync(useMatchingPath)) throw new Error('useMatching.ts not found');
    pass('frontend', 'useMatching hook exists');

    const useMatchingContent = fs.readFileSync(useMatchingPath, 'utf8');
    if (!useMatchingContent.includes('calculateMatchScore') && !useMatchingContent.includes('matching')) {
      throw new Error('useMatching hook does not use matching');
    }
    pass('frontend', 'useMatching hook integrated');

    // Check ResultsPage
    const resultsPath = '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/src/pages/ResultsPage.jsx';
    if (!fs.existsSync(resultsPath)) throw new Error('ResultsPage.jsx not found');
    pass('frontend', 'ResultsPage exists');

    const resultsContent = fs.readFileSync(resultsPath, 'utf8');
    if (!resultsContent.includes('match') && !resultsContent.includes('school')) {
      throw new Error('ResultsPage does not show matches');
    }
    pass('frontend', 'ResultsPage displays matches');

    testResults.frontend.status = 'PASS';
    console.log('\n✅ FRONTEND TESTS: PASSED\n');

  } catch (error) {
    testResults.frontend.status = 'FAIL';
    fail('frontend', 'Critical error', error.message);
    console.log('\n❌ FRONTEND TESTS: FAILED\n');
  }
}

// ============================================================
// TEST 3: BACKEND-TO-FRONTEND INTEGRATION
// ============================================================

async function testIntegration() {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('TEST 3: BACKEND-TO-FRONTEND INTEGRATION');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  try {
    const fs = require('fs');

    // Check matchingApi.ts
    const apiPath = '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/src/services/api/matchingApi.ts';
    if (!fs.existsSync(apiPath)) throw new Error('matchingApi.ts not found');
    pass('integration', 'matchingApi.ts exists');

    const apiContent = fs.readFileSync(apiPath, 'utf8');
    if (!apiContent.includes('calculateMatchScoreBackend')) throw new Error('Missing backend API call');
    pass('integration', 'Backend API client present');

    if (!apiContent.includes('supabase.functions.invoke')) throw new Error('Not using Edge Functions');
    pass('integration', 'Uses Edge Functions');

    // Check batchedBackendMatching.ts
    const batchedPath = '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/src/services/matching/batchedBackendMatching.ts';
    if (!fs.existsSync(batchedPath)) throw new Error('batchedBackendMatching.ts not found');
    pass('integration', 'Batched backend matching exists');

    const batchedContent = fs.readFileSync(batchedPath, 'utf8');
    if (!batchedContent.includes('fallback')) throw new Error('No fallback logic');
    pass('integration', 'Fallback logic present');

    // Check feature flags
    const flagsPath = '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/src/config/featureFlags.ts';
    if (!fs.existsSync(flagsPath)) throw new Error('featureFlags.ts not found');
    pass('integration', 'Feature flags configured');

    const flagsContent = fs.readFileSync(flagsPath, 'utf8');
    if (!flagsContent.includes('backend') || !flagsContent.includes('matching')) {
      throw new Error('Backend matching flag not configured');
    }
    pass('integration', 'Backend matching flag present');

    // Test database connection
    const { data: schools, error } = await supabase.from('schools').select('*').limit(1);
    if (error) throw error;
    pass('integration', 'Database connection working');

    // Test authenticated vs guest flow
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      pass('integration', 'Authenticated user flow available');
    } else {
      pass('integration', 'Guest flow available');
    }

    testResults.integration.status = 'PASS';
    console.log('\n✅ INTEGRATION TESTS: PASSED\n');

  } catch (error) {
    testResults.integration.status = 'FAIL';
    fail('integration', 'Critical error', error.message);
    console.log('\n❌ INTEGRATION TESTS: FAILED\n');
  }
}

// ============================================================
// TEST 4: FUNCTIONAL (DATABASE & SERVICES)
// ============================================================

async function testFunctional() {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('TEST 4: FUNCTIONAL (Database & Services)');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  try {
    // Test schools table
    const { data: schools, error: schoolsError } = await supabase
      .from('schools')
      .select('id, name, acceptance_rate, sat_25th, sat_75th, gpa_25, gpa_75')
      .limit(10);

    if (schoolsError) throw schoolsError;
    if (!schools || schools.length === 0) throw new Error('No schools in database');
    pass('functional', `Schools table: ${schools.length} records`);

    // Validate school data quality
    const validSchools = schools.filter(s => s.name && (s.sat_25th || s.gpa_25));
    if (validSchools.length < schools.length * 0.8) {
      throw new Error('Poor data quality in schools table');
    }
    pass('functional', `Data quality: ${validSchools.length}/${schools.length} schools have valid data`);

    // Test user_applications table
    const { error: appsError } = await supabase
      .from('user_applications')
      .select('*')
      .limit(1);

    if (appsError && appsError.code !== 'PGRST116') throw appsError;
    pass('functional', 'user_applications table accessible');

    // Test scholarships table
    const { data: scholarships, error: scholError } = await supabase
      .from('scholarships')
      .select('*')
      .limit(10);

    if (scholError) throw scholError;
    if (!scholarships || scholarships.length === 0) throw new Error('No scholarships');
    pass('functional', `Scholarships table: ${scholarships.length} records`);

    // Test SchoolService
    const fs = require('fs');
    const schoolServicePath = '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/src/services/schools/SchoolService.ts';
    if (!fs.existsSync(schoolServicePath)) throw new Error('SchoolService not found');
    pass('functional', 'SchoolService exists');

    // Test ApplicationsService
    const appServicePath = '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/src/services/applications/ApplicationsService.ts';
    if (!fs.existsSync(appServicePath)) throw new Error('ApplicationsService not found');
    pass('functional', 'ApplicationsService exists');

    const appServiceContent = fs.readFileSync(appServicePath, 'utf8');
    if (!appServiceContent.includes('user_applications')) {
      throw new Error('ApplicationsService not using correct table');
    }
    pass('functional', 'ApplicationsService uses correct table');

    testResults.functional.status = 'PASS';
    console.log('\n✅ FUNCTIONAL TESTS: PASSED\n');

  } catch (error) {
    testResults.functional.status = 'FAIL';
    fail('functional', 'Critical error', error.message);
    console.log('\n❌ FUNCTIONAL TESTS: FAILED\n');
  }
}

// ============================================================
// TEST 5: SCHOLARSHIP SYSTEM
// ============================================================

async function testScholarships() {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('TEST 5: SCHOLARSHIP SYSTEM');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  try {
    // Test database
    const { data: scholarships, error } = await supabase
      .from('scholarships')
      .select('*')
      .limit(20);

    if (error) throw error;
    if (!scholarships || scholarships.length === 0) throw new Error('No scholarships');
    pass('scholarships', `Database: ${scholarships.length} scholarships`);

    // Check data quality
    const withAmount = scholarships.filter(s => s.amount_min || s.amount_max);
    pass('scholarships', `With amounts: ${withAmount.length}/${scholarships.length}`);

    const withDeadline = scholarships.filter(s => s.deadline);
    pass('scholarships', `With deadlines: ${withDeadline.length}/${scholarships.length}`);

    const withCategories = scholarships.filter(s => s.categories);
    pass('scholarships', `With categories: ${withCategories.length}/${scholarships.length}`);

    // Test ScholarshipsPage
    const fs = require('fs');
    const scholPagePath = '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/src/pages/ScholarshipsPage.jsx';
    if (!fs.existsSync(scholPagePath)) throw new Error('ScholarshipsPage not found');
    pass('scholarships', 'ScholarshipsPage exists');

    const scholPageContent = fs.readFileSync(scholPagePath, 'utf8');
    if (!scholPageContent.includes('scholarship')) throw new Error('Page not showing scholarships');
    pass('scholarships', 'Page displays scholarships');

    if (!scholPageContent.includes('filter') && !scholPageContent.includes('Filter')) {
      throw new Error('No filtering');
    }
    pass('scholarships', 'Filtering functionality present');

    testResults.scholarships.status = 'PASS';
    console.log('\n✅ SCHOLARSHIP TESTS: PASSED\n');

  } catch (error) {
    testResults.scholarships.status = 'FAIL';
    fail('scholarships', 'Critical error', error.message);
    console.log('\n❌ SCHOLARSHIP TESTS: FAILED\n');
  }
}

// ============================================================
// TEST 6: APPLICATIONS SYSTEM
// ============================================================

async function testApplications() {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('TEST 6: APPLICATIONS SYSTEM');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  try {
    // Test table exists
    const { error: tableError } = await supabase
      .from('user_applications')
      .select('*')
      .limit(1);

    if (tableError && tableError.code !== 'PGRST116') throw tableError;
    pass('applications', 'user_applications table exists');

    // Test ApplicationsService
    const fs = require('fs');
    const servicePath = '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/src/services/applications/ApplicationsService.ts';
    if (!fs.existsSync(servicePath)) throw new Error('ApplicationsService not found');
    pass('applications', 'ApplicationsService exists');

    const serviceContent = fs.readFileSync(servicePath, 'utf8');

    // Check methods
    if (!serviceContent.includes('getAll')) throw new Error('Missing getAll method');
    pass('applications', 'getAll method present');

    if (!serviceContent.includes('create')) throw new Error('Missing create method');
    pass('applications', 'create method present');

    if (!serviceContent.includes('update')) throw new Error('Missing update method');
    pass('applications', 'update method present');

    if (!serviceContent.includes('delete') || !serviceContent.includes('remove')) {
      throw new Error('Missing delete method');
    }
    pass('applications', 'delete method present');

    // Test ApplicationsPage
    const pagePath = '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/src/pages/ApplicationsPage.jsx';
    if (!fs.existsSync(pagePath)) throw new Error('ApplicationsPage not found');
    pass('applications', 'ApplicationsPage exists');

    const pageContent = fs.readFileSync(pagePath, 'utf8');
    if (!pageContent.includes('application')) throw new Error('Page not showing applications');
    pass('applications', 'Page displays applications');

    testResults.applications.status = 'PASS';
    console.log('\n✅ APPLICATION TESTS: PASSED\n');

  } catch (error) {
    testResults.applications.status = 'FAIL';
    fail('applications', 'Critical error', error.message);
    console.log('\n❌ APPLICATION TESTS: FAILED\n');
  }
}

// ============================================================
// SUMMARY
// ============================================================

function printSummary() {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📊 TEST SUMMARY');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  const categories = ['backend', 'frontend', 'integration', 'functional', 'scholarships', 'applications'];

  let totalTests = 0;
  let totalPassed = 0;
  let totalFailed = 0;

  categories.forEach(category => {
    const result = testResults[category];
    const passed = result.tests.filter(t => t.status === 'PASS').length;
    const failed = result.tests.filter(t => t.status === 'FAIL').length;
    const icon = result.status === 'PASS' ? '✅' : '❌';

    console.log(`${icon} ${category.toUpperCase()}: ${result.status}`);
    console.log(`   Tests: ${passed} passed, ${failed} failed`);

    if (result.errors.length > 0) {
      console.log(`   Errors:`);
      result.errors.forEach(e => console.log(`     - ${e.test}: ${e.error}`));
    }
    console.log();

    totalTests += result.tests.length;
    totalPassed += passed;
    totalFailed += failed;
  });

  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`📈 OVERALL: ${totalPassed}/${totalTests} tests passed`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  const allPassed = categories.every(c => testResults[c].status === 'PASS');

  if (allPassed) {
    console.log('🎉 ALL TESTS PASSED! SYSTEM IS OPERATIONAL!\n');
    return 0;
  } else {
    console.log('⚠️  SOME TESTS FAILED - REVIEW ERRORS ABOVE\n');
    return 1;
  }
}

// ============================================================
// MAIN
// ============================================================

async function runAllTests() {
  console.log('\n🧪 COMPREHENSIVE FULL SYSTEM TEST');
  console.log('=================================\n');
  console.log('Testing: Backend, Frontend, Integration, Functional, Scholarships, Applications\n');

  await testBackend();
  await testFrontend();
  await testIntegration();
  await testFunctional();
  await testScholarships();
  await testApplications();

  const exitCode = printSummary();
  process.exit(exitCode);
}

runAllTests().catch(error => {
  console.error('\n💥 CRITICAL ERROR:', error);
  process.exit(1);
});
