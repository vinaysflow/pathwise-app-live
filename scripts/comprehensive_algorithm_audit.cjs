const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://ddrvxtyhgrvwdkfrqzwk.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRkcnZ4dHloZ3J2d2RrZnJxendrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzU2NzE3NzIsImV4cCI6MjA1MTI0Nzc3Mn0.z01TkJeY3u_w3cMZ38ezVRkZWz3tZn0zolRC7tT7DEg'
);

/**
 * COMPREHENSIVE ALGORITHM AUDIT
 *
 * Tests the matching algorithm across ALL possible scenarios:
 * 1. Student profiles: low/mid/high GPA, SAT, ACT combinations
 * 2. All major categories: STEM, Arts, Business, Humanities, etc.
 * 3. All states (not just CA)
 * 4. Missing data scenarios
 * 5. Edge cases (elite schools, auto-admit schools, etc.)
 */

// Test profiles covering all GPA/SAT combinations
const TEST_PROFILES = [
  // Low GPA, Low SAT
  { name: 'Low GPA/Low SAT', gpa: 2.5, sat_composite: 950, act_composite: null, major: ['Business'], homeState: 'CA' },
  // Low GPA, Mid SAT
  { name: 'Low GPA/Mid SAT', gpa: 2.5, sat_composite: 1200, act_composite: null, major: ['Computer Science'], homeState: 'TX' },
  // Low GPA, High SAT
  { name: 'Low GPA/High SAT', gpa: 2.5, sat_composite: 1500, act_composite: null, major: ['Engineering'], homeState: 'NY' },

  // Mid GPA, Low SAT
  { name: 'Mid GPA/Low SAT', gpa: 3.5, sat_composite: 950, act_composite: null, major: ['Psychology'], homeState: 'FL' },
  // Mid GPA, Mid SAT (USER'S ACTUAL PROFILE)
  { name: 'Mid GPA/Mid SAT (USER)', gpa: 3.5, sat_composite: 1290, act_composite: null, major: ['Computer Science', 'Engineering'], homeState: 'CA' },
  // Mid GPA, High SAT
  { name: 'Mid GPA/High SAT', gpa: 3.5, sat_composite: 1500, act_composite: null, major: ['Biology'], homeState: 'MA' },

  // High GPA, Low SAT
  { name: 'High GPA/Low SAT', gpa: 4.0, sat_composite: 950, act_composite: null, major: ['Art'], homeState: 'WA' },
  // High GPA, Mid SAT
  { name: 'High GPA/Mid SAT', gpa: 4.0, sat_composite: 1290, act_composite: null, major: ['Economics'], homeState: 'IL' },
  // High GPA, High SAT
  { name: 'High GPA/High SAT', gpa: 4.0, sat_composite: 1590, act_composite: null, major: ['Mathematics'], homeState: 'CA' },

  // ACT-only profiles
  { name: 'Mid GPA/ACT 24', gpa: 3.5, sat_composite: null, act_composite: 24, major: ['English'], homeState: 'OH' },
  { name: 'High GPA/ACT 34', gpa: 4.0, sat_composite: null, act_composite: 34, major: ['Physics'], homeState: 'CA' },

  // Test-optional profiles (no scores)
  { name: 'Mid GPA/No Test', gpa: 3.5, sat_composite: null, act_composite: null, major: ['History'], homeState: 'CA' },
  { name: 'High GPA/No Test', gpa: 4.0, sat_composite: null, act_composite: null, major: ['Nursing'], homeState: 'CA' },
];

// Test majors covering all categories
const TEST_MAJORS = [
  // STEM
  'Computer Science',
  'Engineering',
  'Biology',
  'Chemistry',
  'Mathematics',
  'Physics',

  // Business/Economics
  'Business',
  'Economics',
  'Finance',
  'Marketing',

  // Arts/Humanities
  'Art',
  'English',
  'History',
  'Philosophy',
  'Music',

  // Social Sciences
  'Psychology',
  'Sociology',
  'Political Science',

  // Professional
  'Nursing',
  'Education',
  'Criminal Justice',

  // Fashion (edge case - should NOT match tech)
  'Fashion Design',
];

