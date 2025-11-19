/**
 * ============================================================================
 * Apply ACT to SAT Conversion to Dataset
 * ============================================================================
 *
 * Enhances merged dataset by converting ACT scores to SAT equivalents
 * Fills SAT data gaps using ACT scores
 *
 * Usage:
 * node scripts/data-import/examples/applyACTConversion.cjs
 */

const ACTSATConverter = require('../converters/actSatConverter.cjs');
const fs = require('fs');
const path = require('path');

async function main() {
  console.log('🎯 ACT to SAT Conversion\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  const converter = new ACTSATConverter();

  // Load merged dataset
  const dataPath = path.join(__dirname, '../../../data/parsed/scorecard_merged_dataset.json');

  if (!fs.existsSync(dataPath)) {
    console.error('❌ ERROR: Merged dataset not found!');
    console.error(`Expected: ${dataPath}`);
    console.error('\nPlease run mergeDatasets.cjs first.');
    process.exit(1);
  }

  console.log('📂 Loading merged dataset...');
  const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  const schools = data.schools;
  console.log(`✅ Loaded ${schools.length.toLocaleString()} schools\n`);

  // Analyze BEFORE conversion
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('📊 BEFORE CONVERSION\n');

  const beforeSAT = schools.filter(s =>
    (s.sat_average !== null && s.sat_average !== undefined) ||
    (s.sat_25th !== null && s.sat_25th !== undefined) ||
    (s.sat_75th !== null && s.sat_75th !== undefined)
  ).length;

  const beforeACT = schools.filter(s =>
    (s.act_25th !== null && s.act_25th !== undefined) ||
    (s.act_75th !== null && s.act_75th !== undefined)
  ).length;

  const beforeNeither = schools.filter(s => {
    const hasSAT = (s.sat_average !== null && s.sat_average !== undefined) ||
                   (s.sat_25th !== null && s.sat_25th !== undefined) ||
                   (s.sat_75th !== null && s.sat_75th !== undefined);
    const hasACT = (s.act_25th !== null && s.act_25th !== undefined) ||
                   (s.act_75th !== null && s.act_75th !== undefined);
    return !hasSAT && !hasACT;
  }).length;

  console.log(`  SAT Scores:        ${beforeSAT.toLocaleString()} schools (${((beforeSAT / schools.length) * 100).toFixed(1)}%)`);
  console.log(`  ACT Scores:        ${beforeACT.toLocaleString()} schools (${((beforeACT / schools.length) * 100).toFixed(1)}%)`);
  console.log(`  No Test Scores:    ${beforeNeither.toLocaleString()} schools (${((beforeNeither / schools.length) * 100).toFixed(1)}%)`);
  console.log('');

  // Apply conversion
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('🔄 Applying ACT-to-SAT Conversion...\n');

  const startTime = Date.now();
  const enhanced = converter.enhanceDataset(schools);
  const duration = ((Date.now() - startTime) / 1000).toFixed(2);

  console.log(`✅ Conversion complete in ${duration}s\n`);

  // Get conversion statistics
  const stats = converter.getConversionStats(enhanced);

  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('📊 AFTER CONVERSION\n');

  const afterSAT = enhanced.filter(s =>
    (s.sat_average !== null && s.sat_average !== undefined) ||
    (s.sat_25th !== null && s.sat_25th !== undefined) ||
    (s.sat_75th !== null && s.sat_75th !== undefined)
  ).length;

  console.log(`  SAT Scores (Original):     ${stats.had_sat_scores.toLocaleString()} schools (${((stats.had_sat_scores / schools.length) * 100).toFixed(1)}%)`);
  console.log(`  SAT Scores (Converted):    ${stats.converted_from_act.toLocaleString()} schools (${((stats.converted_from_act / schools.length) * 100).toFixed(1)}%)`);
  console.log(`  SAT Scores (Total):        ${afterSAT.toLocaleString()} schools (${((afterSAT / schools.length) * 100).toFixed(1)}%)`);
  console.log(`  No Test Scores:            ${stats.no_test_scores.toLocaleString()} schools (${((stats.no_test_scores / schools.length) * 100).toFixed(1)}%)`);
  console.log('');

  // Calculate improvement
  const improvement = afterSAT - beforeSAT;
  const improvementPct = ((improvement / schools.length) * 100).toFixed(1);

  console.log(`  📈 Improvement: +${improvement.toLocaleString()} schools (${improvementPct}%)`);
  console.log('');

  // Sample converted schools
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('🔍 SAMPLE CONVERTED SCHOOLS\n');

  const convertedSchools = enhanced.filter(s => s.test_score_source === 'converted_from_act').slice(0, 5);

  convertedSchools.forEach((school, i) => {
    console.log(`  ${i + 1}. ${school.name}`);
    console.log(`     State: ${school.state} | Type: ${school.school_type}`);
    console.log(`     ACT: ${school.act_25th}-${school.act_75th} → SAT: ${school.sat_25th}-${school.sat_75th} (avg: ${school.sat_average})`);
    console.log('');
  });

  // Save enhanced dataset
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('💾 Saving Enhanced Dataset...\n');

  const outputDir = path.join(__dirname, '../../../data/parsed');

  // Save full enhanced dataset
  const enhancedOutputPath = path.join(outputDir, 'scorecard_enhanced_dataset.json');
  fs.writeFileSync(enhancedOutputPath, JSON.stringify({
    metadata: {
      ...data.metadata,
      enhanced_at: new Date().toISOString(),
      enhancements: [
        'act_to_sat_conversion'
      ],
      conversion_stats: stats
    },
    schools: enhanced
  }, null, 2));

  console.log(`✅ Enhanced dataset saved: ${enhancedOutputPath}`);
  console.log(`   Size: ${((fs.statSync(enhancedOutputPath).size / 1024 / 1024).toFixed(2))} MB`);
  console.log('');

  // Save high-quality subset (quality >= 70)
  const highQualityEnhanced = enhanced.filter(s => s.data_quality_score >= 70);
  const highQualityPath = path.join(outputDir, 'scorecard_enhanced_high_quality.json');
  fs.writeFileSync(highQualityPath, JSON.stringify({
    metadata: {
      enhanced_at: new Date().toISOString(),
      total_schools: highQualityEnhanced.length,
      quality_threshold: 70,
      enhancements: ['act_to_sat_conversion']
    },
    schools: highQualityEnhanced
  }, null, 2));

  console.log(`✅ High-quality enhanced subset saved: ${highQualityPath}`);
  console.log(`   Schools: ${highQualityEnhanced.length.toLocaleString()} (${((highQualityEnhanced.length / enhanced.length) * 100).toFixed(1)}%)`);
  console.log(`   Size: ${((fs.statSync(highQualityPath).size / 1024 / 1024).toFixed(2))} MB`);
  console.log('');

  // Summary
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('✨ SUCCESS! ACT-to-SAT conversion complete.\n');
  console.log('Key Results:');
  console.log(`  ✓ SAT coverage: ${beforeSAT} → ${afterSAT} (+${improvement} schools)`);
  console.log(`  ✓ ${stats.converted_from_act} schools now have SAT scores from ACT conversion`);
  console.log(`  ✓ ${stats.no_test_scores} schools still lack test scores (likely for-profit/vocational)`);
  console.log('');
  console.log('Next Steps:');
  console.log('  1. Scrape Common Data Set (CDS) files for additional data');
  console.log('  2. Re-assess data quality and coverage');
  console.log('  3. Upload to Supabase');
  console.log('');
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = { main };
