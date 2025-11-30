/**
 * Live Debug: Why Stanford Doesn't Show for CA Student
 *
 * This script replicates EXACT flow from ResultsPage.jsx
 * to find where Stanford gets filtered out
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

// ============================================
// EXACT STUDENT PROFILE FROM USER
// ============================================
const STUDENT_PROFILE = {
  gpa: 3.9,
  satScore: 1410,
  homeState: 'CA',
  state: 'CA',
  major: ['Computer Science'],
  interests: ['Computer Science'],
  budget: 35000
};

// ============================================
// INLINE SEMINARY FILTER (from seminaryFilter.ts)
// ============================================
function filterIrrelevantSchools(schools, profile) {
  const studentMajor = (profile.major?.[0] || profile.interests?.[0] || '').toLowerCase();

  return schools.filter(school => {
    const name = school.name?.toLowerCase() || '';

    // Seminary detection
    const isSeminary =
      name.includes('seminary') ||
      name.includes('theological') ||
      name.includes('divinity') ||
      name.includes('rabbinical') ||
      name.includes('bible college');

    if (isSeminary) {
      const isReligiousMajor =
        studentMajor.includes('religion') ||
        studentMajor.includes('theology') ||
        studentMajor.includes('ministry') ||
        studentMajor.includes('divinity');

      if (!isReligiousMajor) {
        console.log(`🚫 SEMINARY FILTER: Removed ${school.name} (non-religious major: ${studentMajor})`);
        return false;
      }
    }

    return true;
  });
}

// ============================================
// INLINE PROGRAM FIT (simplified)
// ============================================
function calculateProgramFit(student, school) {
  const studentMajor = student.major?.[0] || student.interests?.[0];
  if (!studentMajor) return 10; // Neutral if no major

  const strengths = school.strengths || [];
  const hasMatch = strengths.some(s =>
    s.toLowerCase().includes(studentMajor.toLowerCase()) ||
    studentMajor.toLowerCase().includes(s.toLowerCase())
  );

  return hasMatch ? 15 : 0;
}

// ============================================
// INLINE CLASSIFICATION (from classifySchool.ts)
// ============================================
function classifySchool(student, school) {
  const acceptanceRate = school.acceptance_rate || 50;

  // Elite guard: < 5% acceptance = always Reach
  if (acceptanceRate < 5) {
    return {
      category: 'reach',
      chance: acceptanceRate,
      reason: `Elite guard: ${acceptanceRate}% < 5%`
    };
  }

  // Simple probability calculation
  let chance = acceptanceRate;

  // SAT adjustment
  if (student.satScore && school.sat_25th && school.sat_75th) {
    const satMid = (school.sat_25th + school.sat_75th) / 2;
    if (student.satScore >= school.sat_75th) {
      chance *= 1.3;
    } else if (student.satScore >= satMid) {
      chance *= 1.1;
    } else if (student.satScore < school.sat_25th) {
      chance *= 0.6;
    }
  }

  // GPA adjustment
  if (student.gpa && school.gpa_25 && school.gpa_75) {
    const gpaMid = (school.gpa_25 + school.gpa_75) / 2;
    if (student.gpa >= school.gpa_75) {
      chance *= 1.3;
    } else if (student.gpa >= gpaMid) {
      chance *= 1.1;
    } else if (student.gpa < school.gpa_25) {
      chance *= 0.6;
    }
  }

  chance = Math.min(95, chance);

  if (chance >= 85) return { category: 'safety', chance, reason: `Chance ${chance}% >= 85%` };
  if (chance >= 50) return { category: 'match', chance, reason: `Chance ${chance}% >= 50%` };
  return { category: 'reach', chance, reason: `Chance ${chance}% < 50%` };
}

// ============================================
// MAIN DEBUG FUNCTION
// ============================================
async function debugStanfordLive() {
  console.log('🔍 LIVE DEBUG: Stanford Matching for CA Student');
  console.log('═'.repeat(80));
  console.log('\n👤 STUDENT PROFILE:');
  console.log(JSON.stringify(STUDENT_PROFILE, null, 2));
  console.log('\n' + '═'.repeat(80));

  // ============================================
  // STEP 1: Fetch all schools (with pagination)
  // ============================================
  console.log('\n📦 STEP 1: Fetching all schools from database...');

  const allSchools = [];
  const BATCH_SIZE = 1000;
  let offset = 0;
  let hasMore = true;

  while (hasMore) {
    const { data, error } = await supabase
      .from('schools')
      .select('*')
      .order('name', { ascending: true })
      .range(offset, offset + BATCH_SIZE - 1);

    if (error) {
      console.error('❌ Error:', error);
      break;
    }

    if (!data || data.length === 0) {
      hasMore = false;
    } else {
      allSchools.push(...data);
      if (data.length < BATCH_SIZE) {
        hasMore = false;
      } else {
        offset += BATCH_SIZE;
      }
    }
  }

  console.log(`✅ Fetched ${allSchools.length} total schools`);

  // Check if Stanford is in the dataset
  const stanfordInDB = allSchools.find(s => s.name.toLowerCase().includes('stanford'));
  if (!stanfordInDB) {
    console.error('\n❌ CRITICAL: Stanford NOT found in fetched schools!');
    console.error('   This means pagination failed or Stanford is missing from DB');
    return;
  }
  console.log(`✅ Stanford found in dataset: "${stanfordInDB.name}"`);

  // ============================================
  // STEP 2: Seminary Filter
  // ============================================
  console.log('\n' + '═'.repeat(80));
  console.log('📋 STEP 2: Seminary Filter');
  console.log(`   Student major: ${STUDENT_PROFILE.major[0]}`);

  const afterSeminaryFilter = filterIrrelevantSchools(allSchools, STUDENT_PROFILE);
  console.log(`   Before: ${allSchools.length} schools`);
  console.log(`   After: ${afterSeminaryFilter.length} schools`);
  console.log(`   Filtered: ${allSchools.length - afterSeminaryFilter.length} schools`);

  const stanfordAfterSeminary = afterSeminaryFilter.find(s => s.name.toLowerCase().includes('stanford'));
  if (!stanfordAfterSeminary) {
    console.error('\n❌ FAIL: Stanford filtered out by seminary filter!');
    console.error('   This should NOT happen - Stanford is not a seminary');
    return;
  }
  console.log(`✅ Stanford survived seminary filter`);

  // ============================================
  // STEP 3: Program Fit Filter (with Elite Bypass)
  // ============================================
  console.log('\n' + '═'.repeat(80));
  console.log('📊 STEP 3: Program Fit Filter + Elite Bypass');

  const BASE_THRESHOLD = 2;
  const FULL_THRESHOLD = 5;

  const afterProgramFit = afterSeminaryFilter.filter(school => {
    if (!STUDENT_PROFILE.major) {
      return true;
    }

    // ELITE SCHOOL BYPASS
    const acceptanceRate = school.acceptance_rate || school.acceptanceRate;
    const normalizedRate = acceptanceRate > 1 ? acceptanceRate / 100 : acceptanceRate;
    const isEliteSchool = normalizedRate && normalizedRate < 0.15;

    if (school.name.toLowerCase().includes('stanford')) {
      console.log(`\n   🎯 CHECKING STANFORD:`);
      console.log(`      Acceptance rate: ${acceptanceRate}`);
      console.log(`      Normalized rate: ${normalizedRate}`);
      console.log(`      Is elite (< 15%): ${isEliteSchool ? '✅ YES' : '❌ NO'}`);
    }

    if (isEliteSchool) {
      if (school.name.toLowerCase().includes('stanford')) {
        console.log(`      ✅ ELITE BYPASS TRIGGERED - Stanford will pass filter`);
      }
      return true;
    }

    const programFit = calculateProgramFit(STUDENT_PROFILE, school);
    const hasCareerData = school.careerOutcomes?.medianStartingSalary;
    const adaptiveThreshold = hasCareerData ? FULL_THRESHOLD : BASE_THRESHOLD;
    const isRelevant = programFit >= adaptiveThreshold;

    if (school.name.toLowerCase().includes('stanford')) {
      console.log(`      Program fit: ${programFit}`);
      console.log(`      Threshold: ${adaptiveThreshold}`);
      console.log(`      Result: ${isRelevant ? '✅ PASS' : '❌ FAIL'}`);
    }

    return isRelevant;
  });

  console.log(`\n   Before: ${afterSeminaryFilter.length} schools`);
  console.log(`   After: ${afterProgramFit.length} schools`);
  console.log(`   Filtered: ${afterSeminaryFilter.length - afterProgramFit.length} schools`);

  const stanfordAfterProgramFit = afterProgramFit.find(s => s.name.toLowerCase().includes('stanford'));
  if (!stanfordAfterProgramFit) {
    console.error('\n❌ FAIL: Stanford filtered out by program fit filter!');
    console.error('   This is the problem! Elite bypass should have saved it.');

    // Debug why elite bypass didn't work
    const stanford = stanfordInDB;
    const acceptanceRate = stanford.acceptance_rate || stanford.acceptanceRate;
    const normalizedRate = acceptanceRate > 1 ? acceptanceRate / 100 : acceptanceRate;

    console.error('\n   🔍 DEBUG INFO:');
    console.error(`      Stanford acceptance_rate field: ${stanford.acceptance_rate}`);
    console.error(`      Stanford acceptanceRate field: ${stanford.acceptanceRate}`);
    console.error(`      Normalized: ${normalizedRate}`);
    console.error(`      Is < 0.15? ${normalizedRate < 0.15}`);

    return;
  }
  console.log(`✅ Stanford survived program fit filter`);

  // ============================================
  // STEP 4: Classification
  // ============================================
  console.log('\n' + '═'.repeat(80));
  console.log('🎯 STEP 4: Classification');

  const classification = classifySchool(STUDENT_PROFILE, stanfordAfterProgramFit);

  console.log(`\n   School: ${stanfordAfterProgramFit.name}`);
  console.log(`   Category: ${classification.category.toUpperCase()}`);
  console.log(`   Admission Chance: ${classification.chance}%`);
  console.log(`   Reason: ${classification.reason}`);

  // ============================================
  // FINAL VERDICT
  // ============================================
  console.log('\n' + '═'.repeat(80));
  console.log('🎉 FINAL VERDICT:');
  console.log('═'.repeat(80));

  if (classification.category === 'reach') {
    console.log('\n✅ SUCCESS: Stanford should appear in REACH schools');
    console.log('\n📍 Stanford Details:');
    console.log(`   Name: ${stanfordAfterProgramFit.name}`);
    console.log(`   State: ${stanfordAfterProgramFit.state_code}`);
    console.log(`   Acceptance: ${stanfordAfterProgramFit.acceptance_rate}%`);
    console.log(`   SAT: ${stanfordAfterProgramFit.sat_25th}-${stanfordAfterProgramFit.sat_75th}`);
    console.log(`   GPA: ${stanfordAfterProgramFit.gpa_25 || 'N/A'}-${stanfordAfterProgramFit.gpa_75 || 'N/A'}`);
  } else {
    console.log('\n❌ UNEXPECTED: Stanford NOT classified as reach');
    console.log(`   Got: ${classification.category}`);
  }

  console.log('\n' + '═'.repeat(80));
  console.log('\n🔍 IF STANFORD STILL DOESN\'T SHOW IN UI:');
  console.log('   1. Check if Stanford is already in Applications (filtered out)');
  console.log('   2. Check browser console for JavaScript errors');
  console.log('   3. Check "Show More" button in Reach section');
  console.log('   4. Clear localStorage and retry profile setup');
  console.log('   5. Check ResultsPage state filter (all/home/out-of-state)');
  console.log('\n');
}

debugStanfordLive().catch(error => {
  console.error('\n💥 FATAL ERROR:', error);
  process.exit(1);
});
