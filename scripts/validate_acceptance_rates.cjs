/**
 * Acceptance Rate Validation Script
 *
 * Checks all schools in the database to ensure acceptance rates are in correct format
 * (decimal 0.0-1.0, not percentage 0-100 or basis points >100)
 *
 * This script helps prevent regressions where acceptance rates get stored in wrong format
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function validateAcceptanceRates() {
  console.log('🔍 Validating acceptance rates in database...\\n');

  // Fetch all schools with acceptance rates
  const { data: schools, error: fetchError } = await supabase
    .from('schools')
    .select('id, name, acceptance_rate')
    .not('acceptance_rate', 'is', null);

  if (fetchError) {
    console.error('❌ Error fetching schools:', fetchError);
    return;
  }

  console.log(`📊 Found ${schools.length} schools with acceptance rates\\n`);

  // Categorize schools by format
  const valid = [];
  const percentageFormat = []; // 1.0 < rate <= 100
  const basisPointsFormat = []; // rate > 100
  const negative = [];
  const outOfRange = [];

  for (const school of schools) {
    const rate = school.acceptance_rate;

    if (rate < 0) {
      negative.push({ ...school, issue: 'Negative value' });
    } else if (rate >= 0 && rate <= 1.0) {
      valid.push(school);
    } else if (rate > 1.0 && rate <= 100) {
      percentageFormat.push({ ...school, issue: `Percentage format: ${rate}% (should be ${(rate / 100).toFixed(4)})` });
    } else if (rate > 100) {
      basisPointsFormat.push({ ...school, issue: `Basis points format: ${rate} (should be ${(rate / 10000).toFixed(4)})` });
    }
  }

  // Print summary
  console.log('═══════════════════════════════════════════════════════');
  console.log('VALIDATION SUMMARY');
  console.log('═══════════════════════════════════════════════════════\\n');

  console.log(`✅ VALID (decimal 0.0-1.0): ${valid.length} schools`);
  console.log(`⚠️  PERCENTAGE FORMAT (1.0-100): ${percentageFormat.length} schools`);
  console.log(`⚠️  BASIS POINTS FORMAT (>100): ${basisPointsFormat.length} schools`);
  console.log(`❌ NEGATIVE VALUES: ${negative.length} schools`);
  console.log('');

  // Show problematic schools
  if (percentageFormat.length > 0) {
    console.log('\\n⚠️  SCHOOLS WITH PERCENTAGE FORMAT:');
    console.log('───────────────────────────────────────────────────────');
    percentageFormat.slice(0, 10).forEach(s => {
      console.log(`   ${s.name}`);
      console.log(`      Current: ${s.acceptance_rate}%`);
      console.log(`      Should be: ${(s.acceptance_rate / 100).toFixed(4)} (decimal)`);
      console.log('');
    });
    if (percentageFormat.length > 10) {
      console.log(`   ... and ${percentageFormat.length - 10} more\\n`);
    }
  }

  if (basisPointsFormat.length > 0) {
    console.log('\\n⚠️  SCHOOLS WITH BASIS POINTS FORMAT:');
    console.log('───────────────────────────────────────────────────────');
    basisPointsFormat.slice(0, 10).forEach(s => {
      console.log(`   ${s.name}`);
      console.log(`      Current: ${s.acceptance_rate}`);
      console.log(`      Should be: ${(s.acceptance_rate / 10000).toFixed(4)} (decimal)`);
      console.log('');
    });
    if (basisPointsFormat.length > 10) {
      console.log(`   ... and ${basisPointsFormat.length - 10} more\\n`);
    }
  }

  if (negative.length > 0) {
    console.log('\\n❌ SCHOOLS WITH NEGATIVE VALUES:');
    console.log('───────────────────────────────────────────────────────');
    negative.forEach(s => {
      console.log(`   ${s.name}: ${s.acceptance_rate}`);
    });
    console.log('');
  }

  // Show sample valid schools
  console.log('\\n✅ SAMPLE VALID SCHOOLS (for reference):');
  console.log('───────────────────────────────────────────────────────');
  valid.slice(0, 5).forEach(s => {
    console.log(`   ${s.name}: ${s.acceptance_rate} = ${(s.acceptance_rate * 100).toFixed(2)}%`);
  });

  // Final recommendation
  console.log('\\n═══════════════════════════════════════════════════════');
  console.log('RECOMMENDATION');
  console.log('═══════════════════════════════════════════════════════\\n');

  const totalIssues = percentageFormat.length + basisPointsFormat.length + negative.length;

  if (totalIssues === 0) {
    console.log('✅ ALL ACCEPTANCE RATES ARE VALID!');
    console.log('   No action needed.');
  } else {
    console.log(`⚠️  FOUND ${totalIssues} SCHOOLS WITH INCORRECT FORMAT`);
    console.log('');
    console.log('ACTION REQUIRED:');
    console.log('1. Run the fix script to correct these values:');
    console.log('   node scripts/fix_acceptance_rates.cjs');
    console.log('');
    console.log('2. Or manually update the schools in the database');
    console.log('');
    console.log('NOTE: The classification code now auto-corrects these on-the-fly,');
    console.log('but it\'s better to fix the source data in the database.');
  }

  console.log('\\n═══════════════════════════════════════════════════════\\n');

  // Return summary for programmatic use
  return {
    total: schools.length,
    valid: valid.length,
    percentageFormat: percentageFormat.length,
    basisPointsFormat: basisPointsFormat.length,
    negative: negative.length,
    hasIssues: totalIssues > 0
  };
}

// Run validation
validateAcceptanceRates()
  .then(summary => {
    if (summary && summary.hasIssues) {
      process.exit(1); // Exit with error code if issues found
    }
  })
  .catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
