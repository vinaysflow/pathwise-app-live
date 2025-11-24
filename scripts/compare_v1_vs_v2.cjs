#!/usr/bin/env node

/**
 * V1 vs V2 Algorithm Comparison Test
 *
 * Runs both algorithms side-by-side and compares:
 * - Number of schools shown
 * - Reach/match/safety distribution
 * - Specific school scoring differences
 * - Performance metrics
 *
 * This validates that V2 fixes the "only safety schools" bug
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

// Import algorithm modules
const { calculateProgramFit: calculateProgramFitV1 } = require('../src/services/matching/scorers/programFit.ts');
const { calculateProgramFitV2 } = require('../src/services/matching/scorers/programFit.v2.ts');
const { classifySchool } = require('../src/services/classification/classifySchool.ts');

// Supabase client
const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

// Test profiles representing different student types
const TEST_PROFILES = [
  {
    name: 'High Achiever (Top 10%)',
    profile: {
      gpa: 3.9,
      satScore: 1500,
      major: 'Computer Science',
      homeState: 'CA'
    }
  },
  {
    name: 'Above Average (Top 25%)',
    profile: {
      gpa: 3.7,
      satScore: 1350,
      major: 'Biology',
      homeState: 'NY'
    }
  },
  {
    name: 'Average (50th percentile)',
    profile: {
      gpa: 3.5,
      satScore: 1200,
      major: 'Business',
      homeState: 'TX'
    }
  },
  {
    name: 'Below Average (25th percentile)',
    profile: {
      gpa: 3.0,
      satScore: 1050,
      major: 'Psychology',
      homeState: 'FL'
    }
  },
  {
    name: 'Missing Test Scores',
    profile: {
      gpa: 3.5,
      satScore: null,
      major: 'Engineering',
      homeState: 'CA'
    }
  }
];

/**
 * Fetch schools from database
 */
async function fetchSchools() {
  console.log('📊 Fetching schools from database...');

  const { data, error } = await supabase
    .from('schools')
    .select('*')
    .limit(1000); // Test with first 1000 schools

  if (error) {
    throw new Error(`Failed to fetch schools: ${error.message}`);
  }

  console.log(`✅ Fetched ${data.length} schools\n`);
  return data;
}

/**
 * Run V1 algorithm and get stats
 */
function runV1Algorithm(profile, schools) {
  const startTime = performance.now();

  // Filter by program fit (V1 logic)
  const BASE_THRESHOLD = 2;
  const FULL_THRESHOLD = 5;

  const relevantSchools = schools.filter(school => {
    if (!profile.major) return true;

    const programFit = calculateProgramFitV1(profile, school);
    const hasCareerData = school.careerOutcomes?.medianStartingSalary;
    const threshold = hasCareerData ? FULL_THRESHOLD : BASE_THRESHOLD;

    return programFit >= threshold;
  });

  // Classify schools
  const classified = relevantSchools.map(school => {
    const classification = classifySchool(profile, school);
    return {
      ...school,
      category: classification.category,
      programFit: calculateProgramFitV1(profile, school),
    };
  });

  // Group by category
  const reach = classified.filter(s => s.category === 'reach');
  const match = classified.filter(s => s.category === 'match' || s.category === 'target');
  const safety = classified.filter(s => s.category === 'safety');

  const endTime = performance.now();

  return {
    version: 'V1',
    total: classified.length,
    reach: reach.length,
    match: match.length,
    safety: safety.length,
    filtered: schools.length - relevantSchools.length,
    executionTime: (endTime - startTime).toFixed(2),
    schools: { reach, match, safety }
  };
}

/**
 * Run V2 algorithm and get stats
 */
function runV2Algorithm(profile, schools) {
  const startTime = performance.now();

  // V2: Use shouldShow from algorithm (INCLUDE by default)
  const results = schools.map(school => {
    const v2Result = calculateProgramFitV2(profile, school);
    return {
      school,
      v2Result
    };
  });

  // Filter by shouldShow (V2's relevance logic)
  const relevantSchools = results
    .filter(r => r.v2Result.shouldShow)
    .map(r => ({
      ...r.school,
      programFit: r.v2Result.score,
      confidence: r.v2Result.confidence,
      reason: r.v2Result.reason
    }));

  // Classify schools
  const classified = relevantSchools.map(school => {
    const classification = classifySchool(profile, school);
    return {
      ...school,
      category: classification.category,
    };
  });

  // Group by category
  const reach = classified.filter(s => s.category === 'reach');
  const match = classified.filter(s => s.category === 'match' || s.category === 'target');
  const safety = classified.filter(s => s.category === 'safety');

  const endTime = performance.now();

  return {
    version: 'V2',
    total: classified.length,
    reach: reach.length,
    match: match.length,
    safety: safety.length,
    filtered: schools.length - relevantSchools.length,
    executionTime: (endTime - startTime).toFixed(2),
    schools: { reach, match, safety }
  };
}

/**
 * Compare two results and print diff
 */
