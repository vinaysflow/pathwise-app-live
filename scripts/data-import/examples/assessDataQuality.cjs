/**
 * ============================================================================
 * Data Quality & Coverage Assessment
 * ============================================================================
 *
 * Comprehensive analysis of merged College Scorecard dataset
 * Assesses completeness, quality, and usability for MyPathWiz
 *
 * Usage:
 * node scripts/data-import/examples/assessDataQuality.cjs
 */

const fs = require('fs');
const path = require('path');

function assessDataQuality() {
  console.log('📊 MyPathWiz Data Quality & Coverage Assessment\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  // Load merged dataset
  const dataPath = path.join(__dirname, '../../../data/parsed/scorecard_merged_dataset.json');

  if (!fs.existsSync(dataPath)) {
    console.error('❌ ERROR: Merged dataset not found!');
    console.error(`Expected: ${dataPath}`);
    console.error('\nPlease run mergeDatasets.cjs first.');
    process.exit(1);
  }

  const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  const schools = data.schools;

  console.log(`📂 Dataset: scorecard_merged_dataset.json`);
  console.log(`📅 Merged: ${new Date(data.metadata.merged_at).toLocaleString()}`);
  console.log(`🎓 Total Schools: ${schools.length.toLocaleString()}\n`);

  // === CRITICAL FIELDS ANALYSIS ===
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('📋 CRITICAL FIELDS COVERAGE\n');

  const criticalFields = [
    { key: 'name', label: 'School Name', category: 'Identity' },
    { key: 'state', label: 'State', category: 'Identity' },
    { key: 'city', label: 'City', category: 'Identity' },
    { key: 'school_type', label: 'School Type', category: 'Identity' },
    { key: 'acceptance_rate', label: 'Acceptance Rate', category: 'Admissions' },
    { key: 'sat_average', label: 'SAT Average', category: 'Admissions' },
    { key: 'sat_25th', label: 'SAT 25th Percentile', category: 'Admissions' },
    { key: 'sat_75th', label: 'SAT 75th Percentile', category: 'Admissions' },
    { key: 'act_25th', label: 'ACT 25th Percentile', category: 'Admissions' },
    { key: 'act_75th', label: 'ACT 75th Percentile', category: 'Admissions' },
    { key: 'tuition_in_state', label: 'In-State Tuition', category: 'Cost' },
    { key: 'tuition_out_state', label: 'Out-of-State Tuition', category: 'Cost' },
    { key: 'room_board', label: 'Room & Board', category: 'Cost' },
    { key: 'net_price_public', label: 'Net Price (Public)', category: 'Cost' },
    { key: 'net_price_private', label: 'Net Price (Private)', category: 'Cost' },
    { key: 'graduation_rate_4yr', label: '4-Year Graduation Rate', category: 'Outcomes' },
    { key: 'median_earnings_10yr', label: 'Median Earnings (10yr)', category: 'Outcomes' },
    { key: 'total_enrollment', label: 'Total Enrollment', category: 'Size' }
  ];

  const categories = ['Identity', 'Admissions', 'Cost', 'Outcomes', 'Size'];

  categories.forEach(category => {
    console.log(`━━━ ${category} Fields ━━━`);
    const categoryFields = criticalFields.filter(f => f.category === category);

    categoryFields.forEach(field => {
      const count = schools.filter(s =>
        s[field.key] !== null &&
        s[field.key] !== undefined &&
        s[field.key] !== ''
      ).length;
      const pct = ((count / schools.length) * 100).toFixed(1);
      const status = getStatusIcon(parseFloat(pct));

      console.log(`  ${status} ${field.label.padEnd(28)} ${count.toString().padStart(5)} (${pct.padStart(5)}%)`);
    });
    console.log('');
  });

  // === DATA QUALITY SCORE DISTRIBUTION ===
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('🎯 DATA QUALITY SCORE DISTRIBUTION\n');

  const qualityRanges = [
    { label: 'Excellent (90-100)', min: 90, max: 100, icon: '🟢' },
    { label: 'High (80-89)', min: 80, max: 89, icon: '🟢' },
    { label: 'Good (70-79)', min: 70, max: 79, icon: '🟡' },
    { label: 'Medium (60-69)', min: 60, max: 69, icon: '🟡' },
    { label: 'Low (50-59)', min: 50, max: 59, icon: '🟠' },
    { label: 'Poor (<50)', min: 0, max: 49, icon: '🔴' }
  ];

  qualityRanges.forEach(range => {
    const count = schools.filter(s =>
      s.data_quality_score >= range.min && s.data_quality_score <= range.max
    ).length;
    const pct = ((count / schools.length) * 100).toFixed(1);
    const bar = '█'.repeat(Math.round(parseFloat(pct) / 2));
    console.log(`  ${range.icon} ${range.label.padEnd(22)} ${count.toString().padStart(5)} (${pct.padStart(5)}%) ${bar}`);
  });

  const avgQuality = schools.reduce((sum, s) => sum + s.data_quality_score, 0) / schools.length;
  console.log(`\n  📊 Average Quality Score: ${avgQuality.toFixed(1)}/100`);
  console.log('');

  // === SCHOOL TYPE BREAKDOWN ===
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('🏫 SCHOOL TYPE BREAKDOWN\n');

  const typeBreakdown = {
    public: schools.filter(s => s.school_type === 'public'),
    private: schools.filter(s => s.school_type === 'private'),
    'for-profit': schools.filter(s => s.school_type === 'for-profit')
  };

  Object.entries(typeBreakdown).forEach(([type, schoolsList]) => {
    const count = schoolsList.length;
    const pct = ((count / schools.length) * 100).toFixed(1);
    const avgQualityType = schoolsList.reduce((sum, s) => sum + s.data_quality_score, 0) / count;

    console.log(`  ${type.toUpperCase().padEnd(12)} ${count.toString().padStart(5)} schools (${pct.padStart(5)}%) | Avg Quality: ${avgQualityType.toFixed(1)}/100`);

    // Field completeness by type
    const criticalFieldsShort = ['acceptance_rate', 'sat_average', 'tuition_in_state', 'median_earnings_10yr'];
    criticalFieldsShort.forEach(field => {
      const fieldCount = schoolsList.filter(s => s[field] !== null && s[field] !== undefined).length;
      const fieldPct = ((fieldCount / count) * 100).toFixed(0);
      const fieldLabel = field.replace(/_/g, ' ');
      console.log(`    • ${fieldLabel.padEnd(22)} ${fieldPct.padStart(3)}%`);
    });
    console.log('');
  });

  // === USABILITY ASSESSMENT ===
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('✅ USABILITY FOR MYPATHWIZ\n');

  // Schools with complete admissions data
  const completeAdmissions = schools.filter(s =>
    s.acceptance_rate !== null &&
    (s.sat_average !== null || s.act_25th !== null)
  );
  console.log(`  Admissions Matching:  ${completeAdmissions.length.toLocaleString()} schools (${((completeAdmissions.length / schools.length) * 100).toFixed(1)}%)`);

  // Schools with complete cost data
  const completeCost = schools.filter(s =>
    (s.tuition_in_state !== null || s.tuition_out_state !== null) &&
    (s.net_price_public !== null || s.net_price_private !== null)
  );
  console.log(`  Financial Fit:        ${completeCost.length.toLocaleString()} schools (${((completeCost.length / schools.length) * 100).toFixed(1)}%)`);

  // Schools with complete outcomes data
  const completeOutcomes = schools.filter(s =>
    s.graduation_rate_4yr !== null &&
    s.median_earnings_10yr !== null
  );
  console.log(`  ROI Analysis:         ${completeOutcomes.length.toLocaleString()} schools (${((completeOutcomes.length / schools.length) * 100).toFixed(1)}%)`);

  // Schools ready for full matching
  const readyForMatching = schools.filter(s =>
    s.acceptance_rate !== null &&
    (s.sat_average !== null || s.act_25th !== null) &&
    (s.tuition_in_state !== null || s.tuition_out_state !== null) &&
    s.data_quality_score >= 70
  );
  console.log(`  Full Matching Ready:  ${readyForMatching.length.toLocaleString()} schools (${((readyForMatching.length / schools.length) * 100).toFixed(1)}%)`);
  console.log('');

  // === TOP ISSUES & GAPS ===
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('⚠️  TOP DATA GAPS\n');

  const gaps = [
    {
      field: 'acceptance_rate',
      label: 'Acceptance Rate',
      missing: schools.filter(s => s.acceptance_rate === null).length,
      impact: 'High - Core matching metric'
    },
    {
      field: 'sat_average',
      label: 'SAT Scores',
      missing: schools.filter(s => s.sat_average === null && s.sat_25th === null).length,
      impact: 'High - Core matching metric'
    },
    {
      field: 'tuition_in_state',
      label: 'Tuition Data',
      missing: schools.filter(s => s.tuition_in_state === null && s.tuition_out_state === null).length,
      impact: 'High - Financial fit'
    },
    {
      field: 'graduation_rate_4yr',
      label: 'Graduation Rate',
      missing: schools.filter(s => s.graduation_rate_4yr === null).length,
      impact: 'Medium - Outcomes metric'
    },
    {
      field: 'median_earnings_10yr',
      label: 'Earnings Data',
      missing: schools.filter(s => s.median_earnings_10yr === null).length,
      impact: 'Medium - ROI analysis'
    }
  ];

  gaps.sort((a, b) => b.missing - a.missing);

  gaps.forEach((gap, i) => {
    const pct = ((gap.missing / schools.length) * 100).toFixed(1);
    console.log(`  ${i + 1}. ${gap.label.padEnd(20)} ${gap.missing.toString().padStart(5)} missing (${pct.padStart(5)}%)`);
    console.log(`     Impact: ${gap.impact}`);
    console.log('');
  });

  // === RECOMMENDATIONS ===
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('💡 RECOMMENDATIONS\n');

  const recommendations = [];

  // Check acceptance rate coverage
  const acceptancePct = ((schools.filter(s => s.acceptance_rate !== null).length / schools.length) * 100);
  if (acceptancePct < 50) {
    recommendations.push({
      priority: 'HIGH',
      issue: 'Low acceptance rate coverage (30.3%)',
      solution: 'Scrape Common Data Set (CDS) files from university websites',
      benefit: 'Could add 2,000+ schools to matching algorithm'
    });
  }

  // Check SAT coverage
  const satPct = ((schools.filter(s => s.sat_average !== null || s.sat_25th !== null).length / schools.length) * 100);
  if (satPct < 30) {
    recommendations.push({
      priority: 'HIGH',
      issue: 'Low SAT score coverage (16.7%)',
      solution: 'Use ACT scores as fallback, scrape CDS files',
      benefit: 'Essential for admissions matching'
    });
  }

  // Check quality distribution
  const lowQualityPct = ((schools.filter(s => s.data_quality_score < 50).length / schools.length) * 100);
  if (lowQualityPct > 30) {
    recommendations.push({
      priority: 'MEDIUM',
      issue: `${lowQualityPct.toFixed(1)}% schools have poor data quality (<50)`,
      solution: 'Filter out low-quality schools or mark as "Limited Data"',
      benefit: 'Better user experience, more accurate matching'
    });
  }

  // Check earnings coverage improvement
  const earningsPct = ((schools.filter(s => s.median_earnings_10yr !== null).length / schools.length) * 100);
  if (earningsPct > 75) {
    recommendations.push({
      priority: 'SUCCESS',
      issue: `Excellent earnings coverage (${earningsPct.toFixed(1)}%)`,
      solution: 'Merge was successful - no action needed',
      benefit: 'ROI analysis available for most schools'
    });
  }

  recommendations.forEach((rec, i) => {
    const icon = rec.priority === 'HIGH' ? '🔴' : rec.priority === 'MEDIUM' ? '🟡' : '🟢';
    console.log(`  ${icon} ${rec.priority} PRIORITY`);
    console.log(`     Issue:    ${rec.issue}`);
    console.log(`     Solution: ${rec.solution}`);
    console.log(`     Benefit:  ${rec.benefit}`);
    console.log('');
  });

  // === SUMMARY ===
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('📊 SUMMARY\n');

  const readyPct = ((readyForMatching.length / schools.length) * 100).toFixed(1);
  console.log(`  ✅ ${readyForMatching.length.toLocaleString()} schools (${readyPct}%) ready for full matching`);
  console.log(`  📈 Average data quality: ${avgQuality.toFixed(1)}/100`);
  console.log(`  🎯 ${completeAdmissions.length.toLocaleString()} schools have complete admissions data`);
  console.log(`  💰 ${completeCost.length.toLocaleString()} schools have complete cost data`);
  console.log(`  🎓 ${completeOutcomes.length.toLocaleString()} schools have complete outcomes data`);
  console.log('');

  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

function getStatusIcon(percentage) {
  if (percentage >= 90) return '🟢';
  if (percentage >= 70) return '🟡';
  if (percentage >= 50) return '🟠';
  return '🔴';
}

// Run if called directly
if (require.main === module) {
  assessDataQuality();
}

module.exports = { assessDataQuality };
