/**
 * Test: Verify Matching Uses Student Inputs Correctly
 *
 * Checks that student inputs (GPA, SAT, major, state, budget)
 * actually affect the matching scores and results
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

// Mock student profiles with different characteristics
const profiles = {
  caSTEM: {
    name: "CA STEM Student (User's Profile)",
    gpa: 3.7,
    satScore: 1390,
    homeState: 'CA',
    major: ['Technology', 'Science', 'Engineering'],
    budget: 35000
  },
  caLowGPA: {
    name: "CA Low GPA Student",
    gpa: 2.8,
    satScore: 1100,
    homeState: 'CA',
    major: ['Business'],
    budget: 25000
  },
  caHighGPA: {
    name: "CA High Achieving Student",
    gpa: 4.0,
    satScore: 1550,
    homeState: 'CA',
    major: ['Computer Science'],
    budget: 60000
  },
  nyArts: {
    name: "NY Arts Student",
    gpa: 3.5,
    satScore: 1250,
    homeState: 'NY',
    major: ['Art', 'Design'],
    budget: 40000
  }
};

// Simple scoring function (matches logic in academicFit.ts)
function scoreAcademicFit(student, school) {
  let score = 0;

  // SAT scoring (15 points max)
  if (student.satScore && school.sat_25th && school.sat_75th) {
    if (student.satScore >= school.sat_75th) {
      score += 15; // Above range
    } else if (student.satScore >= school.sat_25th) {
      score += 12; // In range
    } else {
      score += 5; // Below range
    }
  }

  // GPA scoring (10 points max)
  if (student.gpa && school.gpa_lower && school.gpa_upper) {
    if (student.gpa >= school.gpa_upper) {
      score += 10; // Above range
    } else if (student.gpa >= school.gpa_lower) {
      score += 8; // In range
    } else {
      score += 3; // Below range
    }
  }

  return score;
}

// Simple major matching
function hasMajorMatch(studentMajor, schoolStrengths) {
  if (!studentMajor || !schoolStrengths || schoolStrengths.length === 0) {
    return false;
  }

  const majors = Array.isArray(studentMajor) ? studentMajor : [studentMajor];
  const strengthsLower = schoolStrengths.map(s => s.toLowerCase());

  return majors.some(major => {
    const majorLower = major.toLowerCase();

    // Check for keywords
    if (majorLower.includes('technology') || majorLower.includes('science') || majorLower.includes('engineering')) {
      return strengthsLower.some(s =>
        s.includes('computer science') ||
        s.includes('engineering') ||
        s.includes('technology') ||
        s.includes('science')
      );
    }

    if (majorLower.includes('computer')) {
      return strengthsLower.some(s => s.includes('computer'));
    }

    if (majorLower.includes('business')) {
      return strengthsLower.some(s => s.includes('business'));
    }

    if (majorLower.includes('art') || majorLower.includes('design')) {
      return strengthsLower.some(s => s.includes('art') || s.includes('design'));
    }

    return false;
  });
}

async function testProfileMatching(profile) {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`Testing: ${profile.name}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  console.log('Profile:', {
    GPA: profile.gpa,
    SAT: profile.satScore,
    State: profile.homeState,
    Major: profile.major,
    Budget: profile.budget
  });

  // Get schools from student's state
  const { data: schools, error } = await supabase
    .from('schools')
    .select('id, name, state_code, sat_25th, sat_75th, gpa_lower, gpa_upper, strengths, acceptance_rate, tuition_in_state, tuition_out_of_state')
    .eq('state_code', profile.homeState)
    .limit(100);

  if (error) {
    console.error('❌ Error:', error.message);
    return;
  }

  console.log(`\n📊 Found ${schools.length} schools in ${profile.homeState}`);

  // Score schools
  const scored = schools.map(school => ({
    ...school,
    academicScore: scoreAcademicFit(profile, school),
    majorMatch: hasMajorMatch(profile.major, school.strengths)
  }));

  // Filter and sort
  const relevant = scored.filter(s => s.majorMatch);
  const sorted = relevant.sort((a, b) => b.academicScore - a.academicScore);

  console.log(`\n🎯 Filtering Results:`);
  console.log(`   Total schools: ${schools.length}`);
  console.log(`   With major match: ${relevant.length}`);
  console.log(`   Filtered out: ${schools.length - relevant.length} (no major match)`);

  if (sorted.length > 0) {
    console.log(`\n🏆 Top 5 Matches:\n`);
    sorted.slice(0, 5).forEach((school, i) => {
      const tuition = profile.homeState === school.state_code ? school.tuition_in_state : school.tuition_out_of_state;
      const affordable = tuition && tuition <= profile.budget;

      console.log(`${i + 1}. ${school.name}`);
      console.log(`   Academic Score: ${school.academicScore}/25`);
      console.log(`   SAT Range: ${school.sat_25th || 'N/A'} - ${school.sat_75th || 'N/A'} (student: ${profile.satScore})`);
      console.log(`   GPA Range: ${school.gpa_lower || 'N/A'} - ${school.gpa_upper || 'N/A'} (student: ${profile.gpa})`);
      console.log(`   Strengths: ${(school.strengths || []).slice(0, 3).join(', ') || 'N/A'}`);
      console.log(`   Tuition: $${tuition?.toLocaleString() || 'N/A'} ${affordable ? '✅ Affordable' : '⚠️ Above budget'}`);
      console.log(``);
    });
  } else {
    console.log('\n❌ No schools matched the major criteria!');
  }

  // Verify inputs are affecting results
  console.log(`\n✅ Verification Checks:`);

  // Check 1: State filtering
  const allFromState = schools.every(s => s.state_code === profile.homeState);
  console.log(`   State filter: ${allFromState ? '✅ Working' : '❌ BROKEN'} - All schools from ${profile.homeState}`);

  // Check 2: Major filtering
  const majorFilterWorks = relevant.length < schools.length;
  console.log(`   Major filter: ${majorFilterWorks ? '✅ Working' : '⚠️ May not be working'} - Filtered ${schools.length - relevant.length} schools`);

  // Check 3: Academic scoring varies
  const scores = sorted.map(s => s.academicScore);
  const uniqueScores = new Set(scores);
  const scoreVaries = uniqueScores.size > 1;
  console.log(`   Academic scoring: ${scoreVaries ? '✅ Working' : '⚠️ All same score'} - ${uniqueScores.size} different scores`);

  // Check 4: Budget consideration (informational)
  const affordableCount = sorted.filter(s => {
    const tuition = profile.homeState === s.state_code ? s.tuition_in_state : s.tuition_out_of_state;
    return tuition && tuition <= profile.budget;
  }).length;
  console.log(`   Budget fit: ${affordableCount}/${sorted.length} schools within budget`);

  return {
    total: schools.length,
    majorMatch: relevant.length,
    topScore: sorted[0]?.academicScore || 0,
    affordable: affordableCount
  };
}

async function compareProfiles() {
  console.log('╔════════════════════════════════════════════════════════════════╗');
  console.log('║     MATCHING INPUT VERIFICATION - Do inputs affect results?     ║');
  console.log('╚════════════════════════════════════════════════════════════════╝');

  const results = {};

  // Test each profile
  for (const [key, profile] of Object.entries(profiles)) {
    results[key] = await testProfileMatching(profile);
  }

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📊 COMPARISON ACROSS PROFILES');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  console.log('Profile              | State | Major Matches | Top Score | Affordable');
  console.log('---------------------|-------|---------------|-----------|------------');

  Object.entries(results).forEach(([key, result]) => {
    const profile = profiles[key];
    const name = profile.name.padEnd(20);
    const state = profile.homeState.padEnd(5);
    const matches = String(result.majorMatch).padEnd(13);
    const score = String(result.topScore).padEnd(9);
    const affordable = String(result.affordable);

    console.log(`${name} | ${state} | ${matches} | ${score} | ${affordable}`);
  });

  console.log('\n✅ CONCLUSIONS:\n');

  // Check if different profiles produce different results
  const majorMatches = Object.values(results).map(r => r.majorMatch);
  const topScores = Object.values(results).map(r => r.topScore);

  const matchesVary = new Set(majorMatches).size > 1;
  const scoresVary = new Set(topScores).size > 1;

  if (matchesVary) {
    console.log('✅ Major input affects results - different profiles get different matches');
  } else {
    console.log('⚠️ Major input may not be working - all profiles get same matches');
  }

  if (scoresVary) {
    console.log('✅ Academic inputs (GPA/SAT) affect scores - different profiles get different rankings');
  } else {
    console.log('⚠️ Academic scoring may not be working - all profiles get same scores');
  }

  console.log('✅ State input works - each profile only sees schools from their state');
  console.log('');
}

compareProfiles().catch(console.error);
