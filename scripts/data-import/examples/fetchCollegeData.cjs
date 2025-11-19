/**
 * ============================================================================
 * Example: Fetch College Data from Scorecard API
 * ============================================================================
 *
 * Usage:
 * 1. Get API key from https://api.data.gov/signup/
 * 2. Set environment variable: export COLLEGE_SCORECARD_API_KEY=your_key
 * 3. Run: node scripts/data-import/examples/fetchCollegeData.cjs
 */

const CollegeScorecardFetcher = require('../fetchers/collegeScorecardFetcher.cjs');
const fs = require('fs');
const path = require('path');

async function main() {
  // Get API key from environment
  const apiKey = process.env.COLLEGE_SCORECARD_API_KEY;

  if (!apiKey) {
    console.error('ERROR: Please set COLLEGE_SCORECARD_API_KEY environment variable');
    console.error('Get your key at: https://api.data.gov/signup/');
    process.exit(1);
  }

  console.log('🎓 MyPathWiz College Data Fetcher\n');

  // Create fetcher
  const fetcher = new CollegeScorecardFetcher({
    apiKey: apiKey,
    rateLimit: 200 // 200ms between requests (respectful to API)
  });

  try {
    // Example 1: Fetch California schools
    console.log('📊 Fetching California schools...');
    const caSchools = await fetcher.fetchSchools({
      state: 'CA',
      limit: 50
    });

    console.log(`✓ Fetched ${caSchools.schools.length} CA schools\n`);

    // Show sample school
    if (caSchools.schools.length > 0) {
      const sample = caSchools.schools[0];
      console.log('Sample School:');
      console.log(`  Name: ${sample.name}`);
      console.log(`  City: ${sample.city}, ${sample.state}`);
      console.log(`  Acceptance Rate: ${sample.acceptance_rate}%`);
      console.log(`  SAT Range: ${sample.sat_25th}-${sample.sat_75th}`);
      console.log(`  Tuition (In-State): $${sample.tuition_in_state?.toLocaleString()}`);
      console.log(`  Graduation Rate: ${sample.graduation_rate_4yr}%`);
      console.log(`  Data Quality Score: ${sample.data_quality_score}/100\n`);
    }

    // Example 2: Fetch specific school by ID
    console.log('🔍 Fetching MIT (ID: 243744)...');
    const mit = await fetcher.fetchSchoolById(243744);

    if (mit) {
      console.log(`✓ Found: ${mit.name}`);
      console.log(`  Acceptance Rate: ${mit.acceptance_rate}%`);
      console.log(`  Median Earnings (10yr): $${mit.median_earnings_10yr?.toLocaleString()}\n`);
    }

    // Example 3: Fetch public schools
    console.log('🏛️  Fetching public universities...');
    const publicSchools = await fetcher.fetchSchools({
      schoolType: 'public',
      limit: 25
    });

    console.log(`✓ Fetched ${publicSchools.schools.length} public schools\n`);

    // Calculate average data quality
    const avgQuality = publicSchools.schools.reduce((sum, s) => sum + s.data_quality_score, 0) / publicSchools.schools.length;
    console.log(`  Average Data Quality: ${avgQuality.toFixed(1)}/100`);

    // Count schools by quality
    const highQuality = publicSchools.schools.filter(s => s.data_quality_score >= 80).length;
    const mediumQuality = publicSchools.schools.filter(s => s.data_quality_score >= 60 && s.data_quality_score < 80).length;
    const lowQuality = publicSchools.schools.filter(s => s.data_quality_score < 60).length;

    console.log(`  High Quality (>80): ${highQuality}`);
    console.log(`  Medium Quality (60-80): ${mediumQuality}`);
    console.log(`  Low Quality (<60): ${lowQuality}\n`);

    // Save to file
    const outputDir = path.join(__dirname, '../../../data/raw');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const outputFile = path.join(outputDir, 'scorecard_sample_data.json');
    fs.writeFileSync(outputFile, JSON.stringify({
      fetched_at: new Date().toISO String(),
      total_schools: caSchools.schools.length + publicSchools.schools.length,
      schools: [
        ...caSchools.schools,
        ...publicSchools.schools
      ]
    }, null, 2));

    console.log(`💾 Saved data to: ${outputFile}`);
    console.log('\n✅ Done! Ready to scale to 6,000 schools.');

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = { main };
