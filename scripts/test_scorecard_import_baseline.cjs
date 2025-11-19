/**
 * Phase 1: Baseline Capture (TDD - RED)
 *
 * Captures current database state before College Scorecard import
 * This ensures we can verify no regressions after import
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function captureBaseline() {
  console.log('📊 College Scorecard Import - Baseline Capture');
  console.log('='.repeat(80));
  console.log();

  const baseline = {
    timestamp: new Date().toISOString(),
    purpose: 'Pre-import state for College Scorecard TDD verification'
  };

  // Test 1: Get total school count
  console.log('1️⃣  Counting schools...');
  const { data: schools, error: countError } = await supabase
    .from('schools')
    .select('*')
    .order('id');

  if (countError) {
    console.error('❌ Error fetching schools:', countError.message);
    process.exit(1);
  }

  baseline.total_schools = schools.length;
  console.log(`   ✅ Total schools: ${baseline.total_schools}`);
  console.log();

  // Test 2: Check schema (verify required columns exist)
  console.log('2️⃣  Verifying schema...');
  const requiredColumns = [
    'id', 'name', 'acceptance_rate', 'sat_25th', 'sat_75th',
    'act_25th', 'act_75th', 'gpa_lower', 'gpa_upper',
    'enrollment', 'city', 'state', 'type'
  ];

  const sampleSchool = schools[0] || {};
  const missingColumns = requiredColumns.filter(col => !(col in sampleSchool));

  if (missingColumns.length > 0) {
    console.error(`   ❌ Missing columns: ${missingColumns.join(', ')}`);
    process.exit(1);
  }

  baseline.schema_verified = true;
  baseline.columns = Object.keys(sampleSchool);
  console.log(`   ✅ Schema verified (${baseline.columns.length} columns)`);
  console.log();

  // Test 3: Capture sample schools for regression testing
  console.log('3️⃣  Capturing sample schools...');
  const topSchools = ['Yale University', 'Harvard University', 'Stanford University',
                      'MIT', 'Princeton University'];

  baseline.sample_schools = schools
    .filter(s => topSchools.some(name => s.name && s.name.includes(name)))
    .slice(0, 5);

  console.log(`   ✅ Captured ${baseline.sample_schools.length} sample schools:`);
  baseline.sample_schools.forEach(s => {
    console.log(`      - ${s.name} (ID: ${s.id})`);
  });
  console.log();

  // Test 4: Calculate field coverage
  console.log('4️⃣  Analyzing field coverage...');
  baseline.field_coverage = {};

  const fieldsToCheck = [
    'acceptance_rate', 'sat_25th', 'sat_75th',
    'act_25th', 'act_75th', 'enrollment',
    'gpa_lower', 'gpa_upper', 'city', 'state'
  ];

  fieldsToCheck.forEach(field => {
    const nonNull = schools.filter(s => s[field] !== null && s[field] !== undefined).length;
    const nullCount = schools.length - nonNull;
    const percentage = (nonNull / schools.length * 100).toFixed(1);

    baseline.field_coverage[field] = {
      non_null: nonNull,
      null: nullCount,
      percentage: parseFloat(percentage)
    };

    console.log(`   ${field.padEnd(20)}: ${nonNull.toString().padStart(4)} / ${schools.length} (${percentage}%)`);
  });
  console.log();

  // Test 5: Calculate data ranges
  console.log('5️⃣  Calculating data ranges...');
  baseline.data_ranges = {};

  // Acceptance rate
  const withAcceptance = schools.filter(s => s.acceptance_rate !== null);
  if (withAcceptance.length > 0) {
    const acceptanceRates = withAcceptance.map(s => s.acceptance_rate);
    baseline.data_ranges.acceptance_rate = {
      min: Math.min(...acceptanceRates),
      max: Math.max(...acceptanceRates),
      avg: (acceptanceRates.reduce((a, b) => a + b, 0) / acceptanceRates.length).toFixed(2)
    };
    console.log(`   Acceptance Rate: ${baseline.data_ranges.acceptance_rate.min}% - ${baseline.data_ranges.acceptance_rate.max}% (avg: ${baseline.data_ranges.acceptance_rate.avg}%)`);
  }

  // SAT scores
  const withSAT = schools.filter(s => s.sat_25th !== null && s.sat_75th !== null);
  if (withSAT.length > 0) {
    const sat25 = withSAT.map(s => s.sat_25th);
    const sat75 = withSAT.map(s => s.sat_75th);
    baseline.data_ranges.sat_25th = {
      min: Math.min(...sat25),
      max: Math.max(...sat25),
      avg: (sat25.reduce((a, b) => a + b, 0) / sat25.length).toFixed(0)
    };
    baseline.data_ranges.sat_75th = {
      min: Math.min(...sat75),
      max: Math.max(...sat75),
      avg: (sat75.reduce((a, b) => a + b, 0) / sat75.length).toFixed(0)
    };
    console.log(`   SAT 25th: ${baseline.data_ranges.sat_25th.min} - ${baseline.data_ranges.sat_25th.max} (avg: ${baseline.data_ranges.sat_25th.avg})`);
    console.log(`   SAT 75th: ${baseline.data_ranges.sat_75th.min} - ${baseline.data_ranges.sat_75th.max} (avg: ${baseline.data_ranges.sat_75th.avg})`);
  }

  // ACT scores
  const withACT = schools.filter(s => s.act_25th !== null && s.act_75th !== null);
  if (withACT.length > 0) {
    const act25 = withACT.map(s => s.act_25th);
    const act75 = withACT.map(s => s.act_75th);
    baseline.data_ranges.act_25th = {
      min: Math.min(...act25),
      max: Math.max(...act25),
      avg: (act25.reduce((a, b) => a + b, 0) / act25.length).toFixed(1)
    };
    baseline.data_ranges.act_75th = {
      min: Math.min(...act75),
      max: Math.max(...act75),
      avg: (act75.reduce((a, b) => a + b, 0) / act75.length).toFixed(1)
    };
    console.log(`   ACT 25th: ${baseline.data_ranges.act_25th.min} - ${baseline.data_ranges.act_25th.max} (avg: ${baseline.data_ranges.act_25th.avg})`);
    console.log(`   ACT 75th: ${baseline.data_ranges.act_75th.min} - ${baseline.data_ranges.act_75th.max} (avg: ${baseline.data_ranges.act_75th.avg})`);
  }

  // Enrollment
  const withEnrollment = schools.filter(s => s.enrollment !== null);
  if (withEnrollment.length > 0) {
    const enrollments = withEnrollment.map(s => s.enrollment);
    baseline.data_ranges.enrollment = {
      min: Math.min(...enrollments),
      max: Math.max(...enrollments),
      avg: Math.round(enrollments.reduce((a, b) => a + b, 0) / enrollments.length)
    };
    console.log(`   Enrollment: ${baseline.data_ranges.enrollment.min} - ${baseline.data_ranges.enrollment.max} (avg: ${baseline.data_ranges.enrollment.avg})`);
  }
  console.log();

  // Test 6: Identify data quality issues
  console.log('6️⃣  Identifying data quality issues...');
  baseline.data_quality_issues = {};

  // Check for suspicious acceptance rates
  const suspiciousAcceptance = schools.filter(s =>
    s.acceptance_rate !== null && (s.acceptance_rate < 0.1 || s.acceptance_rate > 99.9)
  );
  baseline.data_quality_issues.suspicious_acceptance_rates = suspiciousAcceptance.length;
  console.log(`   ⚠️  Suspicious acceptance rates (<0.1% or >99.9%): ${suspiciousAcceptance.length}`);

  // Check for invalid SAT ranges
  const invalidSAT = schools.filter(s =>
    s.sat_25th !== null && s.sat_75th !== null && s.sat_25th > s.sat_75th
  );
  baseline.data_quality_issues.invalid_sat_ranges = invalidSAT.length;
  console.log(`   ⚠️  Invalid SAT ranges (25th > 75th): ${invalidSAT.length}`);

  // Check for invalid ACT ranges
  const invalidACT = schools.filter(s =>
    s.act_25th !== null && s.act_75th !== null && s.act_25th > s.act_75th
  );
  baseline.data_quality_issues.invalid_act_ranges = invalidACT.length;
  console.log(`   ⚠️  Invalid ACT ranges (25th > 75th): ${invalidACT.length}`);

  // Check for NaN values (data type issues)
  const nanFields = fieldsToCheck.filter(field => {
    return schools.some(s => isNaN(s[field]) && s[field] !== null && s[field] !== undefined);
  });
  baseline.data_quality_issues.nan_fields = nanFields;
  if (nanFields.length > 0) {
    console.log(`   ⚠️  Fields with NaN values: ${nanFields.join(', ')}`);
  }

  console.log();

  // Save baseline to file
  const outputPath = path.join(__dirname, '../data/scorecard_import_baseline.json');
  fs.writeFileSync(outputPath, JSON.stringify(baseline, null, 2));

  console.log('='.repeat(80));
  console.log('✅ BASELINE CAPTURED SUCCESSFULLY');
  console.log('='.repeat(80));
  console.log();
  console.log(`📁 Saved to: ${path.basename(outputPath)}`);
  console.log();
  console.log('📋 Summary:');
  console.log(`   Total Schools: ${baseline.total_schools}`);
  console.log(`   Data Coverage: ${baseline.field_coverage.acceptance_rate?.percentage || 0}% acceptance rate`);
  console.log(`   Data Quality: ${Object.values(baseline.data_quality_issues).reduce((a, b) => {
    return a + (Array.isArray(b) ? b.length : b);
  }, 0)} issues identified`);
  console.log();
  console.log('🎯 Next Step:');
  console.log('   node scripts/test_scorecard_sample.cjs');
  console.log();
}

if (require.main === module) {
  captureBaseline()
    .then(() => process.exit(0))
    .catch(error => {
      console.error('\n❌ Error:', error.message);
      console.error(error.stack);
      process.exit(1);
    });
}

module.exports = { captureBaseline };
