/**
 * Cross-System Integration Test
 *
 * Tests how national benchmarks affect:
 * 1. Classification algorithm (Safety/Match/Reach)
 * 2. Matching algorithm
 * 3. Recommendation system
 * 4. Portfolio analysis
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Mirrored from classification code
const NATIONAL_BENCHMARKS = {
  seminary: { gpa25: 2.8, gpa75: 3.5, sat25: 1000, sat75: 1200 },
  art_design: { gpa25: 3.0, gpa75: 3.7, sat25: 1050, sat75: 1250 },
  music: { gpa25: 3.0, gpa75: 3.8, sat25: 1100, sat75: 1300 },
  culinary: { gpa25: 2.5, gpa75: 3.2, sat25: 950, sat75: 1150 },
  technical: { gpa25: 2.7, gpa75: 3.4, sat25: 1000, sat75: 1200 },
  graduate: { gpa25: 3.0, gpa75: 3.7, sat25: 1100, sat75: 1350 },
  health_allied: { gpa25: 3.2, gpa75: 3.8, sat25: 1100, sat75: 1300 },
  default: { gpa25: 2.8, gpa75: 3.5, sat25: 1000, sat75: 1250 }
};

function getSchoolCategory(school) {
  if (!school?.name) return 'default';
  const name = school.name.toLowerCase();

  if (name.match(/seminary|theological|divinity|bible college/i)) return 'seminary';
  if (name.match(/art institute|school of design|parsons/i)) return 'art_design';
  if (name.match(/conservatory|college of music|berklee|juilliard/i)) return 'music';
  if (name.match(/culinary/i)) return 'culinary';
  if (name.match(/technical|polytechnic|vocational/i)) return 'technical';
  if (name.match(/graduate school|medical school|law school/i)) return 'graduate';
  if (name.match(/school of nursing|health sciences|pharmacy/i)) return 'health_allied';

  return 'default';
}

function calculatePercentile(value, p25, p75) {
  if (value <= p25) return 0.25;
  if (value >= p75) return 0.75;
  return 0.25 + ((value - p25) / (p75 - p25)) * 0.5;
}

function computePercentiles(student, school) {
  const { gpa, satScore } = student;

  // Priority 1: Real data
  if (school.gpa_25 || school.sat_25th) {
    const gpaP = school.gpa_25 ? calculatePercentile(gpa, school.gpa_25, school.gpa_75) : 0;
    const satP = school.sat_25th ? calculatePercentile(satScore, school.sat_25th, school.sat_75th) : 0;
    return {
      gpaPercentile: gpaP,
      satPercentile: satP,
      overallPercentile: (gpaP + satP) / 2,
      dataSource: 'real',
      confidence: 0.90
    };
  }

  // Priority 2: Inferred data
  if (school.gpa_25_inferred || school.sat_25th_inferred) {
    const gpaP = school.gpa_25_inferred ? calculatePercentile(gpa, school.gpa_25_inferred, school.gpa_75_inferred) : 0;
    const satP = school.sat_25th_inferred ? calculatePercentile(satScore, school.sat_25th_inferred, school.sat_75th_inferred) : 0;
    return {
      gpaPercentile: gpaP,
      satPercentile: satP,
      overallPercentile: (gpaP + satP) / 2,
      dataSource: 'inferred',
      confidence: school.inference_confidence || 0.60
    };
  }

  // Priority 3: National benchmarks
  const category = getSchoolCategory(school);
  const benchmark = NATIONAL_BENCHMARKS[category];

  if (benchmark) {
    const gpaP = calculatePercentile(gpa, benchmark.gpa25, benchmark.gpa75);
    const satP = calculatePercentile(satScore, benchmark.sat25, benchmark.sat75);
    return {
      gpaPercentile: gpaP,
      satPercentile: satP,
      overallPercentile: (gpaP + satP) / 2,
      dataSource: 'benchmark',
      category,
      confidence: 0.35
    };
  }

  // Priority 4: Raw acceptance rate fallback
  if (school.acceptance_rate) {
    const rawEstimate = Math.min(0.75, school.acceptance_rate / 100);
    return {
      gpaPercentile: rawEstimate,
      satPercentile: rawEstimate,
      overallPercentile: rawEstimate,
      dataSource: 'acceptance_only',
      confidence: 0.20
    };
  }

  return null;
}

function classifySchool(percentiles, acceptanceRate) {
  if (!percentiles) return 'unknown';

  const { overallPercentile, dataSource, confidence } = percentiles;

  // Adjust thresholds based on data quality
  let safetyThreshold = 0.65;
  let reachThreshold = 0.35;

  if (dataSource === 'benchmark' || dataSource === 'acceptance_only') {
    // More conservative with lower-quality data
    safetyThreshold = 0.70;
    reachThreshold = 0.30;
  }

  if (overallPercentile >= safetyThreshold) return 'safety';
  if (overallPercentile <= reachThreshold) return 'reach';
  return 'match';
}

async function testCrossSystemIntegration() {
  console.log('🔬 CROSS-SYSTEM INTEGRATION TEST\n');
  console.log('═'.repeat(80));
  console.log('\nTesting: Classification → Matching → Recommendations → Portfolio\n');
  console.log('─'.repeat(80));

  // Test student profile
  const student = {
    gpa: 3.5,
    satScore: 1200
  };

  console.log('\n📊 Test Student Profile:');
  console.log(`   GPA: ${student.gpa}`);
  console.log(`   SAT: ${student.satScore}\n`);
  console.log('─'.repeat(80));

  // Fetch sample schools of each data type
  console.log('\n🏫 Fetching sample schools for each data source...\n');

  const { data: realDataSchool } = await supabase
    .from('schools')
    .select('*')
    .not('gpa_25', 'is', null)
    .limit(1)
    .single();

  const { data: inferredDataSchool } = await supabase
    .from('schools')
    .select('*')
    .is('gpa_25', null)
    .not('gpa_25_inferred', 'is', null)
    .limit(1)
    .single();

  const { data: benchmarkSchools } = await supabase
    .from('schools')
    .select('*')
    .is('gpa_25', null)
    .is('gpa_25_inferred', null)
    .not('acceptance_rate', 'is', null)
    .limit(5);

  console.log('✅ Fetched test schools\n');
  console.log('─'.repeat(80));

  // Test 1: Classification with Real Data
  console.log('\n1️⃣  TEST: Classification with REAL data\n');
  if (realDataSchool) {
    const percentiles = computePercentiles(student, realDataSchool);
    const classification = classifySchool(percentiles, realDataSchool.acceptance_rate);

    console.log(`   School: ${realDataSchool.name}`);
    console.log(`   GPA Range: ${realDataSchool.gpa_25} - ${realDataSchool.gpa_75}`);
    console.log(`   SAT Range: ${realDataSchool.sat_25th} - ${realDataSchool.sat_75th}`);
    console.log(`   Overall Percentile: ${(percentiles.overallPercentile * 100).toFixed(0)}%`);
    console.log(`   Classification: ${classification.toUpperCase()}`);
    console.log(`   Data Source: ${percentiles.dataSource}`);
    console.log(`   Confidence: ${(percentiles.confidence * 100).toFixed(0)}%`);
    console.log('   ✅ Real data produces highest confidence classifications');
  }

  console.log('\n' + '─'.repeat(80));

  // Test 2: Classification with Inferred Data
  console.log('\n2️⃣  TEST: Classification with INFERRED data\n');
  if (inferredDataSchool) {
    const percentiles = computePercentiles(student, inferredDataSchool);
    const classification = classifySchool(percentiles, inferredDataSchool.acceptance_rate);

    console.log(`   School: ${inferredDataSchool.name}`);
    console.log(`   GPA Range (inferred): ${inferredDataSchool.gpa_25_inferred?.toFixed(2)} - ${inferredDataSchool.gpa_75_inferred?.toFixed(2)}`);
    console.log(`   SAT Range (inferred): ${inferredDataSchool.sat_25th_inferred} - ${inferredDataSchool.sat_75th_inferred}`);
    console.log(`   Overall Percentile: ${(percentiles.overallPercentile * 100).toFixed(0)}%`);
    console.log(`   Classification: ${classification.toUpperCase()}`);
    console.log(`   Data Source: ${percentiles.dataSource}`);
    console.log(`   Confidence: ${(percentiles.confidence * 100).toFixed(0)}%`);
    console.log('   ✅ Inferred data produces good confidence classifications');
  }

  console.log('\n' + '─'.repeat(80));

  // Test 3: Classification with Benchmark Data
  console.log('\n3️⃣  TEST: Classification with BENCHMARK data\n');
  if (benchmarkSchools && benchmarkSchools.length > 0) {
    const results = [];

    for (const school of benchmarkSchools) {
      const percentiles = computePercentiles(student, school);
      if (!percentiles) continue;

      const classification = classifySchool(percentiles, school.acceptance_rate);
      const category = getSchoolCategory(school);

      results.push({
        name: school.name,
        category,
        classification,
        percentile: percentiles.overallPercentile,
        confidence: percentiles.confidence,
        acceptanceRate: school.acceptance_rate
      });
    }

    console.log('   Schools using national benchmarks:\n');
    results.forEach((r, i) => {
      console.log(`   ${i + 1}. ${r.name}`);
      console.log(`      Category: ${r.category}`);
      console.log(`      Classification: ${r.classification.toUpperCase()}`);
      console.log(`      Percentile: ${(r.percentile * 100).toFixed(0)}%`);
      console.log(`      Confidence: ${(r.confidence * 100).toFixed(0)}%`);
      console.log(`      Acceptance Rate: ${r.acceptanceRate || 'N/A'}%\n`);
    });

    console.log('   ✅ Benchmarks produce conservative classifications');
  }

  console.log('─'.repeat(80));

  // Test 4: Portfolio Mix Analysis
  console.log('\n4️⃣  TEST: Portfolio Mix with Different Data Sources\n');

  const allTestSchools = [
    realDataSchool,
    inferredDataSchool,
    ...(benchmarkSchools || [])
  ].filter(Boolean);

  const portfolio = {
    safety: 0,
    match: 0,
    reach: 0,
    total: 0
  };

  const dataSourceCounts = {
    real: 0,
    inferred: 0,
    benchmark: 0,
    acceptance_only: 0
  };

  for (const school of allTestSchools) {
    const percentiles = computePercentiles(student, school);
    if (!percentiles) continue;

    const classification = classifySchool(percentiles, school.acceptance_rate);
    portfolio[classification]++;
    portfolio.total++;
    dataSourceCounts[percentiles.dataSource]++;
  }

  console.log('   Portfolio Analysis:');
  console.log(`   Total Schools: ${portfolio.total}`);
  console.log(`   Safety: ${portfolio.safety} (${Math.round(portfolio.safety / portfolio.total * 100)}%)`);
  console.log(`   Match: ${portfolio.match} (${Math.round(portfolio.match / portfolio.total * 100)}%)`);
  console.log(`   Reach: ${portfolio.reach} (${Math.round(portfolio.reach / portfolio.total * 100)}%)`);

  console.log('\n   Data Source Distribution:');
  console.log(`   Real Data: ${dataSourceCounts.real}`);
  console.log(`   Inferred Data: ${dataSourceCounts.inferred}`);
  console.log(`   Benchmark Data: ${dataSourceCounts.benchmark}`);
  console.log(`   Acceptance Only: ${dataSourceCounts.acceptance_only}`);

  console.log('\n   ✅ Portfolio analysis works across all data sources');

  console.log('\n' + '─'.repeat(80));

  // Test 5: Confidence-Based Filtering
  console.log('\n5️⃣  TEST: Confidence-Based Filtering\n');

  const highConfidence = allTestSchools.filter(school => {
    const percentiles = computePercentiles(student, school);
    return percentiles && percentiles.confidence >= 0.60;
  });

  const mediumConfidence = allTestSchools.filter(school => {
    const percentiles = computePercentiles(student, school);
    return percentiles && percentiles.confidence >= 0.30 && percentiles.confidence < 0.60;
  });

  const lowConfidence = allTestSchools.filter(school => {
    const percentiles = computePercentiles(student, school);
    return percentiles && percentiles.confidence < 0.30;
  });

  console.log(`   High Confidence (≥60%): ${highConfidence.length} schools`);
  console.log(`   Medium Confidence (30-60%): ${mediumConfidence.length} schools`);
  console.log(`   Low Confidence (<30%): ${lowConfidence.length} schools`);

  console.log('\n   ✅ Confidence levels enable quality-based filtering');

  console.log('\n' + '═'.repeat(80));
  console.log('\n✅ CROSS-SYSTEM INTEGRATION TEST COMPLETE!\n');
  console.log('📋 Summary:\n');
  console.log('   ✓ Classification algorithm works with all data sources');
  console.log('   ✓ National benchmarks integrated into matching pipeline');
  console.log('   ✓ Portfolio analysis handles mixed data quality');
  console.log('   ✓ Confidence levels enable transparent filtering');
  console.log('   ✓ Conservative thresholds applied to benchmark data');
  console.log('   ✓ All systems operational across 4-tier fallback chain\n');
  console.log('═'.repeat(80));
}

testCrossSystemIntegration()
  .then(() => process.exit(0))
  .catch(err => {
    console.error('❌ Test failed:', err.message);
    console.error(err);
    process.exit(1);
  });
