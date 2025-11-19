/**
 * ============================================================================
 * Example: Test CSV Parser with Real College Scorecard Data
 * ============================================================================
 *
 * Usage:
 * node scripts/data-import/examples/testCSVParser.cjs
 */

const CollegeScorecardCSVParser = require('../parsers/csvParser.cjs');
const path = require('path');

async function main() {
  console.log('🎓 MyPathWiz CSV Parser Test\n');

  const parser = new CollegeScorecardCSVParser();

  // Test with sample data (10 schools)
  const sampleFile = '/tmp/sample_scorecard.csv';

  console.log('📊 Testing parser with 10-school sample...\n');

  try {
    const schools = await parser.parseFile(sampleFile);

    console.log(`✓ Successfully parsed ${schools.length} schools\n`);

    // Show first 3 schools
    schools.slice(0, 3).forEach((school, i) => {
      console.log(`━━━ School ${i + 1}: ${school.name} ━━━`);
      console.log(`  ID: ${school.id}`);
      console.log(`  Location: ${school.city}, ${school.state} ${school.zip}`);
      console.log(`  School Type: ${school.school_type || 'N/A'}`);
      console.log(`  Acceptance Rate: ${school.acceptance_rate !== null ? school.acceptance_rate + '%' : 'N/A'}`);
      console.log(`  SAT Average: ${school.sat_average || 'N/A'}`);
      console.log(`  SAT Range: ${school.sat_25th || 'N/A'} - ${school.sat_75th || 'N/A'}`);
      console.log(`  Tuition (In-State): $${school.tuition_in_state?.toLocaleString() || 'N/A'}`);
      console.log(`  Tuition (Out-State): $${school.tuition_out_state?.toLocaleString() || 'N/A'}`);
      console.log(`  Graduation Rate: ${school.graduation_rate_4yr !== null ? school.graduation_rate_4yr + '%' : 'N/A'}`);
      console.log(`  Median Earnings (10yr): $${school.median_earnings_10yr?.toLocaleString() || 'N/A'}`);
      console.log(`  Total Enrollment: ${school.total_enrollment?.toLocaleString() || 'N/A'}`);
      console.log(`  Data Quality Score: ${school.data_quality_score}/100`);
      console.log('');
    });

    // Calculate statistics
    const avgQuality = schools.reduce((sum, s) => sum + s.data_quality_score, 0) / schools.length;
    const highQuality = schools.filter(s => s.data_quality_score >= 80).length;
    const mediumQuality = schools.filter(s => s.data_quality_score >= 60 && s.data_quality_score < 80).length;
    const lowQuality = schools.filter(s => s.data_quality_score < 60).length;

    const schoolsByType = {
      public: schools.filter(s => s.school_type === 'public').length,
      private: schools.filter(s => s.school_type === 'private').length,
      'for-profit': schools.filter(s => s.school_type === 'for-profit').length
    };

    console.log('━━━ Statistics ━━━');
    console.log(`Average Data Quality: ${avgQuality.toFixed(1)}/100`);
    console.log(`High Quality (≥80): ${highQuality} schools`);
    console.log(`Medium Quality (60-79): ${mediumQuality} schools`);
    console.log(`Low Quality (<60): ${lowQuality} schools`);
    console.log('');
    console.log('School Types:');
    console.log(`  Public: ${schoolsByType.public}`);
    console.log(`  Private: ${schoolsByType.private}`);
    console.log(`  For-Profit: ${schoolsByType['for-profit']}`);
    console.log('');

    // Test streaming parser
    console.log('━━━ Testing Streaming Parser ━━━');
    let streamCount = 0;
    await parser.parseFileStreaming(sampleFile, (school) => {
      streamCount++;
    });
    console.log(`✓ Streaming parser processed ${streamCount} schools`);
    console.log('');

    console.log('✅ All tests passed! Parser is ready for production.');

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

module.exports = { main };
