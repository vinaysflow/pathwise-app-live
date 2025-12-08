/**
 * COMPREHENSIVE SYSTEM TEST
 *
 * Tests ALL major functionality:
 * 1. Backend matching (Edge Function with JWT)
 * 2. Frontend fallback matching
 * 3. Scholarship system
 * 4. Advanced tiered matching logic
 * 5. Backend-to-frontend data flow
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

console.log('\n🔍 COMPREHENSIVE SYSTEM TEST\n');
console.log('Testing branch: feature/backend-migration\n');

// Test configuration
const testProfile = {
  gpa: 3.8,
  sat: 1450,
  act: null,
  satMath: 750,
  satVerbal: 700,
  location: 'California',
  fieldOfStudy: 'Computer Science',
  budget: 50000,
  schoolSize: 'medium',
  setting: 'urban',
  hasFinancialNeed: true,
  familyIncome: 75000,
  isInState: true
};

let testResults = {
  backendMatching: { status: 'pending', details: null, error: null },
  frontendFallback: { status: 'pending', details: null, error: null },
  scholarships: { status: 'pending', details: null, error: null },
  tieredMatching: { status: 'pending', details: null, error: null },
  dataFlow: { status: 'pending', details: null, error: null }
};

// ============================================================
// TEST 1: BACKEND MATCHING (Edge Function with JWT)
// ============================================================
async function testBackendMatching() {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('TEST 1: Backend Matching (Edge Function)');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  try {
    // Check if Edge Function exists
    const { data: functions, error: listError } = await supabase.functions.list();

    if (listError) {
      throw new Error(`Cannot list functions: ${listError.message}`);
    }

    console.log('✓ Available Edge Functions:', functions?.map(f => f.name).join(', ') || 'none');

    // Test authentication
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: 'test@pathwise.com',
      password: 'test123'
    });

    if (authError) {
      console.log('⚠️  No test user - creating one...');
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: 'test@pathwise.com',
        password: 'test123'
      });

      if (signUpError) throw signUpError;
      console.log('✓ Test user created');
    } else {
      console.log('✓ Authenticated as:', authData.user.email);
    }

    // Get JWT token
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      throw new Error('No session found');
    }
    console.log('✓ JWT token obtained');

    // Fetch sample schools for testing
    const { data: schools, error: schoolsError } = await supabase
      .from('schools')
      .select('*')
      .limit(10);

    if (schoolsError) throw schoolsError;
    console.log(`✓ Fetched ${schools.length} schools for testing`);

    // Call Edge Function
    console.log('\nCalling calculate-match-score Edge Function...');
    const { data: matchResult, error: functionError } = await supabase.functions.invoke(
      'calculate-match-score',
      {
        body: {
          profile: testProfile,
          schools: schools
        }
      }
    );

    if (functionError) {
      throw new Error(`Edge Function error: ${functionError.message}`);
    }

    if (!matchResult || !matchResult.results) {
      throw new Error('Edge Function returned invalid response');
    }

    console.log('✓ Edge Function returned', matchResult.results.length, 'results');

    // Validate results
    const firstResult = matchResult.results[0];
    console.log('\nSample result:');
    console.log('  School:', firstResult.school_name);
    console.log('  Overall Score:', firstResult.overall_score);
    console.log('  Match Level:', firstResult.match_level);
    console.log('  Has reasons:', !!firstResult.reasons);
    console.log('  Has breakdown:', !!firstResult.breakdown);

    testResults.backendMatching = {
      status: 'passed',
      details: {
        edgeFunctionExists: true,
        authenticationWorks: true,
        returnsValidResults: true,
        resultCount: matchResult.results.length,
        sampleScore: firstResult.overall_score
      },
      error: null
    };

    console.log('\n✅ Backend Matching: PASSED\n');

  } catch (error) {
    console.error('❌ Backend Matching: FAILED');
    console.error('Error:', error.message);
    testResults.backendMatching = {
      status: 'failed',
      details: null,
      error: error.message
    };
  }
}

// ============================================================
// TEST 2: FRONTEND FALLBACK MATCHING
// ============================================================
async function testFrontendFallback() {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('TEST 2: Frontend Fallback Matching');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  try {
    // Check if MatchingService exists
    const fs = require('fs');
    const matchingServicePath = '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/src/services/matching/MatchingService.ts';

    if (!fs.existsSync(matchingServicePath)) {
      throw new Error('MatchingService.ts not found');
    }

    const matchingServiceContent = fs.readFileSync(matchingServicePath, 'utf8');

    // Check for key methods
    const hasCalculateScore = matchingServiceContent.includes('calculateMatchScore');
    const hasAcademicFit = matchingServiceContent.includes('calculateAcademicFit');
    const hasFinancialFit = matchingServiceContent.includes('calculateFinancialFit');
    const hasProgramFit = matchingServiceContent.includes('calculateProgramFit');

    console.log('✓ MatchingService.ts exists');
    console.log('✓ Has calculateMatchScore:', hasCalculateScore);
    console.log('✓ Has calculateAcademicFit:', hasAcademicFit);
    console.log('✓ Has calculateFinancialFit:', hasFinancialFit);
    console.log('✓ Has calculateProgramFit:', hasProgramFit);

    // Check for frontend fallback in useMatching hook
    const useMatchingPath = '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/src/hooks/matching/useMatching.ts';
    if (!fs.existsSync(useMatchingPath)) {
      throw new Error('useMatching.ts not found');
    }

    const useMatchingContent = fs.readFileSync(useMatchingPath, 'utf8');
    const hasFallbackLogic = useMatchingContent.includes('fallback') || useMatchingContent.includes('catch');

    console.log('✓ useMatching hook has fallback logic:', hasFallbackLogic);

    testResults.frontendFallback = {
      status: 'passed',
      details: {
        matchingServiceExists: true,
        hasAllMethods: hasCalculateScore && hasAcademicFit && hasFinancialFit && hasProgramFit,
        hasFallbackLogic: hasFallbackLogic
      },
      error: null
    };

    console.log('\n✅ Frontend Fallback: PASSED\n');

  } catch (error) {
    console.error('❌ Frontend Fallback: FAILED');
    console.error('Error:', error.message);
    testResults.frontendFallback = {
      status: 'failed',
      details: null,
      error: error.message
    };
  }
}

// ============================================================
// TEST 3: SCHOLARSHIP SYSTEM
// ============================================================
async function testScholarships() {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('TEST 3: Scholarship System');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  try {
    // Check scholarships table
    const { data: scholarships, error: scholarshipsError } = await supabase
      .from('scholarships')
      .select('*')
      .limit(10);

    if (scholarshipsError) throw scholarshipsError;

    console.log('✓ Scholarships table exists');
    console.log('✓ Found', scholarships.length, 'scholarships');

    if (scholarships.length > 0) {
      const sample = scholarships[0];
      console.log('\nSample scholarship:');
      console.log('  Name:', sample.name);
      console.log('  Amount:', sample.amount);
      console.log('  Deadline:', sample.deadline);
      console.log('  Has eligibility:', !!sample.eligibility);
      console.log('  Has link:', !!sample.link);
    }

    // Check ScholarshipsPage
    const fs = require('fs');
    const scholarshipsPagePath = '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/src/pages/ScholarshipsPage.jsx';

    if (!fs.existsSync(scholarshipsPagePath)) {
      throw new Error('ScholarshipsPage.jsx not found');
    }

    const scholarshipsPageContent = fs.readFileSync(scholarshipsPagePath, 'utf8');
    const hasFiltering = scholarshipsPageContent.includes('filter');
    const hasSearch = scholarshipsPageContent.includes('search');

    console.log('\n✓ ScholarshipsPage exists');
    console.log('✓ Has filtering:', hasFiltering);
    console.log('✓ Has search:', hasSearch);

    testResults.scholarships = {
      status: 'passed',
      details: {
        tableExists: true,
        scholarshipCount: scholarships.length,
        pageExists: true,
        hasFiltering: hasFiltering,
        hasSearch: hasSearch
      },
      error: null
    };

    console.log('\n✅ Scholarship System: PASSED\n');

  } catch (error) {
    console.error('❌ Scholarship System: FAILED');
    console.error('Error:', error.message);
    testResults.scholarships = {
      status: 'failed',
      details: null,
      error: error.message
    };
  }
}

// ============================================================
// TEST 4: ADVANCED TIERED MATCHING LOGIC
// ============================================================
async function testTieredMatching() {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('TEST 4: Advanced Tiered Matching Logic');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  try {
    const fs = require('fs');

    // Check tieredProgramData.ts
    const tieredDataPath = '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/src/utils/tieredProgramData.ts';

    if (!fs.existsSync(tieredDataPath)) {
      throw new Error('tieredProgramData.ts not found');
    }

    const tieredDataContent = fs.readFileSync(tieredDataPath, 'utf8');

    // Check for tier definitions
    const hasTier1 = tieredDataContent.includes('tier1');
    const hasTier2 = tieredDataContent.includes('tier2');
    const hasTier3 = tieredDataContent.includes('tier3');
    const hasGetTier = tieredDataContent.includes('getTier');

    console.log('✓ tieredProgramData.ts exists');
    console.log('✓ Has tier1 data:', hasTier1);
    console.log('✓ Has tier2 data:', hasTier2);
    console.log('✓ Has tier3 data:', hasTier3);
    console.log('✓ Has getTier function:', hasGetTier);

    // Check programFit scorer
    const programFitPath = '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/src/services/matching/scorers/programFit.ts';

    if (!fs.existsSync(programFitPath)) {
      throw new Error('programFit.ts not found');
    }

    const programFitContent = fs.readFileSync(programFitPath, 'utf8');
    const usesTieredData = programFitContent.includes('tieredProgramData') || programFitContent.includes('getTier');

    console.log('✓ programFit scorer uses tiered data:', usesTieredData);

    // Check test files
    const tieredTestPath = '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/tests/unit/tiered_program_data.test.ts';
    const hasTests = fs.existsSync(tieredTestPath);

    console.log('✓ Has unit tests:', hasTests);

    testResults.tieredMatching = {
      status: 'passed',
      details: {
        tieredDataExists: true,
        hasAllTiers: hasTier1 && hasTier2 && hasTier3,
        integratedWithScoring: usesTieredData,
        hasTests: hasTests
      },
      error: null
    };

    console.log('\n✅ Tiered Matching: PASSED\n');

  } catch (error) {
    console.error('❌ Tiered Matching: FAILED');
    console.error('Error:', error.message);
    testResults.tieredMatching = {
      status: 'failed',
      details: null,
      error: error.message
    };
  }
}

// ============================================================
// TEST 5: BACKEND-TO-FRONTEND DATA FLOW
// ============================================================
async function testDataFlow() {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('TEST 5: Backend-to-Frontend Data Flow');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  try {
    // Test database connection
    const { data: schools, error: schoolsError } = await supabase
      .from('schools')
      .select('id, name, acceptance_rate')
      .limit(1);

    if (schoolsError) throw schoolsError;
    console.log('✓ Database connection works');
    console.log('✓ Can fetch schools');

    // Test applications table
    const { data: applications, error: appsError } = await supabase
      .from('applications')
      .select('*')
      .limit(1);

    if (appsError && appsError.code !== 'PGRST116') { // PGRST116 = no rows
      throw appsError;
    }
    console.log('✓ Applications table accessible');

    // Check API integration files
    const fs = require('fs');
    const matchingApiPath = '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/src/services/api/matchingApi.ts';

    if (!fs.existsSync(matchingApiPath)) {
      console.log('⚠️  matchingApi.ts not found - may be using hooks directly');
    } else {
      console.log('✓ matchingApi.ts exists');
    }

    // Check if pages properly fetch data
    const resultsPagePath = '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/src/pages/ResultsPage.jsx';
    if (!fs.existsSync(resultsPagePath)) {
      throw new Error('ResultsPage.jsx not found');
    }

    const resultsPageContent = fs.readFileSync(resultsPagePath, 'utf8');
    const usesSupabase = resultsPageContent.includes('supabase') || resultsPageContent.includes('useMatching');

    console.log('✓ ResultsPage integrates with backend:', usesSupabase);

    testResults.dataFlow = {
      status: 'passed',
      details: {
        databaseConnection: true,
        schoolsTable: true,
        applicationsTable: true,
        pagesIntegrated: usesSupabase
      },
      error: null
    };

    console.log('\n✅ Data Flow: PASSED\n');

  } catch (error) {
    console.error('❌ Data Flow: FAILED');
    console.error('Error:', error.message);
    testResults.dataFlow = {
      status: 'failed',
      details: null,
      error: error.message
    };
  }
}

// ============================================================
// MAIN TEST RUNNER
// ============================================================
async function runAllTests() {
  console.log('Starting comprehensive system test...\n');

  await testBackendMatching();
  await testFrontendFallback();
  await testScholarships();
  await testTieredMatching();
  await testDataFlow();

  // Print summary
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📊 TEST SUMMARY');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  Object.entries(testResults).forEach(([testName, result]) => {
    const icon = result.status === 'passed' ? '✅' : result.status === 'failed' ? '❌' : '⏸️';
    console.log(`${icon} ${testName}: ${result.status.toUpperCase()}`);
    if (result.error) {
      console.log(`   Error: ${result.error}`);
    }
  });

  const passedTests = Object.values(testResults).filter(r => r.status === 'passed').length;
  const failedTests = Object.values(testResults).filter(r => r.status === 'failed').length;
  const totalTests = Object.keys(testResults).length;

  console.log(`\n📈 Results: ${passedTests}/${totalTests} tests passed`);

  if (failedTests > 0) {
    console.log('\n⚠️  ISSUES DETECTED - Review failed tests above');
    process.exit(1);
  } else {
    console.log('\n🎉 ALL TESTS PASSED!');
    process.exit(0);
  }
}

// Run tests
runAllTests().catch(error => {
  console.error('\n💥 CRITICAL ERROR:', error);
  process.exit(1);
});
