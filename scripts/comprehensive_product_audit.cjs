/**
 * Comprehensive Product Audit
 *
 * Complete analysis of MyPathWiz product, database, and data quality
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function comprehensiveAudit() {
  console.log('🔍 MYPATHWIZ COMPREHENSIVE PRODUCT AUDIT');
  console.log('='.repeat(80));
  console.log(`Audit Date: ${new Date().toLocaleString()}`);
  console.log('='.repeat(80));
  console.log();

  const report = {
    timestamp: new Date().toISOString(),
    database: {},
    data_quality: {},
    feature_readiness: {},
    gaps_and_recommendations: []
  };

  // ============================================================================
  // 1. DATABASE SCHEMA AUDIT
  // ============================================================================
  console.log('📊 1. DATABASE SCHEMA AUDIT');
  console.log('-'.repeat(80));

  const { data: schoolSample, error: schemaError } = await supabase
    .from('schools')
    .select('*')
    .limit(1);

  if (schemaError) {
    console.error('Error:', schemaError.message);
    process.exit(1);
  }

  const allColumns = Object.keys(schoolSample[0]);
  console.log(`   Total Columns: ${allColumns.length}`);

  const columnCategories = {
    'Basic Info': ['id', 'name', 'location', 'city', 'state', 'state_code', 'zip_code', 'type', 'setting', 'size', 'locale'],
    'Admissions': ['acceptance_rate', 'sat_25th', 'sat_75th', 'act_25th', 'act_75th', 'gpa_lower', 'gpa_upper', 'sat_25th_reading', 'sat_75th_reading', 'sat_25th_math', 'sat_75th_math'],
    'Financial': ['tuition_in_state', 'tuition_out_of_state', 'net_price_public', 'net_price_private', 'cost_of_attendance', 'net_price_0_30k', 'net_price_30_48k', 'net_price_48_75k', 'net_price_75_110k', 'net_price_110k_plus', 'total_cost_of_attendance', 'average_net_price', 'median_debt_at_graduation', 'financial_aid_generosity'],
    'Outcomes': ['graduation_rate', 'retention_rate', 'completion_rate_4yr', 'pct_with_federal_loans', 'pct_students_pell_grant', 'pct_undergrads_federal_loan', 'median_earnings_10yr'],
    'Academic': ['enrollment', 'top_majors', 'academic_programs', 'strengths', 'instructional_expenditure_per_fte'],
    'IDs': ['college_scorecard_id', 'ipeds_id', 'nces_id']
  };

  report.database.total_columns = allColumns.length;
  report.database.categories = {};

  Object.entries(columnCategories).forEach(([category, fields]) => {
    const existing = fields.filter(f => allColumns.includes(f));
    const missing = fields.filter(f => !allColumns.includes(f));
    console.log(`\n   ${category}:`);
    console.log(`      Existing: ${existing.length}/${fields.length}`);
    if (missing.length > 0) {
      console.log(`      Missing: ${missing.join(', ')}`);
    }
    report.database.categories[category] = {
      total: fields.length,
      existing: existing.length,
      missing: missing
    };
  });

  console.log();

  // ============================================================================
  // 2. DATA QUALITY AUDIT
  // ============================================================================
  console.log('\n📈 2. DATA QUALITY AUDIT');
  console.log('-'.repeat(80));

  const { data: allSchools } = await supabase
    .from('schools')
    .select('*')
    .order('id');

  const totalSchools = allSchools.length;
  console.log(`   Total Schools: ${totalSchools}`);
  console.log();

  // Critical fields for matching
  const criticalFields = [
    { field: 'acceptance_rate', category: 'Admissions', weight: 'CRITICAL' },
    { field: 'sat_25th', category: 'Admissions', weight: 'CRITICAL' },
    { field: 'sat_75th', category: 'Admissions', weight: 'CRITICAL' },
    { field: 'act_25th', category: 'Admissions', weight: 'HIGH' },
    { field: 'act_75th', category: 'Admissions', weight: 'HIGH' },
    { field: 'gpa_lower', category: 'Admissions', weight: 'CRITICAL' },
    { field: 'gpa_upper', category: 'Admissions', weight: 'CRITICAL' },
    { field: 'state', category: 'Basic Info', weight: 'CRITICAL' },
    { field: 'state_code', category: 'Basic Info', weight: 'CRITICAL' },
    { field: 'type', category: 'Basic Info', weight: 'CRITICAL' },
    { field: 'tuition_in_state', category: 'Financial', weight: 'CRITICAL' },
    { field: 'tuition_out_of_state', category: 'Financial', weight: 'CRITICAL' },
    { field: 'cost_of_attendance', category: 'Financial', weight: 'HIGH' },
    { field: 'net_price_public', category: 'Financial', weight: 'HIGH' },
    { field: 'net_price_private', category: 'Financial', weight: 'HIGH' },
    { field: 'graduation_rate', category: 'Financial', weight: 'HIGH' },
    { field: 'enrollment', category: 'Basic Info', weight: 'MEDIUM' },
    { field: 'location', category: 'Basic Info', weight: 'MEDIUM' }
  ];

  report.data_quality.fields = {};

  console.log('   Field Coverage:');
  console.log('   ' + '-'.repeat(76));

  criticalFields.forEach(({ field, category, weight }) => {
    const nonNull = allSchools.filter(s => {
      const value = s[field];
      if (value === null || value === undefined) return false;
      if (typeof value === 'string' && value.trim() === '') return false;
      if (Array.isArray(value) && value.length === 0) return false;
      return true;
    }).length;

    const pct = (nonNull / totalSchools * 100).toFixed(1);
    const missing = totalSchools - nonNull;
    const bar = '█'.repeat(Math.floor(parseFloat(pct) / 5));
    const weightIcon = weight === 'CRITICAL' ? '🔴' : weight === 'HIGH' ? '🟡' : '🟢';

    console.log(`   ${weightIcon} ${field.padEnd(30)} ${nonNull.toString().padStart(4)}/${totalSchools} (${pct.padStart(5)}%) ${bar}`);

    report.data_quality.fields[field] = {
      category,
      weight,
      coverage: parseFloat(pct),
      count: nonNull,
      missing
    };
  });

  console.log();

  // ============================================================================
  // 3. DATA QUALITY BY CATEGORY
  // ============================================================================
  console.log('\n📊 3. DATA QUALITY BY CATEGORY');
  console.log('-'.repeat(80));

  const categories = {
    'Admissions': ['acceptance_rate', 'sat_25th', 'sat_75th', 'act_25th', 'act_75th', 'gpa_lower', 'gpa_upper'],
    'Basic Info': ['name', 'state', 'state_code', 'type', 'location', 'enrollment'],
    'Financial': ['tuition_in_state', 'tuition_out_of_state', 'cost_of_attendance', 'net_price_public', 'net_price_private', 'graduation_rate'],
    'Outcomes': ['graduation_rate', 'retention_rate', 'median_earnings_10yr'],
    'Academic': ['top_majors', 'academic_programs', 'strengths']
  };

  report.data_quality.by_category = {};

  Object.entries(categories).forEach(([category, fields]) => {
    const coverages = fields.map(field => {
      const nonNull = allSchools.filter(s => {
        const value = s[field];
        if (value === null || value === undefined) return false;
        if (typeof value === 'string' && value.trim() === '') return false;
        if (Array.isArray(value) && value.length === 0) return false;
        return true;
      }).length;
      return (nonNull / totalSchools * 100);
    });

    const avgCoverage = coverages.reduce((a, b) => a + b, 0) / coverages.length;
    const grade = avgCoverage >= 90 ? 'A' : avgCoverage >= 80 ? 'B' : avgCoverage >= 70 ? 'C' : avgCoverage >= 60 ? 'D' : 'F';
    const gradeIcon = avgCoverage >= 90 ? '✅' : avgCoverage >= 70 ? '🟡' : '❌';

    console.log(`   ${gradeIcon} ${category.padEnd(20)} ${avgCoverage.toFixed(1).padStart(5)}% (Grade: ${grade})`);

    report.data_quality.by_category[category] = {
      average_coverage: parseFloat(avgCoverage.toFixed(1)),
      grade,
      fields: fields.length
    };
  });

  console.log();

  // ============================================================================
  // 4. FEATURE READINESS ASSESSMENT
  // ============================================================================
  console.log('\n🎯 4. FEATURE READINESS ASSESSMENT');
  console.log('-'.repeat(80));

  const features = [
    {
      name: 'Match Probability (Reach/Match/Safety)',
      required: ['acceptance_rate', 'sat_25th', 'sat_75th', 'gpa_lower', 'gpa_upper'],
      optional: ['act_25th', 'act_75th']
    },
    {
      name: 'In-State vs Out-of-State Filtering',
      required: ['state', 'state_code', 'type', 'tuition_in_state', 'tuition_out_of_state'],
      optional: []
    },
    {
      name: 'Financial Fit Calculation',
      required: ['cost_of_attendance', 'tuition_in_state', 'tuition_out_of_state'],
      optional: ['net_price_public', 'net_price_private', 'net_price_0_30k']
    },
    {
      name: 'Geographic Search',
      required: ['state', 'state_code', 'location'],
      optional: ['zip_code']
    },
    {
      name: 'Major-Based Matching',
      required: ['top_majors', 'academic_programs'],
      optional: ['strengths']
    },
    {
      name: 'Outcomes Filtering',
      required: ['graduation_rate', 'retention_rate'],
      optional: ['median_earnings_10yr', 'median_debt_at_graduation']
    }
  ];

  report.feature_readiness = {};

  features.forEach(feature => {
    const requiredCoverage = feature.required.map(field => {
      const nonNull = allSchools.filter(s => {
        const value = s[field];
        if (value === null || value === undefined) return false;
        if (typeof value === 'string' && value.trim() === '') return false;
        if (Array.isArray(value) && value.length === 0) return false;
        return true;
      }).length;
      return { field, coverage: (nonNull / totalSchools * 100) };
    });

    const avgRequired = requiredCoverage.reduce((sum, f) => sum + f.coverage, 0) / requiredCoverage.length;
    const minRequired = Math.min(...requiredCoverage.map(f => f.coverage));

    const status = minRequired >= 90 ? '✅ READY' :
                   minRequired >= 70 ? '🟡 PARTIAL' :
                   minRequired >= 50 ? '⚠️  LIMITED' : '❌ BLOCKED';

    console.log(`\n   ${status} ${feature.name}`);
    console.log(`      Required Fields Avg: ${avgRequired.toFixed(1)}%`);
    console.log(`      Minimum Coverage: ${minRequired.toFixed(1)}%`);

    const blockers = requiredCoverage.filter(f => f.coverage < 70);
    if (blockers.length > 0) {
      console.log(`      ⚠️  Blockers:`);
      blockers.forEach(b => {
        console.log(`         - ${b.field}: ${b.coverage.toFixed(1)}%`);
      });
    }

    report.feature_readiness[feature.name] = {
      status: status.includes('READY') ? 'READY' : status.includes('PARTIAL') ? 'PARTIAL' : status.includes('LIMITED') ? 'LIMITED' : 'BLOCKED',
      average_required_coverage: parseFloat(avgRequired.toFixed(1)),
      minimum_coverage: parseFloat(minRequired.toFixed(1)),
      blockers: blockers.map(b => ({ field: b.field, coverage: parseFloat(b.coverage.toFixed(1)) }))
    };
  });

  console.log();

  // ============================================================================
  // 5. TOP GAPS AND RECOMMENDATIONS
  // ============================================================================
  console.log('\n🎯 5. TOP DATA GAPS & RECOMMENDATIONS');
  console.log('-'.repeat(80));

  const gaps = [
    {
      field: 'GPA (gpa_lower, gpa_upper)',
      current: '0%',
      impact: 'CRITICAL',
      reason: 'Cannot calculate accurate match probability without GPA',
      recommendation: 'Manual entry for top 100 schools + CDS extraction where available',
      effort: '2-3 days',
      roi: 'HIGH'
    },
    {
      field: 'SAT/ACT scores',
      current: '47%',
      impact: 'CRITICAL',
      reason: '530 schools missing test scores - limits matching accuracy',
      recommendation: 'Manual entry for missing top schools + accept 47% as baseline',
      effort: '1-2 days',
      roi: 'MEDIUM'
    },
    {
      field: 'Academic Programs/Majors',
      current: '0%',
      impact: 'HIGH',
      reason: 'Cannot provide major-based recommendations',
      recommendation: 'Scrape from school websites or use IPEDS CIP code data',
      effort: '3-5 days',
      roi: 'HIGH'
    },
    {
      field: 'Location/City',
      current: '21%',
      impact: 'MEDIUM',
      reason: 'Geographic search limited',
      recommendation: 'Extract from College Scorecard CSV (CITY field)',
      effort: '2 hours',
      roi: 'HIGH'
    },
    {
      field: 'Retention Rate',
      current: '21%',
      impact: 'MEDIUM',
      reason: 'Quality metric for school evaluation',
      recommendation: 'Already in College Scorecard - re-import with retention field',
      effort: '1 hour',
      roi: 'MEDIUM'
    }
  ];

  gaps.forEach((gap, idx) => {
    const impactIcon = gap.impact === 'CRITICAL' ? '🔴' : gap.impact === 'HIGH' ? '🟡' : '🟢';
    console.log(`\n   ${idx + 1}. ${impactIcon} ${gap.field}`);
    console.log(`      Current Coverage: ${gap.current}`);
    console.log(`      Impact: ${gap.impact}`);
    console.log(`      Reason: ${gap.reason}`);
    console.log(`      Recommendation: ${gap.recommendation}`);
    console.log(`      Effort: ${gap.effort} | ROI: ${gap.roi}`);
  });

  report.gaps_and_recommendations = gaps;

  console.log();

  // ============================================================================
  // 6. OVERALL HEALTH SCORE
  // ============================================================================
  console.log('\n🏆 6. OVERALL PRODUCT HEALTH SCORE');
  console.log('-'.repeat(80));

  const healthMetrics = {
    'Database Completeness': Object.values(report.database.categories).reduce((sum, cat) => sum + (cat.existing / cat.total * 100), 0) / Object.keys(report.database.categories).length,
    'Critical Fields Coverage': Object.values(report.data_quality.fields).filter(f => f.weight === 'CRITICAL').reduce((sum, f) => sum + f.coverage, 0) / Object.values(report.data_quality.fields).filter(f => f.weight === 'CRITICAL').length,
    'Feature Readiness': Object.values(report.feature_readiness).filter(f => f.status === 'READY' || f.status === 'PARTIAL').length / Object.values(report.feature_readiness).length * 100,
    'Data Quality Grade': report.data_quality.by_category['Admissions'].average_coverage
  };

  Object.entries(healthMetrics).forEach(([metric, score]) => {
    const grade = score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : score >= 60 ? 'D' : 'F';
    const icon = score >= 80 ? '✅' : score >= 60 ? '🟡' : '❌';
    console.log(`   ${icon} ${metric.padEnd(30)} ${score.toFixed(1).padStart(5)}% (${grade})`);
  });

  const overallScore = Object.values(healthMetrics).reduce((a, b) => a + b, 0) / Object.values(healthMetrics).length;
  const overallGrade = overallScore >= 90 ? 'A' : overallScore >= 80 ? 'B' : overallScore >= 70 ? 'C' : overallScore >= 60 ? 'D' : 'F';

  console.log();
  console.log(`   🎯 OVERALL HEALTH SCORE: ${overallScore.toFixed(1)}% (Grade: ${overallGrade})`);

  report.overall_health = {
    score: parseFloat(overallScore.toFixed(1)),
    grade: overallGrade,
    metrics: healthMetrics
  };

  console.log();
  console.log('='.repeat(80));
  console.log('✅ Audit Complete');
  console.log();

  // Save report
  const fs = require('fs');
  const path = require('path');
  fs.writeFileSync(
    path.join(__dirname, '../COMPREHENSIVE_PRODUCT_AUDIT.json'),
    JSON.stringify(report, null, 2)
  );
  console.log('📄 Report saved to: COMPREHENSIVE_PRODUCT_AUDIT.json');
  console.log();
}

comprehensiveAudit()
  .then(() => process.exit(0))
  .catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
