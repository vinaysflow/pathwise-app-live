/**
 * ============================================================================
 * Baseline Metrics Test - TDD No-Regression Verification
 * ============================================================================
 *
 * Establishes baseline metrics BEFORE CDS scraping to:
 * 1. Document current data quality state
 * 2. Enable post-scrape comparison
 * 3. Verify no data loss or regression
 *
 * Usage:
 *   node scripts/test_baseline_metrics.cjs                  # Capture baseline
 *   node scripts/test_baseline_metrics.cjs --compare        # Compare after scrape
 */

// Load environment variables
require('dotenv').config();

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Supabase configuration
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://ddrvxtyhgrvwdkfrqzwk.supabase.co';
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRkcnZ4dHloZ3J2d2RrZnJxendrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzMzNjgxODQsImV4cCI6MjA0ODk0NDE4NH0.nB1hnV_1qV98Xw2WOGVO37iZtJOd2rQLiNMBWkFdlS0';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const BASELINE_FILE = path.join(__dirname, '../data/baseline_metrics.json');
const BACKUP_FILE = path.join(__dirname, '../data/schools_backup_pre_cds_scrape.json');

/**
 * Calculate comprehensive data quality metrics
 */
async function calculateMetrics() {
  console.log('📊 Calculating baseline metrics...\n');

  try {
    // Fetch all schools
    const { data: schools, error } = await supabase
      .from('schools')
      .select('*')
      .order('id');

    if (error) throw error;

    if (!schools || schools.length === 0) {
      throw new Error('No schools found in database');
    }

    console.log(`✓ Fetched ${schools.length} schools\n`);

    // Calculate metrics
    const metrics = {
      timestamp: new Date().toISOString(),
      total_schools: schools.length,

      // Core data availability
      schools_with_acceptance_rate: schools.filter(s => s.acceptance_rate !== null).length,
      schools_with_sat_25th: schools.filter(s => s.sat_25th !== null).length,
      schools_with_sat_75th: schools.filter(s => s.sat_75th !== null).length,
      schools_with_sat_average: schools.filter(s => s.sat_average !== null).length,
      schools_with_act_25th: schools.filter(s => s.act_25th !== null).length,
      schools_with_act_75th: schools.filter(s => s.act_75th !== null).length,
      schools_with_enrollment: schools.filter(s => s.total_enrollment !== null).length,
      schools_with_gpa_lower: schools.filter(s => s.gpa_lower !== null).length,
      schools_with_gpa_upper: schools.filter(s => s.gpa_upper !== null).length,

      // Coverage percentages
      acceptance_rate_coverage: 0,
      sat_score_coverage: 0,
      act_score_coverage: 0,
      test_score_coverage: 0,
      enrollment_coverage: 0,
      gpa_coverage: 0,

      // Data quality scores
      avg_acceptance_rate: 0,
      avg_sat_average: 0,
      avg_act_composite: 0,
      avg_enrollment: 0,

      // Validation checks
      validation: {
        duplicate_ids: [],
        invalid_acceptance_rates: [],
        invalid_sat_scores: [],
        invalid_act_scores: [],
        missing_required_fields: []
      }
    };

    // Calculate coverage percentages
    metrics.acceptance_rate_coverage = (metrics.schools_with_acceptance_rate / metrics.total_schools * 100).toFixed(1);
    metrics.sat_score_coverage = (metrics.schools_with_sat_average / metrics.total_schools * 100).toFixed(1);
    metrics.act_score_coverage = (metrics.schools_with_act_25th / metrics.total_schools * 100).toFixed(1);

    // Test score coverage (either SAT or ACT)
    const schoolsWithTestScores = schools.filter(s =>
      s.sat_average !== null || s.act_25th !== null
    ).length;
    metrics.test_score_coverage = (schoolsWithTestScores / metrics.total_schools * 100).toFixed(1);

    metrics.enrollment_coverage = (metrics.schools_with_enrollment / metrics.total_schools * 100).toFixed(1);
    metrics.gpa_coverage = (metrics.schools_with_gpa_lower / metrics.total_schools * 100).toFixed(1);

    // Calculate averages (excluding nulls)
    const schoolsWithAcceptanceRate = schools.filter(s => s.acceptance_rate !== null);
    if (schoolsWithAcceptanceRate.length > 0) {
      const sum = schoolsWithAcceptanceRate.reduce((acc, s) => acc + s.acceptance_rate, 0);
      metrics.avg_acceptance_rate = (sum / schoolsWithAcceptanceRate.length).toFixed(1);
    }

    const schoolsWithSAT = schools.filter(s => s.sat_average !== null);
    if (schoolsWithSAT.length > 0) {
      const sum = schoolsWithSAT.reduce((acc, s) => acc + s.sat_average, 0);
      metrics.avg_sat_average = Math.round(sum / schoolsWithSAT.length);
    }

    const schoolsWithACT = schools.filter(s => s.act_25th !== null && s.act_75th !== null);
    if (schoolsWithACT.length > 0) {
      const sum = schoolsWithACT.reduce((acc, s) => acc + (s.act_25th + s.act_75th) / 2, 0);
      metrics.avg_act_composite = (sum / schoolsWithACT.length).toFixed(1);
    }

    const schoolsWithEnrollment = schools.filter(s => s.total_enrollment !== null);
    if (schoolsWithEnrollment.length > 0) {
      const sum = schoolsWithEnrollment.reduce((acc, s) => acc + s.total_enrollment, 0);
      metrics.avg_enrollment = Math.round(sum / schoolsWithEnrollment.length);
    }

    // Validation checks
    const idCounts = {};
    schools.forEach(school => {
      // Check for duplicate IDs
      if (idCounts[school.id]) {
        metrics.validation.duplicate_ids.push(school.id);
      }
      idCounts[school.id] = true;

      // Check acceptance rates
      if (school.acceptance_rate !== null && (school.acceptance_rate < 0 || school.acceptance_rate > 100)) {
        metrics.validation.invalid_acceptance_rates.push({
          id: school.id,
          name: school.name,
          value: school.acceptance_rate
        });
      }

      // Check SAT scores
      if (school.sat_25th !== null && (school.sat_25th < 400 || school.sat_25th > 1600)) {
        metrics.validation.invalid_sat_scores.push({
          id: school.id,
          name: school.name,
          field: 'sat_25th',
          value: school.sat_25th
        });
      }
      if (school.sat_75th !== null && (school.sat_75th < 400 || school.sat_75th > 1600)) {
        metrics.validation.invalid_sat_scores.push({
          id: school.id,
          name: school.name,
          field: 'sat_75th',
          value: school.sat_75th
        });
      }

      // Check ACT scores
      if (school.act_25th !== null && (school.act_25th < 1 || school.act_25th > 36)) {
        metrics.validation.invalid_act_scores.push({
          id: school.id,
          name: school.name,
          field: 'act_25th',
          value: school.act_25th
        });
      }
      if (school.act_75th !== null && (school.act_75th < 1 || school.act_75th > 36)) {
        metrics.validation.invalid_act_scores.push({
          id: school.id,
          name: school.name,
          field: 'act_75th',
          value: school.act_75th
        });
      }

      // Check required fields
      if (!school.name || !school.id) {
        metrics.validation.missing_required_fields.push({
          id: school.id,
          name: school.name || 'MISSING_NAME'
        });
      }
    });

    return { metrics, schools };

  } catch (error) {
    console.error('❌ Error calculating metrics:', error.message);
    throw error;
  }
}

