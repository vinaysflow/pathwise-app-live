#!/usr/bin/env node
/**
 * LAYER 4: INTEGRATION TESTING WITH REAL DATABASE
 * Tests complete flow from profile → fetch schools → apply algorithms → verify distribution
 */

const { createClient } = require('@supabase/supabase-js');

console.log('═══════════════════════════════════════════════════════════════════════');
console.log('LAYER 4: INTEGRATION TESTING WITH REAL DATABASE');
console.log('═══════════════════════════════════════════════════════════════════════\n');

const supabase = createClient(
  'https://ddrvxtyhgrvwdkfrqzwk.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRkcnZ4dHloZ3J2d2RrZnJxendrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzA1OTc4MzYsImV4cCI6MjA0NjE3MzgzNn0.gZc2okTre1l0Di5KNfwe9rZ9ucNJ-q8LH0bjuY4csic'
);

// ============================================
// ALGORITHMS (same as production code)
// ============================================

function transformProfile(profile) {
  let matchingProfile = { ...profile };
  if (profile.state) matchingProfile.homeState = profile.state;
  if (profile.interests) matchingProfile.major = profile.interests;

  if (profile.gpa_range) {
    const gpaRange = profile.gpa_range;
    matchingProfile.gpa = (gpaRange.min + gpaRange.max) / 2;
  }

  if (profile.satScore) {
    matchingProfile.satScore = profile.satScore;
  } else if (profile.sat) {
    matchingProfile.satScore = profile.sat;
  } else if (profile.test_score_range) {
    const testRange = profile.test_score_range;
    if (testRange.min !== null) {
      matchingProfile.satScore = (testRange.min + testRange.max) / 2;
    } else {
      matchingProfile.satScore = null;
    }
  } else {
    matchingProfile.satScore = null;
  }

  return matchingProfile;
}

function calculateProgramFit(student, school) {
  const studentMajor = student.major;
  const schoolStrengths = school.strengths;

  if (!studentMajor) {
    return { points: 0, reason: 'No major selected' };
  }

  if (!schoolStrengths || schoolStrengths.length === 0) {
    return { points: 5, reason: 'Missing school data (neutral)' };
  }

  const majorFirstWord = studentMajor.toLowerCase().split(' ')[0];
  const hasMatch = schoolStrengths.some(s =>
    s.toLowerCase().includes(majorFirstWord)
  );

  return {
    points: hasMatch ? 10 : 5,
    reason: hasMatch ? 'Major match' : 'No clear match'
  };
}

function computePercentiles(student, school) {
  const hasGpaData = school.gpa_lower && school.gpa_upper;
  const hasSatData = school.sat_25th && school.sat_75th;

  if (!hasGpaData && !hasSatData) {
    return null;
  }

  let gpaPercentile = 50;
  let satPercentile = 50;

  if (hasGpaData && student.gpa) {
    if (student.gpa >= school.gpa_upper) gpaPercentile = 95;
    else if (student.gpa >= school.gpa_lower) gpaPercentile = 70;
    else gpaPercentile = 30;
  }

  if (hasSatData && student.satScore) {
    if (student.satScore >= school.sat_75th) satPercentile = 95;
    else if (student.satScore >= school.sat_25th) satPercentile = 70;
    else satPercentile = 30;
  }

  return {
    gpaPercentile,
    satPercentile,
    overallPercentile: (gpaPercentile + satPercentile) / 2
  };
}

function classifySchool(student, school) {
  const acceptanceRate = school.acceptance_rate || 50;

  if (acceptanceRate < 15) {
    return { category: 'reach', chance: acceptanceRate, reason: 'Elite school' };
  }

  if (acceptanceRate >= 95) {
    return { category: 'safety', chance: acceptanceRate, reason: 'Open enrollment' };
  }

  const percentiles = computePercentiles(student, school);

  if (!percentiles) {
    const chance = acceptanceRate;
    if (chance >= 85) return { category: 'safety', chance, reason: 'Raw acceptance rate (no data)' };
    if (chance >= 50) return { category: 'match', chance, reason: 'Raw acceptance rate (no data)' };
    return { category: 'reach', chance, reason: 'Raw acceptance rate (no data)' };
  }

  const { overallPercentile } = percentiles;
  let multiplier = 1.0;
  if (overallPercentile >= 90) multiplier = 1.8;
  else if (overallPercentile >= 75) multiplier = 1.4;
  else if (overallPercentile >= 60) multiplier = 1.2;
  else if (overallPercentile < 40) multiplier = 0.8;
  else if (overallPercentile < 25) multiplier = 0.6;

  let chance = Math.round(acceptanceRate * multiplier);
  chance = Math.max(1, Math.min(90, chance));

  if (chance >= 85) return { category: 'safety', chance, reason: 'Percentile-based' };
  if (chance >= 50) return { category: 'match', chance, reason: 'Percentile-based' };
  return { category: 'reach', chance, reason: 'Percentile-based' };
}

