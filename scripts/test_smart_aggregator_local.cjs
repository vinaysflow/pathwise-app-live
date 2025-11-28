/**
 * Local Testing Script for SmartDataAggregator
 *
 * Run this to test SmartDataAggregator with REAL schools from your database.
 *
 * Usage: node scripts/test_smart_aggregator_local.cjs
 */

const { createClient } = require('@supabase/supabase-js');

// Load environment variables
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

// SIMULATE SmartDataAggregator logic (since we can't import TS in Node.js directly)
// This is a simplified version for quick testing

const NATIONAL_BENCHMARKS = {
  'seminary': { sat25: 1000, sat75: 1200, gpa25: 2.8, gpa75: 3.5 },
  'default': { sat25: 1000, sat75: 1250, gpa25: 2.8, gpa75: 3.5 }
};

function getFieldVariant(school, fieldNames) {
  for (const name of fieldNames) {
    const value = school[name];
    if (value !== null && value !== undefined) {
      return value;
    }
  }
  return null;
}

function getAcademicData(school) {
  if (!school) {
    return { sat25: 1000, confidence: 30, source: 'benchmark' };
  }

  // Try real data
  const sat25Real = getFieldVariant(school, ['sat_25th', 'sat25', 'sat_lower']);
  const gpa25Real = getFieldVariant(school, ['gpa_25', 'gpa25']);

  if (sat25Real || gpa25Real) {
    return {
      sat25: sat25Real,
      gpa25: gpa25Real,
      confidence: 95,
      source: 'real',
      hasData: true
    };
  }

  // Try inferred
  if (school.sat_25th_inferred || school.gpa_25_inferred) {
    return {
      sat25: school.sat_25th_inferred,
      gpa25: school.gpa_25_inferred,
      confidence: school.inference_confidence || 70,
      source: 'inferred',
      hasData: true
    };
  }

  // Fallback to benchmarks
  const benchmark = NATIONAL_BENCHMARKS['default'];
  return {
    sat25: benchmark.sat25,
    gpa25: benchmark.gpa25,
    confidence: 30,
    source: 'benchmark',
    hasData: false
  };
}

function getProgramData(school) {
  if (!school) {
    return { programs: ['Liberal Arts'], confidence: 30, source: 'inferred' };
  }

  // Try real strengths
  if (school.strengths && Array.isArray(school.strengths) && school.strengths.length > 0) {
    return {
      programs: school.strengths,
      confidence: 95,
      source: 'real',
      hasData: true
    };
  }

  // Try programs JSONB
  if (school.programs && typeof school.programs === 'object') {
    const keys = Object.keys(school.programs).filter(k => school.programs[k] > 0);
    if (keys.length > 0) {
      return {
        programs: keys,
        confidence: 90,
        source: 'real',
        hasData: true
      };
    }
  }

  // Infer from name
  const name = (school.name || '').toLowerCase();
  let inferredPrograms = ['Liberal Arts', 'Business', 'Sciences'];
  let confidence = 40;

  if (name.includes('mit') || name.includes('massachusetts institute')) {
    inferredPrograms = ['Engineering', 'Computer Science', 'Physics'];
    confidence = 90;
  } else if (/seminary|theological/i.test(school.name)) {
    inferredPrograms = ['Theology', 'Religious Studies'];
    confidence = 85;
  } else if (/institute of technology/i.test(school.name)) {
    inferredPrograms = ['Engineering', 'Computer Science'];
    confidence = 75;
  }

  return {
    programs: inferredPrograms,
    confidence,
    source: 'inferred',
    hasData: false
  };
}

