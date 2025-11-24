#!/usr/bin/env node

/**
 * Simple V1 vs V2 Comparison - Database Analysis Only
 *
 * This script analyzes the database to understand what data we have
 * and what the algorithms will be working with.
 *
 * For actual algorithm comparison, use the E2E tests in e2e/algorithm-distribution.spec.ts
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

// Supabase client
const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

/**
 * Analyze database to understand data completeness
 */
async function analyzeDatabaseForAlgorithm() {
  console.log('\n🔬 DATABASE ANALYSIS FOR ALGORITHM COMPARISON');
  console.log('='.repeat(80));
  console.log('Analyzing what data is available for V1 vs V2 comparison\n');

  try {
    // Fetch schools
    console.log('📊 Fetching schools from database...');
    const { data: schools, error } = await supabase
      .from('schools')
      .select('*')
      .limit(1000);

    if (error) {
      throw new Error(`Failed to fetch schools: ${error.message}`);
    }

    console.log(`✅ Fetched ${schools.length} schools\n`);

    // Analyze data completeness
    console.log('📈 DATA COMPLETENESS ANALYSIS:');
    console.log('─'.repeat(80));

    const withStrengths = schools.filter(s => s.strengths && s.strengths.length > 0).length;
    const withCareerData = schools.filter(s => s.careerOutcomes?.medianStartingSalary).length;
    const withAcceptanceRate = schools.filter(s => s.acceptance_rate != null).length;
    const withGPAData = schools.filter(s => s.gpa_lower != null && s.gpa_upper != null).length;
    const withSATData = schools.filter(s => s.sat_25th != null && s.sat_75th != null).length;

    console.log(`Schools with strengths data:      ${withStrengths.toString().padEnd(10)} (${(withStrengths/schools.length*100).toFixed(1)}%)`);
    console.log(`Schools with career data:         ${withCareerData.toString().padEnd(10)} (${(withCareerData/schools.length*100).toFixed(1)}%)`);
    console.log(`Schools with acceptance rate:     ${withAcceptanceRate.toString().padEnd(10)} (${(withAcceptanceRate/schools.length*100).toFixed(1)}%)`);
    console.log(`Schools with GPA data:            ${withGPAData.toString().padEnd(10)} (${(withGPAData/schools.length*100).toFixed(1)}%)`);
    console.log(`Schools with SAT data:            ${withSATData.toString().padEnd(10)} (${(withSATData/schools.length*100).toFixed(1)}%)`);

    // Analyze by acceptance rate (to understand reach/match/safety distribution)
    console.log('\n📊 SCHOOL DISTRIBUTION BY ACCEPTANCE RATE:');
    console.log('─'.repeat(80));

    const elite = schools.filter(s => s.acceptance_rate != null && s.acceptance_rate < 15).length;
    const selective = schools.filter(s => s.acceptance_rate != null && s.acceptance_rate >= 15 && s.acceptance_rate < 50).length;
    const moderate = schools.filter(s => s.acceptance_rate != null && s.acceptance_rate >= 50 && s.acceptance_rate < 75).length;
    const highAcceptance = schools.filter(s => s.acceptance_rate != null && s.acceptance_rate >= 75).length;
    const noData = schools.filter(s => s.acceptance_rate == null).length;

    console.log(`Elite (<15% acceptance):          ${elite.toString().padEnd(10)} (${(elite/schools.length*100).toFixed(1)}%)`);
    console.log(`Selective (15-50%):               ${selective.toString().padEnd(10)} (${(selective/schools.length*100).toFixed(1)}%)`);
    console.log(`Moderate (50-75%):                ${moderate.toString().padEnd(10)} (${(moderate/schools.length*100).toFixed(1)}%)`);
    console.log(`High acceptance (75%+):           ${highAcceptance.toString().padEnd(10)} (${(highAcceptance/schools.length*100).toFixed(1)}%)`);
    console.log(`No acceptance data:               ${noData.toString().padEnd(10)} (${(noData/schools.length*100).toFixed(1)}%)`);

    // Analyze schools with complete data (good candidates for testing)
    console.log('\n🎯 SCHOOLS WITH COMPLETE DATA:');
    console.log('─'.repeat(80));

    const completeData = schools.filter(s =>
      s.strengths && s.strengths.length > 0 &&
      s.acceptance_rate != null &&
      s.gpa_lower != null && s.gpa_upper != null &&
      s.sat_25th != null && s.sat_75th != null
    );

    console.log(`Schools with all key fields:      ${completeData.length.toString().padEnd(10)} (${(completeData.length/schools.length*100).toFixed(1)}%)`);

    if (completeData.length > 0) {
      console.log('\nSample schools with complete data:');
      completeData.slice(0, 10).forEach(s => {
        console.log(`  • ${s.name} (${s.acceptance_rate}% acceptance)`);
      });
    }

    // Key insights for V1 vs V2
    console.log('\n💡 KEY INSIGHTS FOR ALGORITHM COMPARISON:');
    console.log('─'.repeat(80));

    console.log('\n1. DATA COMPLETENESS IMPACT:');
    const missingStrengths = schools.length - withStrengths;
    console.log(`   • V1 may filter out ${missingStrengths} schools (${((missingStrengths/schools.length)*100).toFixed(1)}%) due to missing strengths data`);
    console.log(`   • V2 should INCLUDE these schools using "INCLUDE by default" logic`);

    console.log('\n2. EXPECTED V1 BEHAVIOR:');
    console.log(`   • Will show ~${withStrengths} schools (${(withStrengths/schools.length*100).toFixed(1)}% of database)`);
    console.log(`   • Aggressive filtering may result in "only safety schools" bug`);

    console.log('\n3. EXPECTED V2 BEHAVIOR:');
    console.log(`   • Should show ~${schools.length - noData} schools with classification data`);
    console.log(`   • More inclusive filtering = better reach/match/safety distribution`);

    console.log('\n4. TESTING RECOMMENDATIONS:');
    console.log('   • Use E2E tests (e2e/algorithm-distribution.spec.ts) for full comparison');
    console.log('   • Test profiles: High achiever (3.9/1500), Average (3.5/1200), Below avg (3.0/1050)');
    console.log('   • Validate distribution: Reach/Match/Safety should all have schools');
    console.log('   • Check for "only safety schools" bug with mid-tier profiles');

    // Sample schools for testing
    console.log('\n📍 SAMPLE SCHOOLS BY CATEGORY (for manual testing):');
    console.log('─'.repeat(80));

    const sampleElite = schools
      .filter(s => s.acceptance_rate != null && s.acceptance_rate < 15)
      .slice(0, 3);

    const sampleSelective = schools
      .filter(s => s.acceptance_rate != null && s.acceptance_rate >= 15 && s.acceptance_rate < 50)
      .slice(0, 3);

    const sampleModerate = schools
      .filter(s => s.acceptance_rate != null && s.acceptance_rate >= 50 && s.acceptance_rate < 75)
      .slice(0, 3);

    console.log('\nELITE (should be REACH for most students):');
    sampleElite.forEach(s => {
      const hasData = s.strengths && s.strengths.length > 0 ? '✅' : '❌';
      console.log(`  ${hasData} ${s.name} (${s.acceptance_rate}% acceptance)`);
    });

    console.log('\nSELECTIVE (should be MATCH for average students):');
    sampleSelective.forEach(s => {
      const hasData = s.strengths && s.strengths.length > 0 ? '✅' : '❌';
      console.log(`  ${hasData} ${s.name} (${s.acceptance_rate}% acceptance)`);
    });

    console.log('\nMODERATE (should be SAFETY for average students):');
    sampleModerate.forEach(s => {
      const hasData = s.strengths && s.strengths.length > 0 ? '✅' : '❌';
      console.log(`  ${hasData} ${s.name} (${s.acceptance_rate}% acceptance)`);
    });

    console.log('\n' + '='.repeat(80));
    console.log('✅ ANALYSIS COMPLETE');
    console.log('='.repeat(80));

    console.log('\n📋 NEXT STEPS:');
    console.log('1. Run E2E tests: npx playwright test e2e/algorithm-distribution.spec.ts');
    console.log('2. Manual browser test:');
    console.log('   - Open app in browser');
    console.log('   - Test with V1: Default behavior');
    console.log('   - Enable V2: programFitV2.enable()');
    console.log('   - Compare school counts and distribution');
    console.log('3. Document findings in comparison report\n');

  } catch (error) {
    console.error('❌ Analysis failed:', error);
    process.exit(1);
  }
}

// Run analysis
analyzeDatabaseForAlgorithm();