/**
 * Display metrics in a readable format
 */
function displayMetrics(metrics) {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📊 BASELINE METRICS');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  console.log(`🏫 Total Schools: ${metrics.total_schools}\n`);

  console.log('📈 DATA COVERAGE:');
  console.log(`  Acceptance Rate:  ${metrics.acceptance_rate_coverage}% (${metrics.schools_with_acceptance_rate} schools)`);
  console.log(`  SAT Scores:       ${metrics.sat_score_coverage}% (${metrics.schools_with_sat_average} schools)`);
  console.log(`  ACT Scores:       ${metrics.act_score_coverage}% (${metrics.schools_with_act_25th} schools)`);
  console.log(`  Test Scores:      ${metrics.test_score_coverage}% (either SAT or ACT)`);
  console.log(`  Enrollment:       ${metrics.enrollment_coverage}% (${metrics.schools_with_enrollment} schools)`);
  console.log(`  GPA Range:        ${metrics.gpa_coverage}% (${metrics.schools_with_gpa_lower} schools)\n`);

  console.log('📊 AVERAGE VALUES (where available):');
  console.log(`  Acceptance Rate:  ${metrics.avg_acceptance_rate}%`);
  console.log(`  SAT Average:      ${metrics.avg_sat_average}`);
  console.log(`  ACT Composite:    ${metrics.avg_act_composite}`);
  console.log(`  Enrollment:       ${metrics.avg_enrollment.toLocaleString()} students\n`);

  console.log('✅ VALIDATION:');
  console.log(`  Duplicate IDs:            ${metrics.validation.duplicate_ids.length}`);
  console.log(`  Invalid Acceptance Rates: ${metrics.validation.invalid_acceptance_rates.length}`);
  console.log(`  Invalid SAT Scores:       ${metrics.validation.invalid_sat_scores.length}`);
  console.log(`  Invalid ACT Scores:       ${metrics.validation.invalid_act_scores.length}`);
  console.log(`  Missing Required Fields:  ${metrics.validation.missing_required_fields.length}\n`);

  // Show validation issues if any
  if (metrics.validation.invalid_acceptance_rates.length > 0) {
    console.log('⚠️  Invalid Acceptance Rates:');
    metrics.validation.invalid_acceptance_rates.slice(0, 5).forEach(item => {
      console.log(`    ${item.name}: ${item.value}%`);
    });
    if (metrics.validation.invalid_acceptance_rates.length > 5) {
      console.log(`    ... and ${metrics.validation.invalid_acceptance_rates.length - 5} more\n`);
    }
  }

  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

/**
 * Compare current metrics with baseline
 */
function compareMetrics(baseline, current) {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🔄 COMPARISON: BEFORE vs AFTER CDS SCRAPE');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  const comparisons = [
    {
      metric: 'Total Schools',
      before: baseline.total_schools,
      after: current.total_schools,
      critical: true
    },
    {
      metric: 'Acceptance Rate Coverage',
      before: parseFloat(baseline.acceptance_rate_coverage),
      after: parseFloat(current.acceptance_rate_coverage),
      unit: '%'
    },
    {
      metric: 'SAT Score Coverage',
      before: parseFloat(baseline.sat_score_coverage),
      after: parseFloat(current.sat_score_coverage),
      unit: '%'
    },
    {
      metric: 'ACT Score Coverage',
      before: parseFloat(baseline.act_score_coverage),
      after: parseFloat(current.act_score_coverage),
      unit: '%'
    },
    {
      metric: 'Test Score Coverage',
      before: parseFloat(baseline.test_score_coverage),
      after: parseFloat(current.test_score_coverage),
      unit: '%',
      target: 50
    },
    {
      metric: 'Enrollment Coverage',
      before: parseFloat(baseline.enrollment_coverage),
      after: parseFloat(current.enrollment_coverage),
      unit: '%'
    }
  ];

  let hasRegressions = false;
  let improvements = 0;

  comparisons.forEach(comp => {
    const diff = comp.after - comp.before;
    const diffStr = diff >= 0 ? `+${diff.toFixed(1)}` : diff.toFixed(1);
    const unit = comp.unit || '';

    let status = '✅';
    if (comp.critical && diff !== 0) {
      status = '❌ REGRESSION';
      hasRegressions = true;
    } else if (diff > 0) {
      status = '📈 IMPROVED';
      improvements++;
    } else if (diff < 0) {
      status = '⚠️  DECREASED';
      hasRegressions = true;
    } else {
      status = '➡️  UNCHANGED';
    }

    console.log(`${comp.metric}:`);
    console.log(`  Before: ${comp.before}${unit}`);
    console.log(`  After:  ${comp.after}${unit}`);
    console.log(`  Change: ${diffStr}${unit}`);
    console.log(`  Status: ${status}`);

    if (comp.target && comp.after >= comp.target) {
      console.log(`  🎯 TARGET MET (>= ${comp.target}%)`);
    } else if (comp.target) {
      console.log(`  ⏳ Target: ${comp.target}% (${(comp.target - comp.after).toFixed(1)}% to go)`);
    }

    console.log();
  });

  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  if (hasRegressions) {
    console.log('❌ REGRESSIONS DETECTED - Review required!\n');
    return false;
  } else if (improvements > 0) {
    console.log(`✅ SUCCESS - ${improvements} metrics improved, no regressions!\n`);
    return true;
  } else {
    console.log('➡️  NO CHANGES - Data unchanged\n');
    return true;
  }
}