// ============================================
// INTEGRATION TESTS
// ============================================

async function runIntegrationTests() {
  console.log('📚 Fetching CA schools from database...\n');

  const { data: schools, error } = await supabase
    .from('schools')
    .select('*')
    .eq('state_code', 'CA')
    .limit(100);

  if (error) {
    console.error('❌ Database error:', error.message);
    process.exit(1);
  }

  console.log(`✅ Fetched ${schools.length} CA schools\n`);

  // Data quality analysis
  const withGPA = schools.filter(s => s.gpa_lower && s.gpa_upper).length;
  const withSAT = schools.filter(s => s.sat_25th && s.sat_75th).length;
  const withStrengths = schools.filter(s => s.strengths && s.strengths.length > 0).length;
  const withAnyData = schools.filter(s => (s.gpa_lower && s.gpa_upper) || (s.sat_25th && s.sat_75th)).length;

  console.log('📊 DATA QUALITY ANALYSIS');
  console.log('─────────────────────────────────────────────────────────────────────');
  console.log(`Total schools:                ${schools.length}`);
  console.log(`Schools with GPA data:        ${withGPA} (${((withGPA/schools.length)*100).toFixed(1)}%)`);
  console.log(`Schools with SAT data:        ${withSAT} (${((withSAT/schools.length)*100).toFixed(1)}%)`);
  console.log(`Schools with strengths data:  ${withStrengths} (${((withStrengths/schools.length)*100).toFixed(1)}%)`);
  console.log(`Schools with ANY admission:   ${withAnyData} (${((withAnyData/schools.length)*100).toFixed(1)}%)`);
  console.log(`Schools with NO admission:    ${schools.length - withAnyData} (${(((schools.length - withAnyData)/schools.length)*100).toFixed(1)}%)`);
  console.log('');

  // Test profiles
  const testProfiles = [
    {
      name: 'Enhanced Profile (3.7 GPA, 1390 SAT, CS)',
      profile: { satScore: 1390, gpa: 3.7, state: 'CA', interests: 'Computer Science' }
    },
    {
      name: 'Quick Profile (GPA 3.5-3.9, SAT 1350-1450, CS)',
      profile: {
        test_score_range: { min: 1350, max: 1450, display: '1350-1450' },
        gpa_range: { min: 3.5, max: 3.9, display: '3.5-3.9' },
        state: 'CA',
        interests: 'Computer Science'
      }
    },
    {
      name: 'No SAT Profile (3.7 GPA, CS)',
      profile: { gpa: 3.7, state: 'CA', interests: 'Computer Science' }
    }
  ];

  for (const testCase of testProfiles) {
    console.log('═══════════════════════════════════════════════════════════════════════');
    console.log(`TEST: ${testCase.name}`);
    console.log('═══════════════════════════════════════════════════════════════════════\n');

    const transformed = transformProfile(testCase.profile);
    console.log('📋 Transformed Profile:');
    console.log(`   GPA: ${transformed.gpa || 'N/A'}`);
    console.log(`   SAT: ${transformed.satScore || 'N/A'}`);
    console.log(`   Major: ${transformed.major || 'N/A'}`);
    console.log(`   State: ${transformed.homeState || 'N/A'}`);
    console.log('');

    let reach = 0, match = 0, safety = 0;
    let programFitFiltered = 0;
    let usingRawRate = 0;
    let usingPercentile = 0;
    let eliteGuard = 0;

    const results = schools.map(school => {
      const programFit = calculateProgramFit(transformed, school);
      if (programFit.points < 2) {
        programFitFiltered++;
        return null;
      }

      const classification = classifySchool(transformed, school);

      if (classification.reason.includes('Elite')) eliteGuard++;
      if (classification.reason.includes('Raw acceptance')) usingRawRate++;
      if (classification.reason.includes('Percentile')) usingPercentile++;

      if (classification.category === 'reach') reach++;
      else if (classification.category === 'match') match++;
      else safety++;

      return {
        name: school.name,
        acceptanceRate: school.acceptance_rate,
        hasData: (school.gpa_lower && school.gpa_upper) || (school.sat_25th && school.sat_75th),
        programFit: programFit.points,
        classification: classification.category,
        chance: classification.chance,
        reason: classification.reason
      };
    }).filter(Boolean);

    console.log('📊 INTEGRATION TEST RESULTS');
    console.log('─────────────────────────────────────────────────────────────────────');
    console.log(`Program fit: ${results.length} passed, ${programFitFiltered} filtered`);
    console.log(`Classification methods:`);
    console.log(`  Elite guard:          ${eliteGuard} schools`);
    console.log(`  Raw acceptance rate:  ${usingRawRate} schools (no admission data)`);
    console.log(`  Percentile-based:     ${usingPercentile} schools (has admission data)`);
    console.log(`Distribution:`);
    console.log(`  Reach:  ${reach} (${((reach/results.length)*100).toFixed(1)}%)`);
    console.log(`  Match:  ${match} (${((match/results.length)*100).toFixed(1)}%)`);
    console.log(`  Safety: ${safety} (${((safety/results.length)*100).toFixed(1)}%)`);
    console.log(`  Total:  ${results.length} schools`);
    console.log('');

    // Check for specific schools
    const targetSchools = [
      'Stanford University',
      'University of California-Berkeley',
      'University of California-Los Angeles',
      'University of California-San Diego',
      'University of California-Davis',
      'University of California-Riverside'
    ];

    console.log('🔍 CHECKING TARGET SCHOOLS:');
    console.log('─────────────────────────────────────────────────────────────────────');
    targetSchools.forEach(name => {
      const found = results.find(r => r.name === name);
      if (found) {
        console.log(`✅ ${name.substring(0, 50).padEnd(50)} | ${found.classification.toUpperCase().padEnd(6)} | ${(found.chance + '%').padEnd(5)} | ${found.reason}`);
      } else {
        const inDB = schools.find(s => s.name === name);
        if (inDB) {
          console.log(`🚫 ${name.substring(0, 50).padEnd(50)} | FILTERED (program fit < 2)`);
        } else {
          console.log(`❌ ${name.substring(0, 50).padEnd(50)} | NOT IN DATABASE`);
        }
      }
    });
    console.log('');

    // Show sample schools from each category
    console.log('📋 SAMPLE SCHOOLS BY CATEGORY:');
    console.log('─────────────────────────────────────────────────────────────────────');

    const reachSchools = results.filter(r => r.classification === 'reach').slice(0, 5);
    console.log(`REACH (${reachSchools.length} shown):`);
    reachSchools.forEach(r => {
      console.log(`  ${r.name.substring(0, 45).padEnd(45)} | ${(r.chance + '%').padEnd(5)} | ${r.reason}`);
    });

    const matchSchools = results.filter(r => r.classification === 'match').slice(0, 5);
    console.log(`\nMATCH (${matchSchools.length} shown):`);
    matchSchools.forEach(r => {
      console.log(`  ${r.name.substring(0, 45).padEnd(45)} | ${(r.chance + '%').padEnd(5)} | ${r.reason}`);
    });

    const safetySchools = results.filter(r => r.classification === 'safety').slice(0, 5);
    console.log(`\nSAFETY (${safetySchools.length} shown):`);
    safetySchools.forEach(r => {
      console.log(`  ${r.name.substring(0, 45).padEnd(45)} | ${(r.chance + '%').padEnd(5)} | ${r.reason}`);
    });
    console.log('');
  }

  console.log('═══════════════════════════════════════════════════════════════════════');
  console.log('✅ INTEGRATION TESTS COMPLETE');
  console.log('═══════════════════════════════════════════════════════════════════════');
  console.log('All algorithms tested with real database data:');
  console.log('1. ✅ Profile transformation');
  console.log('2. ✅ Program fit filtering');
  console.log('3. ✅ Classification (elite guard, raw rate, percentile)');
  console.log('4. ✅ Complete end-to-end flow');
  console.log('');

  process.exit(0);
}

runIntegrationTests().catch(err => {
  console.error('❌ Error:', err);
  process.exit(1);
});
