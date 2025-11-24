/**
 * Data Quality Checker for Admission Probability Engine
 *
 * Validates that the schools database has sufficient data quality
 * for the admission probability algorithm to work accurately.
 *
 * Acceptance Criteria:
 * - 95%+ of schools must have acceptance_rate (BLOCKER)
 * - 50%+ should have GPA data (for accurate calculations)
 * - 70%+ should have SAT/ACT data (for test-optional era)
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

async function checkDataQuality() {
  console.log('📊 Data Quality Report - Admission Probability Engine\n');
  console.log('=' .repeat(60));

  // Initialize Supabase client
  const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
  );

  try {
    // Total schools count
    const { count: totalSchools, error: countError } = await supabase
      .from('schools')
      .select('*', { count: 'exact', head: true });

    if (countError) {
      console.error('❌ Error fetching total schools:', countError);
      return false;
    }

    console.log(`\n📚 Total schools in database: ${totalSchools}`);

    // Schools with acceptance_rate (CRITICAL)
    const { count: withAcceptanceRate } = await supabase
      .from('schools')
      .select('*', { count: 'exact', head: true })
      .not('acceptance_rate', 'is', null);

    // Schools with GPA data (gpa_lower OR gpa_25)
    const { count: withGPA } = await supabase
      .from('schools')
      .select('*', { count: 'exact', head: true })
      .or('gpa_lower.not.is.null,gpa_25.not.is.null');

    // Schools with SAT data
    const { count: withSAT } = await supabase
      .from('schools')
      .select('*', { count: 'exact', head: true })
      .not('sat_25th', 'is', null);

    // Schools with ACT data
    const { count: withACT } = await supabase
      .from('schools')
      .select('*', { count: 'exact', head: true })
      .not('act_25th', 'is', null);

    // Calculate percentages
    const acceptanceRatePercent = (withAcceptanceRate / totalSchools * 100).toFixed(1);
    const gpaPercent = (withGPA / totalSchools * 100).toFixed(1);
    const satPercent = (withSAT / totalSchools * 100).toFixed(1);
    const actPercent = (withACT / totalSchools * 100).toFixed(1);

    console.log('\n' + '─'.repeat(60));
    console.log('📈 Data Completeness:\n');

    console.log(`  Acceptance Rate: ${withAcceptanceRate}/${totalSchools} (${acceptanceRatePercent}%)`);
    if (withAcceptanceRate / totalSchools >= 0.95) {
      console.log('  ✅ PASS - Acceptance rate data sufficient');
    } else {
      console.log('  ❌ FAIL - <95% have acceptance rate (BLOCKER)');
    }

    console.log(`\n  GPA Data:        ${withGPA}/${totalSchools} (${gpaPercent}%)`);
    if (withGPA / totalSchools >= 0.50) {
      console.log('  ✅ PASS - GPA data sufficient');
    } else {
      console.log('  ⚠️  WARNING - <50% have GPA data (will use estimation)');
    }

    console.log(`\n  SAT Data:        ${withSAT}/${totalSchools} (${satPercent}%)`);
    if (withSAT / totalSchools >= 0.70) {
      console.log('  ✅ PASS - SAT data sufficient');
    } else {
      console.log('  ⚠️  WARNING - <70% have SAT data');
    }

    console.log(`\n  ACT Data:        ${withACT}/${totalSchools} (${actPercent}%)`);
    if (withACT / totalSchools >= 0.70) {
      console.log('  ✅ PASS - ACT data sufficient');
    } else {
      console.log('  ⚠️  WARNING - <70% have ACT data');
    }

    // Check for schools with NO data at all
    const { count: withNoData } = await supabase
      .from('schools')
      .select('*', { count: 'exact', head: true })
      .is('acceptance_rate', null)
      .is('gpa_lower', null)
      .is('gpa_25', null)
      .is('sat_25th', null)
      .is('act_25th', null);

    console.log('\n' + '─'.repeat(60));
    console.log(`\n🔍 Schools with NO usable data: ${withNoData}/${totalSchools} (${(withNoData/totalSchools*100).toFixed(1)}%)`);

    if (withNoData > totalSchools * 0.05) {
      console.log('  ⚠️  WARNING - >5% of schools have no data');
    }

    // Sample a few schools to show data quality
    console.log('\n' + '─'.repeat(60));
    console.log('\n📝 Sample Schools (data availability):\n');

    const { data: sampleSchools } = await supabase
      .from('schools')
      .select('name, acceptance_rate, gpa_lower, gpa_25, sat_25th, act_25th')
      .order('name')
      .limit(5);

    sampleSchools?.forEach(school => {
      console.log(`  ${school.name}:`);
      console.log(`    - Acceptance Rate: ${school.acceptance_rate ? '✅' : '❌'}`);
      console.log(`    - GPA Data: ${(school.gpa_lower || school.gpa_25) ? '✅' : '❌'}`);
      console.log(`    - SAT Data: ${school.sat_25th ? '✅' : '❌'}`);
      console.log(`    - ACT Data: ${school.act_25th ? '✅' : '❌'}`);
      console.log('');
    });

    // Final verdict
    console.log('=' .repeat(60));
    console.log('\n🎯 Final Verdict:\n');

    const isProductionReady = withAcceptanceRate / totalSchools >= 0.95;

    if (isProductionReady) {
      console.log('✅ DATA QUALITY SUFFICIENT FOR PRODUCTION');
      console.log('   - Acceptance rate data meets minimum threshold (95%+)');
      console.log('   - Algorithm can handle missing GPA/SAT data via estimation');
      console.log('   - Ready for production deployment with disclaimers\n');
      return true;
    } else {
      console.log('❌ DATA QUALITY INSUFFICIENT - BLOCKER');
      console.log('   - Acceptance rate data below 95% threshold');
      console.log('   - Required: Data enrichment before production');
      console.log('   - Action: Enrich missing acceptance_rate data\n');
      return false;
    }

  } catch (error) {
    console.error('\n❌ Error during data quality check:', error);
    return false;
  }
}

// Run the check
checkDataQuality()
  .then(success => {
    process.exit(success ? 0 : 1);
  })
  .catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