function compareResults(v1Result, v2Result, profileName) {
  console.log(`\n${'='.repeat(80)}`);
  console.log(`📊 COMPARISON: ${profileName}`);
  console.log('='.repeat(80));

  console.log('\n📈 COVERAGE METRICS:');
  console.log('─'.repeat(80));
  console.log(`                    V1 (OLD)              V2 (NEW)              DIFFERENCE`);
  console.log('─'.repeat(80));
  console.log(`Total Schools:      ${v1Result.total.toString().padEnd(20)} ${v2Result.total.toString().padEnd(20)} ${(v2Result.total - v1Result.total > 0 ? '+' : '')}${v2Result.total - v1Result.total}`);
  console.log(`Reach Schools:      ${v1Result.reach.toString().padEnd(20)} ${v2Result.reach.toString().padEnd(20)} ${(v2Result.reach - v1Result.reach > 0 ? '+' : '')}${v2Result.reach - v1Result.reach}`);
  console.log(`Match Schools:      ${v1Result.match.toString().padEnd(20)} ${v2Result.match.toString().padEnd(20)} ${(v2Result.match - v1Result.match > 0 ? '+' : '')}${v2Result.match - v1Result.match}`);
  console.log(`Safety Schools:     ${v1Result.safety.toString().padEnd(20)} ${v2Result.safety.toString().padEnd(20)} ${(v2Result.safety - v1Result.safety > 0 ? '+' : '')}${v2Result.safety - v1Result.safety}`);
  console.log(`Filtered Out:       ${v1Result.filtered.toString().padEnd(20)} ${v2Result.filtered.toString().padEnd(20)} ${(v2Result.filtered - v1Result.filtered > 0 ? '+' : '')}${v2Result.filtered - v1Result.filtered}`);

  console.log('\n⚡ PERFORMANCE:');
  console.log('─'.repeat(80));
  console.log(`Execution Time:     ${v1Result.executionTime}ms${' '.repeat(13)} ${v2Result.executionTime}ms`);

  // Calculate percentages
  const v1Percent = {
    reach: v1Result.total > 0 ? ((v1Result.reach / v1Result.total) * 100).toFixed(1) : 0,
    match: v1Result.total > 0 ? ((v1Result.match / v1Result.total) * 100).toFixed(1) : 0,
    safety: v1Result.total > 0 ? ((v1Result.safety / v1Result.total) * 100).toFixed(1) : 0,
  };

  const v2Percent = {
    reach: v2Result.total > 0 ? ((v2Result.reach / v2Result.total) * 100).toFixed(1) : 0,
    match: v2Result.total > 0 ? ((v2Result.match / v2Result.total) * 100).toFixed(1) : 0,
    safety: v2Result.total > 0 ? ((v2Result.safety / v2Result.total) * 100).toFixed(1) : 0,
  };

  console.log('\n📊 DISTRIBUTION:');
  console.log('─'.repeat(80));
  console.log(`Reach %:            ${v1Percent.reach}%${' '.repeat(18)} ${v2Percent.reach}%`);
  console.log(`Match %:            ${v1Percent.match}%${' '.repeat(18)} ${v2Percent.match}%`);
  console.log(`Safety %:           ${v1Percent.safety}%${' '.repeat(18)} ${v2Percent.safety}%`);

  // Detect "only safety schools" bug
  console.log('\n🐛 BUG DETECTION:');
  console.log('─'.repeat(80));

  const v1OnlySafety = v1Result.reach === 0 && v1Result.match === 0 && v1Result.safety > 0;
  const v2OnlySafety = v2Result.reach === 0 && v2Result.match === 0 && v2Result.safety > 0;

  if (v1OnlySafety) {
    console.log('❌ V1: "Only Safety Schools" BUG DETECTED');
  } else {
    console.log('✅ V1: Healthy distribution');
  }

  if (v2OnlySafety) {
    console.log('❌ V2: "Only Safety Schools" BUG DETECTED');
  } else {
    console.log('✅ V2: Healthy distribution');
  }

  // Improvement metrics
  console.log('\n✨ IMPROVEMENTS:');
  console.log('─'.repeat(80));

  const coverageImprovement = v1Result.total > 0
    ? (((v2Result.total - v1Result.total) / v1Result.total) * 100).toFixed(1)
    : 'N/A';

  console.log(`Coverage Change:    ${coverageImprovement}%`);

  if (v1OnlySafety && !v2OnlySafety) {
    console.log('🎉 V2 FIXES "Only Safety Schools" BUG!');
  }

  // Sample schools
  if (v2Result.reach.length > 0 && v1Result.reach.length === 0) {
    console.log('\n📍 SAMPLE REACH SCHOOLS (V2 only):');
    console.log('─'.repeat(80));
    v2Result.schools.reach.slice(0, 5).forEach(school => {
      console.log(`  • ${school.name} (Fit: ${school.programFit}/20, Confidence: ${school.confidence})`);
    });
  }

  if (v2Result.match.length > 0 && v1Result.match.length === 0) {
    console.log('\n📍 SAMPLE MATCH SCHOOLS (V2 only):');
    console.log('─'.repeat(80));
    v2Result.schools.match.slice(0, 5).forEach(school => {
      console.log(`  • ${school.name} (Fit: ${school.programFit}/20, Confidence: ${school.confidence})`);
    });
  }
}

/**
 * Main comparison runner
 */
async function runComparison() {
  try {
    console.log('\n🔬 V1 vs V2 ALGORITHM COMPARISON TEST');
    console.log('='.repeat(80));
    console.log('Comparing old (V1) vs new (V2) programFit algorithms');
    console.log('Testing with 5 different student profiles\n');

    // Fetch schools
    const schools = await fetchSchools();

    // Run comparison for each test profile
    for (const { name, profile } of TEST_PROFILES) {
      const v1Result = runV1Algorithm(profile, schools);
      const v2Result = runV2Algorithm(profile, schools);

      compareResults(v1Result, v2Result, name);
    }

    // Summary
    console.log(`\n${'='.repeat(80)}`);
    console.log('✅ COMPARISON COMPLETE');
    console.log('='.repeat(80));
    console.log('\nKey Findings:');
    console.log('1. V1 "Only Safety Schools" bug status across profiles');
    console.log('2. V2 coverage improvements');
    console.log('3. Performance comparison');
    console.log('4. Distribution health\n');

  } catch (error) {
    console.error('❌ Comparison failed:', error);
    process.exit(1);
  }
}

// Run comparison
runComparison();