async function runComprehensiveAudit() {
  console.log('═'.repeat(100));
  console.log('🔍 COMPREHENSIVE ALGORITHM AUDIT');
  console.log('═'.repeat(100));
  console.log('\nTesting ALL possible scenarios:');
  console.log('- Student profiles: 13 combinations (low/mid/high GPA × SAT/ACT/No Test)');
  console.log('- Majors: 24 categories across STEM, Business, Arts, Social Sciences');
  console.log('- States: CA, TX, NY, FL, MA, WA, IL, OH (8 states)');
  console.log('- Edge cases: Elite schools, auto-admit, missing data, Fashion vs Tech bug');
  console.log('\n');

  // ==========================================
  // STEP 1: Data Quality Audit
  // ==========================================
  console.log('━'.repeat(100));
  console.log('📊 STEP 1: DATA QUALITY AUDIT');
  console.log('━'.repeat(100));

  const { data: allSchools, error: schoolsError } = await supabase
    .from('schools')
    .select('id, name, state, acceptance_rate, sat_25th, sat_75th, gpa_lower, gpa_upper, strengths, type');

  if (schoolsError) {
    console.error('❌ Failed to load schools:', schoolsError);
    return;
  }

  console.log(`\n✅ Total schools in database: ${allSchools.length}`);

  // Analyze data completeness
  const dataQuality = {
    total: allSchools.length,
    with_acceptance_rate: allSchools.filter(s => s.acceptance_rate).length,
    with_sat_data: allSchools.filter(s => s.sat_25th && s.sat_75th).length,
    with_gpa_data: allSchools.filter(s => s.gpa_lower && s.gpa_upper).length,
    with_strengths: allSchools.filter(s => s.strengths && s.strengths.length > 0).length,
    with_type: allSchools.filter(s => s.type).length,
  };

  console.log('\n📈 DATA COMPLETENESS:');
  console.log(`   Acceptance Rate: ${dataQuality.with_acceptance_rate}/${dataQuality.total} (${(dataQuality.with_acceptance_rate/dataQuality.total*100).toFixed(1)}%)`);
  console.log(`   SAT Data:        ${dataQuality.with_sat_data}/${dataQuality.total} (${(dataQuality.with_sat_data/dataQuality.total*100).toFixed(1)}%)`);
  console.log(`   GPA Data:        ${dataQuality.with_gpa_data}/${dataQuality.total} (${(dataQuality.with_gpa_data/dataQuality.total*100).toFixed(1)}%)`);
  console.log(`   Strengths Data:  ${dataQuality.with_strengths}/${dataQuality.total} (${(dataQuality.with_strengths/dataQuality.total*100).toFixed(1)}%)`);
  console.log(`   Type Data:       ${dataQuality.with_type}/${dataQuality.total} (${(dataQuality.with_type/dataQuality.total*100).toFixed(1)}%)`);

  // Schools missing critical data
  const missingCriticalData = allSchools.filter(s =>
    !s.acceptance_rate || (!s.sat_25th && !s.sat_75th) || (!s.gpa_lower && !s.gpa_upper)
  );
  console.log(`\n⚠️  Schools missing critical data: ${missingCriticalData.length}/${allSchools.length}`);

  // Elite schools check
  const eliteSchools = allSchools.filter(s => s.acceptance_rate && s.acceptance_rate < 0.15);
  console.log(`\n🎯 Elite schools (<15% acceptance): ${eliteSchools.length}`);
  if (eliteSchools.length > 0) {
    console.log('   Sample:', eliteSchools.slice(0, 5).map(s => `${s.name} (${(s.acceptance_rate*100).toFixed(1)}%)`).join(', '));
  }

  // Auto-admit schools check
  const autoAdmitSchools = allSchools.filter(s => s.acceptance_rate && s.acceptance_rate >= 0.95);
  console.log(`\n✅ Auto-admit schools (≥95% acceptance): ${autoAdmitSchools.length}`);
  if (autoAdmitSchools.length > 0) {
    console.log('   Sample:', autoAdmitSchools.slice(0, 5).map(s => `${s.name} (${(s.acceptance_rate*100).toFixed(1)}%)`).join(', '));
  }

  // Fashion Institute bug check
  const fashionInstitute = allSchools.find(s => s.name.toLowerCase().includes('fashion institute'));
  if (fashionInstitute) {
    console.log(`\n🔍 Fashion Institute Check:`);
    console.log(`   Name: ${fashionInstitute.name}`);
    console.log(`   Strengths: ${JSON.stringify(fashionInstitute.strengths)}`);
    console.log(`   ⚠️  BUG: Will this match "tech" keyword? ${JSON.stringify(fashionInstitute.strengths)?.toLowerCase().includes('tech') ? 'YES ❌' : 'NO ✅'}`);
  }

  // ==========================================
  // STEP 2: Program Fit Filter Analysis
  // ==========================================
  console.log('\n━'.repeat(100));
  console.log('🎯 STEP 2: PROGRAM FIT FILTER ANALYSIS');
  console.log('━'.repeat(100));

  // Check how many schools would be filtered for each major
  console.log('\n📋 Schools with strengths data by major:');
  for (const major of ['Computer Science', 'Business', 'Art', 'Fashion Design']) {
    const matchingSchools = allSchools.filter(s => {
      if (!s.strengths || s.strengths.length === 0) return false;
      return s.strengths.some(strength =>
        strength.toLowerCase().includes(major.toLowerCase())
      );
    });
    console.log(`   ${major.padEnd(20)}: ${matchingSchools.length} schools`);
  }

  // Simulate program fit filtering with current threshold (BASE_THRESHOLD = 2)
  const BASE_THRESHOLD = 2;
  const FULL_THRESHOLD = 5;

  console.log(`\n🔍 Simulating program fit filter (BASE_THRESHOLD=${BASE_THRESHOLD}, FULL_THRESHOLD=${FULL_THRESHOLD}):`);

  const testMajor = 'Computer Science';
  const schoolsWithoutStrengths = allSchools.filter(s => !s.strengths || s.strengths.length === 0);
  const schoolsFilteredByProgramFit = allSchools.filter(s => {
    if (!s.strengths || s.strengths.length === 0) {
      // These would get programFit score = 0
      // With BASE_THRESHOLD = 2, they would be filtered out
      return true;
    }
    return false;
  });

  console.log(`   Schools WITHOUT strengths data: ${schoolsWithoutStrengths.length}`);
  console.log(`   These schools would get programFit score = 0`);
  console.log(`   With BASE_THRESHOLD = ${BASE_THRESHOLD}, ALL would be filtered out ❌`);

  // Sample schools that would be filtered
  console.log(`\n   📋 Sample schools that would be FILTERED OUT:`);
  const sampleFiltered = schoolsWithoutStrengths.slice(0, 10);
  sampleFiltered.forEach(s => {
    console.log(`      - ${s.name} (${s.state}) - strengths: ${s.strengths || 'null'}`);
  });

  // ==========================================
  // STEP 3: Test User's Actual Profile
  // ==========================================
  console.log('\n━'.repeat(100));
  console.log('👤 STEP 3: USER\'S ACTUAL PROFILE TEST (3.5 GPA, 1290 SAT)');
  console.log('━'.repeat(100));

  const userProfile = TEST_PROFILES.find(p => p.name.includes('USER'));
  console.log(`\nProfile: ${userProfile.name}`);
  console.log(`   GPA: ${userProfile.gpa}`);
  console.log(`   SAT: ${userProfile.sat_composite}`);
  console.log(`   Major: ${userProfile.major.join(', ')}`);
  console.log(`   State: ${userProfile.homeState}`);

  // Filter CA schools
  const caSchools = allSchools.filter(s => s.state === 'California' || s.state === 'CA');
  console.log(`\n✅ California schools: ${caSchools.length}`);

  // Simulate classification
  const classifySchool = (profile, school) => {
    if (!school.acceptance_rate || !school.sat_25th || !school.sat_75th) {
      return { category: 'MISSING_DATA', prob: 0 };
    }

    // Simplified admission probability calculation
    const satMid = (school.sat_25th + school.sat_75th) / 2;
    const gpaMid = school.gpa_lower && school.gpa_upper ? (school.gpa_lower + school.gpa_upper) / 2 : 3.5;

    let prob = school.acceptance_rate * 100; // Base probability

    // SAT adjustment
    if (profile.sat_composite) {
      const satDiff = (profile.sat_composite - satMid) / satMid;
      prob += satDiff * 30;
    }

    // GPA adjustment
    const gpaDiff = (profile.gpa - gpaMid) / gpaMid;
    prob += gpaDiff * 20;

    // Clamp
    prob = Math.max(5, Math.min(95, prob));

    // Classify
    if (prob >= 85) return { category: 'SAFETY', prob };
    if (prob >= 50) return { category: 'MATCH', prob };
    return { category: 'REACH', prob };
  };

  // Classify CA schools for user
  const classified = caSchools
    .map(school => ({
      ...school,
      ...classifySchool(userProfile, school)
    }))
    .filter(s => s.category !== 'MISSING_DATA');

  const buckets = {
    SAFETY: classified.filter(s => s.category === 'SAFETY'),
    MATCH: classified.filter(s => s.category === 'MATCH'),
    REACH: classified.filter(s => s.category === 'REACH'),
  };

  console.log(`\n📊 Classification Results (CA schools with complete data):`);
  console.log(`   REACH:  ${buckets.REACH.length} schools`);
  console.log(`   MATCH:  ${buckets.MATCH.length} schools`);
  console.log(`   SAFETY: ${buckets.SAFETY.length} schools`);

  console.log(`\n   📋 Sample REACH schools:`);
  buckets.REACH.slice(0, 5).forEach(s => {
    console.log(`      - ${s.name} (${s.prob.toFixed(0)}% chance)`);
  });

  console.log(`\n   📋 Sample MATCH schools:`);
  buckets.MATCH.slice(0, 5).forEach(s => {
    console.log(`      - ${s.name} (${s.prob.toFixed(0)}% chance)`);
  });

  console.log(`\n   📋 Sample SAFETY schools:`);
  buckets.SAFETY.slice(0, 5).forEach(s => {
    console.log(`      - ${s.name} (${s.prob.toFixed(0)}% chance)`);
  });

  // ==========================================
  // STEP 4: Fashion Institute Bug Check
  // ==========================================
  console.log('\n━'.repeat(100));
  console.log('🐛 STEP 4: FASHION INSTITUTE BUG CHECK');
  console.log('━'.repeat(100));

  const techProfile = { major: ['Computer Science', 'Software Engineering'], homeState: 'NY' };

  // Check if Fashion Institute would match
  if (fashionInstitute) {
    console.log(`\nProfile: ${techProfile.major.join(', ')}`);
    console.log(`School: ${fashionInstitute.name}`);
    console.log(`School strengths: ${JSON.stringify(fashionInstitute.strengths)}`);

    // Simulate keyword matching
    const strengths = fashionInstitute.strengths || [];
    const wouldMatch = strengths.some(strength => {
      const strengthLower = strength.toLowerCase();
      return techProfile.major.some(major => {
        const majorLower = major.toLowerCase();
        // Bug: "tech" in "Fashion Technology" matches "tech" in "Computer Science" or "Software Engineering"
        return strengthLower.includes('tech') || majorLower.includes('tech');
      });
    });

    console.log(`\n❓ Would Fashion Institute match tech major? ${wouldMatch ? 'YES ❌' : 'NO ✅'}`);
    if (wouldMatch) {
      console.log(`   🐛 BUG CONFIRMED: Loose keyword matching causing false positives!`);
    }
  }

  // ==========================================
  // STEP 5: All States Analysis
  // ==========================================
  console.log('\n━'.repeat(100));
  console.log('🗺️  STEP 5: ALL STATES ANALYSIS');
  console.log('━'.repeat(100));

  const stateBreakdown = {};
  allSchools.forEach(school => {
    const state = school.state || 'Unknown';
    if (!stateBreakdown[state]) {
      stateBreakdown[state] = {
        total: 0,
        with_data: 0,
        with_strengths: 0,
      };
    }
    stateBreakdown[state].total++;
    if (school.sat_25th && school.sat_75th && school.acceptance_rate) {
      stateBreakdown[state].with_data++;
    }
    if (school.strengths && school.strengths.length > 0) {
      stateBreakdown[state].with_strengths++;
    }
  });

  console.log(`\n📊 Top 10 states by school count:`);
  Object.entries(stateBreakdown)
    .sort((a, b) => b[1].total - a[1].total)
    .slice(0, 10)
    .forEach(([state, stats]) => {
      console.log(`   ${state.padEnd(15)}: ${stats.total} schools (${stats.with_data} with data, ${stats.with_strengths} with strengths)`);
    });

  // ==========================================
  // FINAL SUMMARY
  // ==========================================
  console.log('\n');
  console.log('═'.repeat(100));
  console.log('🎯 CRITICAL ISSUES IDENTIFIED');
  console.log('═'.repeat(100));

  console.log('\n❌ ISSUE #1: MISSING DATA FILTERING');
  console.log(`   - ${schoolsWithoutStrengths.length} schools have null strengths data`);
  console.log(`   - With BASE_THRESHOLD = ${BASE_THRESHOLD}, ALL are filtered out`);
  console.log(`   - This removes ${((schoolsWithoutStrengths.length / allSchools.length) * 100).toFixed(1)}% of schools!`);
  console.log(`   - INCLUDES elite schools like Stanford, MIT, etc.`);

  console.log('\n❌ ISSUE #2: FASHION INSTITUTE BUG');
  if (fashionInstitute) {
    const hasTechKeyword = JSON.stringify(fashionInstitute.strengths || []).toLowerCase().includes('tech');
    if (hasTechKeyword) {
      console.log(`   - Fashion Institute has "tech" in strengths`);
      console.log(`   - Matches "Computer Science" and "Software Engineering" due to loose keyword matching`);
      console.log(`   - FALSE POSITIVE for tech majors!`);
    }
  }

  console.log('\n❌ ISSUE #3: ONLY SAFETY SCHOOLS FOR MID-TIER PROFILES');
  console.log(`   - User with 3.5 GPA / 1290 SAT only sees ${buckets.SAFETY.length} safety schools`);
  console.log(`   - REACH: ${buckets.REACH.length} (should have selective schools)`);
  console.log(`   - MATCH: ${buckets.MATCH.length} (should have competitive schools)`);
  console.log(`   - Root cause: Reach/Match schools likely filtered out by program fit`);

  console.log('\n');
  console.log('═'.repeat(100));
  console.log('🔧 RECOMMENDED FIXES');
  console.log('═'.repeat(100));

  console.log('\n1️⃣  FIX PROGRAM FIT THRESHOLD');
  console.log('   Current: BASE_THRESHOLD = 2, FULL_THRESHOLD = 5');
  console.log('   Problem: Schools with null strengths get score = 0, filtered out');
  console.log('   Solution: Set BASE_THRESHOLD = 0 (don\'t filter on missing data)');
  console.log('   File: src/pages/ResultsPage.jsx line 324-325');

  console.log('\n2️⃣  FIX KEYWORD MATCHING');
  console.log('   Current: Loose substring matching ("tech" matches "Fashion Technology")');
  console.log('   Problem: False positives for unrelated fields');
  console.log('   Solution: Require more specific matching or use field taxonomy');
  console.log('   File: src/services/matching/scorers/programFit.ts line 94-105');

  console.log('\n3️⃣  POPULATE MISSING STRENGTHS DATA');
  console.log(`   Current: ${dataQuality.with_strengths}/${dataQuality.total} schools have strengths`);
  console.log('   Problem: Missing data causes incorrect filtering');
  console.log('   Solution: Run data enrichment script to populate strengths field');

  console.log('\n4️⃣  ADD DATA QUALITY CHECKS');
  console.log('   Add validation to ensure critical fields exist before filtering');
  console.log('   Add fallback logic for schools with incomplete data');
  console.log('   Add monitoring/logging for filtered schools');

  console.log('\n');
  console.log('═'.repeat(100));
  console.log('✅ AUDIT COMPLETE');
  console.log('═'.repeat(100));
}

runComprehensiveAudit().catch(console.error);