/**
 * Save metrics to file
 */
function saveMetrics(metrics, filepath) {
  fs.writeFileSync(filepath, JSON.stringify(metrics, null, 2));
  console.log(`✓ Saved metrics to ${path.basename(filepath)}\n`);
}

/**
 * Save schools backup
 */
function saveBackup(schools, filepath) {
  fs.writeFileSync(filepath, JSON.stringify(schools, null, 2));
  console.log(`✓ Saved backup of ${schools.length} schools to ${path.basename(filepath)}\n`);
}

/**
 * Main execution
 */
async function main() {
  const isCompare = process.argv.includes('--compare');

  try {
    if (isCompare) {
      // Compare mode: load baseline and compare with current
      if (!fs.existsSync(BASELINE_FILE)) {
        console.error('❌ No baseline metrics found. Run without --compare first.\n');
        process.exit(1);
      }

      console.log('📊 Loading baseline metrics...\n');
      const baseline = JSON.parse(fs.readFileSync(BASELINE_FILE, 'utf8'));

      console.log(`Baseline captured: ${baseline.timestamp}\n`);

      const { metrics: current } = await calculateMetrics();

      displayMetrics(current);

      const success = compareMetrics(baseline, current);

      if (!success) {
        console.log('❌ VALIDATION FAILED - Regressions detected\n');
        process.exit(1);
      }

      console.log('✅ VALIDATION PASSED - No regressions\n');
      process.exit(0);

    } else {
      // Baseline mode: capture current state
      const { metrics, schools } = await calculateMetrics();

      displayMetrics(metrics);

      // Ensure data directory exists
      const dataDir = path.join(__dirname, '../data');
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }

      saveMetrics(metrics, BASELINE_FILE);
      saveBackup(schools, BACKUP_FILE);

      console.log('✅ Baseline captured successfully!\n');
      console.log('Next steps:');
      console.log('  1. Run CDS scraper: node scripts/runProductionScrape.cjs');
      console.log('  2. Compare results: node scripts/test_baseline_metrics.cjs --compare\n');

      process.exit(0);
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = { calculateMetrics, compareMetrics };
