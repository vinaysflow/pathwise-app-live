/**
 * ============================================================================
 * Parse Full College Scorecard Dataset - Step 1B
 * ============================================================================
 *
 * Parses all 6,485 schools from MERGED2023_24_PP.csv
 * Analyzes data quality distribution
 * Saves results to JSON for review
 *
 * Usage:
 * node scripts/data-import/examples/parseFullDataset.cjs
 */

const CollegeScorecardCSVParser = require('../parsers/csvParser.cjs');
const fs = require('fs');
const path = require('path');

async function main() {
  console.log('🎓 MyPathWiz Full Dataset Parser\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  const parser = new CollegeScorecardCSVParser();

  // Path to full dataset
  const csvPath = path.join(
    process.env.HOME,
    'Downloads/College_Scorecard_Raw_Data_10032025/MERGED2023_24_PP.csv'
  );

  console.log(`📂 File: ${csvPath}`);

  // Check if file exists
  if (!fs.existsSync(csvPath)) {
    console.error('\n❌ ERROR: CSV file not found!');
    console.error(`Expected location: ${csvPath}`);
    console.error('\nPlease ensure the College Scorecard data is downloaded.');
    process.exit(1);
  }

  // Get file size
  const stats = fs.statSync(csvPath);
  const fileSizeMB = (stats.size / 1024 / 1024).toFixed(2);
  console.log(`📊 File Size: ${fileSizeMB} MB`);
  console.log('');

  try {
    console.log('⏳ Parsing CSV file (this may take 30-60 seconds)...\n');

    const startTime = Date.now();
    const schools = await parser.parseFile(csvPath);
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    console.log(`✅ Parsing complete in ${duration} seconds\n`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    // === ANALYSIS ===
    console.log('📈 DATASET ANALYSIS\n');

    // Total count
    console.log(`Total Schools Parsed: ${schools.length.toLocaleString()}`);
    console.log('');

    // Data Quality Distribution
    console.log('━━━ Data Quality Distribution ━━━');
    const qualityRanges = [
      { label: 'Excellent (90-100)', min: 90, max: 100 },
      { label: 'High (80-89)', min: 80, max: 89 },
      { label: 'Good (70-79)', min: 70, max: 79 },
      { label: 'Medium (60-69)', min: 60, max: 69 },
      { label: 'Low (50-59)', min: 50, max: 59 },
      { label: 'Poor (<50)', min: 0, max: 49 }
    ];

    qualityRanges.forEach(range => {
      const count = schools.filter(s =>
        s.data_quality_score >= range.min && s.data_quality_score <= range.max
      ).length;
      const pct = ((count / schools.length) * 100).toFixed(1);
      console.log(`  ${range.label.padEnd(20)} ${count.toLocaleString().padStart(6)} (${pct}%)`);
    });

    const avgQuality = schools.reduce((sum, s) => sum + s.data_quality_score, 0) / schools.length;
    console.log(`  ${'Average Score'.padEnd(20)} ${avgQuality.toFixed(1)}/100`);
    console.log('');

    // School Type Distribution
    console.log('━━━ School Type Distribution ━━━');
    const typeCount = {
      public: schools.filter(s => s.school_type === 'public').length,
      private: schools.filter(s => s.school_type === 'private').length,
      'for-profit': schools.filter(s => s.school_type === 'for-profit').length,
      unknown: schools.filter(s => !s.school_type).length
    };

    Object.entries(typeCount).forEach(([type, count]) => {
      const pct = ((count / schools.length) * 100).toFixed(1);
      console.log(`  ${type.padEnd(15)} ${count.toLocaleString().padStart(6)} (${pct}%)`);
    });
    console.log('');

    // State Distribution (Top 10)
    console.log('━━━ Top 10 States by School Count ━━━');
    const stateCounts = {};
    schools.forEach(s => {
      if (s.state) {
        stateCounts[s.state] = (stateCounts[s.state] || 0) + 1;
      }
    });

    const topStates = Object.entries(stateCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    topStates.forEach(([state, count], i) => {
      const pct = ((count / schools.length) * 100).toFixed(1);
      console.log(`  ${(i + 1).toString().padStart(2)}. ${state.padEnd(5)} ${count.toLocaleString().padStart(6)} (${pct}%)`);
    });
    console.log('');

    // Data Completeness by Critical Field
    console.log('━━━ Critical Field Completeness ━━━');
    const criticalFields = [
      { key: 'name', label: 'School Name' },
      { key: 'state', label: 'State' },
      { key: 'school_type', label: 'School Type' },
      { key: 'acceptance_rate', label: 'Acceptance Rate' },
      { key: 'sat_average', label: 'SAT Average' },
      { key: 'tuition_in_state', label: 'In-State Tuition' },
      { key: 'tuition_out_state', label: 'Out-State Tuition' },
      { key: 'graduation_rate_4yr', label: '4-Year Grad Rate' },
      { key: 'median_earnings_10yr', label: 'Median Earnings' },
      { key: 'total_enrollment', label: 'Total Enrollment' }
    ];

    criticalFields.forEach(field => {
      const presentCount = schools.filter(s =>
        s[field.key] !== null && s[field.key] !== undefined && s[field.key] !== ''
      ).length;
      const pct = ((presentCount / schools.length) * 100).toFixed(1);
      console.log(`  ${field.label.padEnd(20)} ${presentCount.toLocaleString().padStart(6)} (${pct}%)`);
    });
    console.log('');

    // === SAVE TO JSON ===
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    console.log('💾 Saving Results...\n');

    const outputDir = path.join(__dirname, '../../../data/parsed');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    // Save full dataset
    const fullOutputPath = path.join(outputDir, 'scorecard_full_dataset.json');
    fs.writeFileSync(fullOutputPath, JSON.stringify({
      metadata: {
        parsed_at: new Date().toISOString(),
        total_schools: schools.length,
        source_file: 'MERGED2023_24_PP.csv',
        parser_version: '1.0.0',
        average_quality_score: parseFloat(avgQuality.toFixed(1))
      },
      schools: schools
    }, null, 2));

    console.log(`✅ Full dataset saved: ${fullOutputPath}`);
    console.log(`   Size: ${((fs.statSync(fullOutputPath).size / 1024 / 1024).toFixed(2))} MB`);
    console.log('');

    // Save high-quality subset (quality >= 70)
    const highQualitySchools = schools.filter(s => s.data_quality_score >= 70);
    const highQualityPath = path.join(outputDir, 'scorecard_high_quality.json');
    fs.writeFileSync(highQualityPath, JSON.stringify({
      metadata: {
        parsed_at: new Date().toISOString(),
        total_schools: highQualitySchools.length,
        quality_threshold: 70,
        source_file: 'MERGED2023_24_PP.csv'
      },
      schools: highQualitySchools
    }, null, 2));

    console.log(`✅ High-quality subset saved: ${highQualityPath}`);
    console.log(`   Schools: ${highQualitySchools.length.toLocaleString()} (${((highQualitySchools.length / schools.length) * 100).toFixed(1)}%)`);
    console.log(`   Size: ${((fs.statSync(highQualityPath).size / 1024 / 1024).toFixed(2))} MB`);
    console.log('');

    // Save analysis summary
    const summaryPath = path.join(outputDir, 'parsing_analysis.json');
    fs.writeFileSync(summaryPath, JSON.stringify({
      parsing_summary: {
        parsed_at: new Date().toISOString(),
        total_schools: schools.length,
        parse_duration_seconds: parseFloat(duration),
        source_file_size_mb: parseFloat(fileSizeMB)
      },
      quality_distribution: qualityRanges.map(range => ({
        label: range.label,
        count: schools.filter(s => s.data_quality_score >= range.min && s.data_quality_score <= range.max).length,
        percentage: parseFloat((schools.filter(s => s.data_quality_score >= range.min && s.data_quality_score <= range.max).length / schools.length * 100).toFixed(1))
      })),
      average_quality_score: parseFloat(avgQuality.toFixed(1)),
      school_type_distribution: typeCount,
      top_10_states: topStates.map(([state, count]) => ({
        state,
        count,
        percentage: parseFloat((count / schools.length * 100).toFixed(1))
      })),
      field_completeness: criticalFields.map(field => ({
        field: field.label,
        count: schools.filter(s => s[field.key] !== null && s[field.key] !== undefined && s[field.key] !== '').length,
        percentage: parseFloat((schools.filter(s => s[field.key] !== null && s[field.key] !== undefined && s[field.key] !== '').length / schools.length * 100).toFixed(1))
      }))
    }, null, 2));

    console.log(`✅ Analysis summary saved: ${summaryPath}`);
    console.log('');

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    console.log('✨ SUCCESS! Full dataset parsed and analyzed.\n');
    console.log('Next Steps:');
    console.log('  1. Review parsing_analysis.json for insights');
    console.log('  2. Implement data validation (Step 2)');
    console.log('  3. Create batch upload script (Step 3)');
    console.log('  4. Upload to Supabase (Step 4)');
    console.log('');

  } catch (error) {
    console.error('\n❌ ERROR during parsing:');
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
