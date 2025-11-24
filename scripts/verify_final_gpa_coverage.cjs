/**
 * Final GPA Coverage Verification
 *
 * Verifies that all 1,000 schools have GPA data imported correctly
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function main() {
  console.log('');
  console.log('═'.repeat(70));
  console.log('🔍 FINAL GPA DATA COVERAGE VERIFICATION');
  console.log('═'.repeat(70));
  console.log('');

  // Fetch all schools
  const { data: schools, error } = await supabase
    .from('schools')
    .select('id, name, acceptance_rate, gpa_lower, gpa_upper, sat_25th, sat_75th');

  if (error) throw error;

  // Analyze GPA coverage
  const withGPA = schools.filter(s => s.gpa_lower !== null && s.gpa_upper !== null);
  const withoutGPA = schools.filter(s => s.gpa_lower === null || s.gpa_upper === null);

  // Analyze test score coverage
  const withSAT = schools.filter(s => s.sat_25th !== null && s.sat_75th !== null);
  const withAcceptance = schools.filter(s => s.acceptance_rate !== null);

  console.log('📊 Coverage Statistics:');
  console.log('');
  console.log(`Total Schools: ${schools.length}`);
  console.log('');
  console.log('GPA Data:');
  console.log(`  ✅ With GPA ranges: ${withGPA.length} (${((withGPA.length/schools.length)*100).toFixed(1)}%)`);
  console.log(`  ❌ Missing GPA data: ${withoutGPA.length} (${((withoutGPA.length/schools.length)*100).toFixed(1)}%)`);
  console.log('');
  console.log('Test Score Data:');
  console.log(`  ✅ With SAT ranges: ${withSAT.length} (${((withSAT.length/schools.length)*100).toFixed(1)}%)`);
  console.log('');
  console.log('Acceptance Rate Data:');
  console.log(`  ✅ With acceptance rate: ${withAcceptance.length} (${((withAcceptance.length/schools.length)*100).toFixed(1)}%)`);
  console.log('');

  // Schools with complete data
  const completeSchools = schools.filter(s =>
    s.gpa_lower !== null &&
    s.gpa_upper !== null &&
    s.sat_25th !== null &&
    s.sat_75th !== null &&
    s.acceptance_rate !== null
  );

  console.log('Complete Data (GPA + SAT + Acceptance):');
  console.log(`  ✅ Complete schools: ${completeSchools.length} (${((completeSchools.length/schools.length)*100).toFixed(1)}%)`);
  console.log('');

  // GPA distribution analysis
  if (withGPA.length > 0) {
    const gpasLower = withGPA.map(s => s.gpa_lower);
    const gpasUpper = withGPA.map(s => s.gpa_upper);
    const ranges = withGPA.map(s => s.gpa_upper - s.gpa_lower);

    const avgLower = gpasLower.reduce((a, b) => a + b) / gpasLower.length;
    const avgUpper = gpasUpper.reduce((a, b) => a + b) / gpasUpper.length;
    const avgRange = ranges.reduce((a, b) => a + b) / ranges.length;

    console.log('📈 GPA Data Quality:');
    console.log('');
    console.log('GPA Lower Bounds:');
    console.log(`  Min: ${Math.min(...gpasLower).toFixed(2)}`);
    console.log(`  Max: ${Math.max(...gpasLower).toFixed(2)}`);
    console.log(`  Avg: ${avgLower.toFixed(2)}`);
    console.log('');
    console.log('GPA Upper Bounds:');
    console.log(`  Min: ${Math.min(...gpasUpper).toFixed(2)}`);
    console.log(`  Max: ${Math.max(...gpasUpper).toFixed(2)}`);
    console.log(`  Avg: ${avgUpper.toFixed(2)}`);
    console.log('');
    console.log('GPA Ranges:');
    console.log(`  Min: ${Math.min(...ranges).toFixed(2)}`);
    console.log(`  Max: ${Math.max(...ranges).toFixed(2)}`);
    console.log(`  Avg: ${avgRange.toFixed(2)}`);
    console.log('');
  }

  // Sample schools with GPA data
  console.log('📋 Sample Schools with GPA Data:');
  console.log('');

  const samples = withGPA.slice(0, 20);
  samples.forEach((school, i) => {
    console.log(`${i+1}. ${school.name}`);
    console.log(`   GPA: ${school.gpa_lower.toFixed(2)} - ${school.gpa_upper.toFixed(2)} (${(school.gpa_upper - school.gpa_lower).toFixed(2)} range)`);
    console.log(`   Acceptance: ${school.acceptance_rate ? school.acceptance_rate.toFixed(1) + '%' : 'N/A'}`);
  });
  console.log('');

  // Missing GPA schools (if any)
  if (withoutGPA.length > 0 && withoutGPA.length <= 50) {
    console.log('⚠️  Schools Missing GPA Data:');
    console.log('');
    withoutGPA.forEach((school, i) => {
      console.log(`${i+1}. ${school.name}`);
    });
    console.log('');
  }

  // Final assessment
  console.log('═'.repeat(70));
  console.log('🎯 FINAL ASSESSMENT');
  console.log('═'.repeat(70));
  console.log('');

  if (withGPA.length >= schools.length * 0.95) {
    console.log('✅ EXCELLENT: 95%+ GPA coverage achieved!');
    console.log('   The admission probability algorithm has comprehensive data.');
  } else if (withGPA.length >= schools.length * 0.80) {
    console.log('✅ GOOD: 80%+ GPA coverage achieved!');
    console.log('   Most schools have GPA data for accurate probability calculations.');
  } else if (withGPA.length >= schools.length * 0.60) {
    console.log('⚠️  FAIR: 60%+ GPA coverage achieved.');
    console.log('   Algorithm will work but with fallback mechanisms for missing data.');
  } else {
    console.log('❌ NEEDS IMPROVEMENT: Less than 60% GPA coverage.');
    console.log('   Additional data collection recommended.');
  }

  console.log('');
  console.log('Key Metrics:');
  console.log(`  - GPA Coverage: ${((withGPA.length/schools.length)*100).toFixed(1)}%`);
  console.log(`  - Complete Data: ${((completeSchools.length/schools.length)*100).toFixed(1)}%`);
  console.log(`  - Ready for Production: ${withGPA.length >= schools.length * 0.90 ? 'YES ✅' : 'NEEDS REVIEW ⚠️'}`);
  console.log('');
  console.log('═'.repeat(70));
}

main().catch(console.error);
