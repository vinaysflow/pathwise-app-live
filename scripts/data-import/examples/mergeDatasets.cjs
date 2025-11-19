/**
 * ============================================================================
 * Merge College Scorecard Datasets - Step 1C
 * ============================================================================
 *
 * Merges MERGED2023_24_PP.csv with Most-Recent-Cohorts-Institution.csv
 * Strategy: MERGED as primary, Most-Recent-Cohorts fills gaps
 * Goal: Maximize data completeness (especially median earnings)
 *
 * Usage:
 * node scripts/data-import/examples/mergeDatasets.cjs
 */

const CollegeScorecardCSVParser = require('../parsers/csvParser.cjs');
const DataMerger = require('../mergers/dataMerger.cjs');
const fs = require('fs');
const path = require('path');

async function main() {
  console.log('🎓 MyPathWiz Dataset Merger\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  const parser = new CollegeScorecardCSVParser();
  const merger = new DataMerger();

  // Paths to both datasets
  const primaryPath = path.join(
    process.env.HOME,
    'Downloads/College_Scorecard_Raw_Data_10032025/MERGED2023_24_PP.csv'
  );

  const secondaryPath = path.join(
    process.env.HOME,
    'Downloads/College_Scorecard_Raw_Data_10032025/Most-Recent-Cohorts-Institution.csv'
  );

  // Check if files exist
  if (!fs.existsSync(primaryPath)) {
    console.error('❌ ERROR: MERGED2023_24_PP.csv not found!');
    console.error(`Expected: ${primaryPath}`);
    process.exit(1);
  }

  if (!fs.existsSync(secondaryPath)) {
    console.error('❌ ERROR: Most-Recent-Cohorts-Institution.csv not found!');
    console.error(`Expected: ${secondaryPath}`);
    process.exit(1);
  }

  console.log('📂 Primary Source:   MERGED2023_24_PP.csv');
  console.log('📂 Secondary Source: Most-Recent-Cohorts-Institution.csv');
  console.log('');

  try {
    // Parse primary dataset
    console.log('⏳ Parsing primary dataset...');
    const startPrimary = Date.now();
    const primarySchools = await parser.parseFile(primaryPath);
    const durationPrimary = ((Date.now() - startPrimary) / 1000).toFixed(2);
    console.log(`✅ Primary parsed: ${primarySchools.length.toLocaleString()} schools in ${durationPrimary}s`);
    console.log('');

    // Parse secondary dataset
    console.log('⏳ Parsing secondary dataset...');
    const startSecondary = Date.now();
    const secondarySchools = await parser.parseFile(secondaryPath);
    const durationSecondary = ((Date.now() - startSecondary) / 1000).toFixed(2);
    console.log(`✅ Secondary parsed: ${secondarySchools.length.toLocaleString()} schools in ${durationSecondary}s`);
    console.log('');

    // Merge datasets
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    console.log('🔄 Merging datasets by UNITID...');
    const startMerge = Date.now();
    const mergedSchools = merger.mergeDatasets(primarySchools, secondarySchools);
    const durationMerge = ((Date.now() - startMerge) / 1000).toFixed(2);
    console.log(`✅ Merge complete: ${mergedSchools.length.toLocaleString()} schools in ${durationMerge}s`);
    console.log('');

    // Calculate data improvement
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    console.log('📈 DATA IMPROVEMENT ANALYSIS\n');

    const criticalFields = [
      'acceptance_rate',
      'sat_average',
      'tuition_in_state',
      'tuition_out_state',
      'graduation_rate_4yr',
      'median_earnings_10yr',
      'total_enrollment'
    ];

    const stats = merger.calculateDataImprovement(
      primarySchools,
      mergedSchools,
      criticalFields
    );

    // Display improvement stats
    console.log('Field                      Before    After     Improvement');
    console.log('─────────────────────────  ────────  ────────  ───────────');

    criticalFields.forEach(field => {
      const fieldStats = stats[field];
      const fieldLabel = field.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
      const improvement = fieldStats.improvement > 0
        ? `+${fieldStats.improvement} (${(fieldStats.after_pct - fieldStats.before_pct).toFixed(1)}%)`
        : 'No change';

      console.log(
        `${fieldLabel.padEnd(25)}  ` +
        `${fieldStats.before_pct.toFixed(1).padStart(5)}%  ` +
        `${fieldStats.after_pct.toFixed(1).padStart(5)}%  ` +
        `${improvement}`
      );
    });

    console.log('');

    // Calculate overall quality improvement
    const avgQualityBefore = primarySchools.reduce((sum, s) => sum + s.data_quality_score, 0) / primarySchools.length;
    const avgQualityAfter = mergedSchools.reduce((sum, s) => sum + s.data_quality_score, 0) / mergedSchools.length;

    console.log('━━━ Overall Data Quality ━━━');
    console.log(`Before Merge:  ${avgQualityBefore.toFixed(1)}/100`);
    console.log(`After Merge:   ${avgQualityAfter.toFixed(1)}/100`);
    console.log(`Improvement:   +${(avgQualityAfter - avgQualityBefore).toFixed(1)} points`);
    console.log('');

    // High-quality schools
    const highQualityBefore = primarySchools.filter(s => s.data_quality_score >= 70).length;
    const highQualityAfter = mergedSchools.filter(s => s.data_quality_score >= 70).length;

    console.log('━━━ High-Quality Schools (≥70) ━━━');
    console.log(`Before Merge:  ${highQualityBefore.toLocaleString()} (${((highQualityBefore / primarySchools.length) * 100).toFixed(1)}%)`);
    console.log(`After Merge:   ${highQualityAfter.toLocaleString()} (${((highQualityAfter / mergedSchools.length) * 100).toFixed(1)}%)`);
    console.log(`Improvement:   +${highQualityAfter - highQualityBefore} schools`);
    console.log('');

    // Save merged dataset
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    console.log('💾 Saving Merged Dataset...\n');

    const outputDir = path.join(__dirname, '../../../data/parsed');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    // Save full merged dataset
    const mergedOutputPath = path.join(outputDir, 'scorecard_merged_dataset.json');
    fs.writeFileSync(mergedOutputPath, JSON.stringify({
      metadata: {
        merged_at: new Date().toISOString(),
        total_schools: mergedSchools.length,
        primary_source: 'MERGED2023_24_PP.csv',
        secondary_source: 'Most-Recent-Cohorts-Institution.csv',
        merge_strategy: 'primary_precedence_with_gap_filling',
        average_quality_score: parseFloat(avgQualityAfter.toFixed(1)),
        improvement: {
          quality_score_increase: parseFloat((avgQualityAfter - avgQualityBefore).toFixed(1)),
          high_quality_schools_added: highQualityAfter - highQualityBefore
        }
      },
      schools: mergedSchools
    }, null, 2));

    console.log(`✅ Merged dataset saved: ${mergedOutputPath}`);
    console.log(`   Size: ${((fs.statSync(mergedOutputPath).size / 1024 / 1024).toFixed(2))} MB`);
    console.log('');

    // Save high-quality subset from merged data
    const highQualityMerged = mergedSchools.filter(s => s.data_quality_score >= 70);
    const highQualityMergedPath = path.join(outputDir, 'scorecard_merged_high_quality.json');
    fs.writeFileSync(highQualityMergedPath, JSON.stringify({
      metadata: {
        merged_at: new Date().toISOString(),
        total_schools: highQualityMerged.length,
        quality_threshold: 70,
        sources: ['MERGED2023_24_PP.csv', 'Most-Recent-Cohorts-Institution.csv']
      },
      schools: highQualityMerged
    }, null, 2));

    console.log(`✅ High-quality merged subset saved: ${highQualityMergedPath}`);
    console.log(`   Schools: ${highQualityMerged.length.toLocaleString()} (${((highQualityMerged.length / mergedSchools.length) * 100).toFixed(1)}%)`);
    console.log(`   Size: ${((fs.statSync(highQualityMergedPath).size / 1024 / 1024).toFixed(2))} MB`);
    console.log('');

    // Save merge analysis
    const analysisPath = path.join(outputDir, 'merge_analysis.json');
    fs.writeFileSync(analysisPath, JSON.stringify({
      merge_summary: {
        merged_at: new Date().toISOString(),
        total_schools: mergedSchools.length,
        merge_duration_seconds: parseFloat(durationMerge),
        primary_duration_seconds: parseFloat(durationPrimary),
        secondary_duration_seconds: parseFloat(durationSecondary)
      },
      data_improvement: stats,
      quality_improvement: {
        average_score_before: parseFloat(avgQualityBefore.toFixed(1)),
        average_score_after: parseFloat(avgQualityAfter.toFixed(1)),
        improvement_points: parseFloat((avgQualityAfter - avgQualityBefore).toFixed(1)),
        high_quality_schools_before: highQualityBefore,
        high_quality_schools_after: highQualityAfter,
        high_quality_schools_added: highQualityAfter - highQualityBefore
      }
    }, null, 2));

    console.log(`✅ Merge analysis saved: ${analysisPath}`);
    console.log('');

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    console.log('✨ SUCCESS! Datasets merged successfully.\n');
    console.log('Key Improvements:');
    console.log(`  ✓ Data quality: ${avgQualityBefore.toFixed(1)} → ${avgQualityAfter.toFixed(1)} (+${(avgQualityAfter - avgQualityBefore).toFixed(1)} points)`);
    console.log(`  ✓ High-quality schools: ${highQualityBefore} → ${highQualityAfter} (+${highQualityAfter - highQualityBefore})`);
    console.log(`  ✓ Median earnings: ${stats.median_earnings_10yr.before_pct}% → ${stats.median_earnings_10yr.after_pct}% (+${stats.median_earnings_10yr.improvement})`);
    console.log('');
    console.log('Next Steps:');
    console.log('  1. Review merge_analysis.json for detailed insights');
    console.log('  2. Implement data validation (Step 2)');
    console.log('  3. Create batch upload script (Step 3)');
    console.log('  4. Upload to Supabase (Step 4)');
    console.log('');

  } catch (error) {
    console.error('\n❌ ERROR during merge:');
    console.error(error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = { main };