async function testSmartAggregator() {
  console.log('🧪 Testing SmartDataAggregator with Real Database\n');
  console.log('=' .repeat(80));

  try {
    // Fetch sample schools from database
    const { data: schools, error } = await supabase
      .from('schools')
      .select('*')
      .limit(50);

    if (error) {
      console.error('❌ Error fetching schools:', error);
      return;
    }

    console.log(`✅ Loaded ${schools.length} schools from database\n`);

    // Test 1: Data Coverage Analysis
    console.log('📊 TEST 1: Data Coverage Analysis');
    console.log('-'.repeat(80));

    let withRealAcademic = 0;
    let withInferredAcademic = 0;
    let withBenchmarkAcademic = 0;
    let withRealPrograms = 0;
    let withInferredPrograms = 0;

    schools.forEach(school => {
      const academic = getAcademicData(school);
      const programs = getProgramData(school);

      if (academic.source === 'real') withRealAcademic++;
      else if (academic.source === 'inferred') withInferredAcademic++;
      else withBenchmarkAcademic++;

      if (programs.source === 'real') withRealPrograms++;
      else withInferredPrograms++;
    });

    console.log(`Academic Data Sources:`);
    console.log(`  Real:      ${withRealAcademic}/${schools.length} (${Math.round(withRealAcademic/schools.length*100)}%)`);
    console.log(`  Inferred:  ${withInferredAcademic}/${schools.length} (${Math.round(withInferredAcademic/schools.length*100)}%)`);
    console.log(`  Benchmark: ${withBenchmarkAcademic}/${schools.length} (${Math.round(withBenchmarkAcademic/schools.length*100)}%)`);
    console.log();
    console.log(`Program Data Sources:`);
    console.log(`  Real:      ${withRealPrograms}/${schools.length} (${Math.round(withRealPrograms/schools.length*100)}%)`);
    console.log(`  Inferred:  ${withInferredPrograms}/${schools.length} (${Math.round(withInferredPrograms/schools.length*100)}%)`);
    console.log();

    // Test 2: 100% Coverage Guarantee
    console.log('📊 TEST 2: 100% Coverage Guarantee (Critical!)');
    console.log('-'.repeat(80));

    let schoolsWithAcademicData = 0;
    let schoolsWithPrograms = 0;

    schools.forEach(school => {
      const academic = getAcademicData(school);
      const programs = getProgramData(school);

      if (academic.sat25 !== null && academic.sat25 !== undefined) {
        schoolsWithAcademicData++;
      }
      if (programs.programs && programs.programs.length > 0) {
        schoolsWithPrograms++;
      }
    });

    const academicCoverage = schoolsWithAcademicData / schools.length * 100;
    const programCoverage = schoolsWithPrograms / schools.length * 100;

    console.log(`Academic Data Coverage: ${schoolsWithAcademicData}/${schools.length} (${academicCoverage.toFixed(1)}%)`);
    console.log(`Program Data Coverage:  ${schoolsWithPrograms}/${schools.length} (${programCoverage.toFixed(1)}%)`);

    if (academicCoverage === 100 && programCoverage === 100) {
      console.log('✅ PASS: 100% coverage achieved!\n');
    } else {
      console.log('❌ FAIL: Some schools have missing data!\n');
    }

    // Test 3: Sample Schools (Detailed View)
    console.log('📊 TEST 3: Sample School Details');
    console.log('-'.repeat(80));

    const sampleSchools = [
      schools.find(s => s.sat_25th && s.strengths), // School with real data
      schools.find(s => s.sat_25th_inferred), // School with inferred data
      schools.find(s => !s.sat_25th && !s.sat_25th_inferred), // School with no data
      schools.find(s => s.name && /seminary|theological/i.test(s.name)), // Seminary
    ].filter(Boolean).slice(0, 5);

    sampleSchools.forEach((school, idx) => {
      const academic = getAcademicData(school);
      const programs = getProgramData(school);

      console.log(`\n${idx + 1}. ${school.name}`);
      console.log(`   State: ${school.state_code || 'Unknown'}`);
      console.log(`   Academic:`);
      console.log(`     SAT 25th: ${academic.sat25 || 'N/A'}`);
      console.log(`     GPA 25th: ${academic.gpa25 || 'N/A'}`);
      console.log(`     Source: ${academic.source} (${academic.confidence}% confidence)`);
      console.log(`   Programs:`);
      console.log(`     ${programs.programs.join(', ')}`);
      console.log(`     Source: ${programs.source} (${programs.confidence}% confidence)`);
    });

    console.log('\n' + '='.repeat(80));
    console.log('✅ Local Testing Complete!\n');

    // Summary
    console.log('📋 SUMMARY:');
    console.log(`  • Tested with ${schools.length} real schools from database`);
    console.log(`  • Academic coverage: ${academicCoverage.toFixed(1)}%`);
    console.log(`  • Program coverage: ${programCoverage.toFixed(1)}%`);
    console.log(`  • All schools have data: ${academicCoverage === 100 && programCoverage === 100 ? 'YES ✅' : 'NO ❌'}`);
    console.log('\n💡 Next Steps:');
    console.log('  1. Review the sample school details above');
    console.log('  2. Check if coverage matches expectations');
    console.log('  3. Ready to proceed with Day 2 integration');

  } catch (err) {
    console.error('❌ Test failed with error:', err);
  }
}

// Run the test
testSmartAggregator();
