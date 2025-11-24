/**
 * Enrich Missing Website URLs
 *
 * Fetches website URLs for schools missing them, using College Scorecard API.
 * This is a prerequisite for running the CDS scraper effectively.
 *
 * Usage:
 *   node enrich_missing_websites.cjs              # Dry run
 *   node enrich_missing_websites.cjs --apply      # Apply changes
 */

require('dotenv').config();
const axios = require('axios');
const { createClient } = require('@supabase/supabase-js');

// Configuration
const CONFIG = {
  DRY_RUN: !process.argv.includes('--apply'),
  SCORECARD_API_URL: 'https://api.data.gov/ed/collegescorecard/v1/schools',
  // College Scorecard API key - sign up at https://api.data.gov/signup/
  SCORECARD_API_KEY: process.env.COLLEGE_SCORECARD_API_KEY || 'DEMO_KEY',
  BATCH_SIZE: 100,
  RATE_LIMIT_MS: 1000, // 1 second between API calls
};

// Supabase client
const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY
);

// Statistics
const stats = {
  total: 0,
  processed: 0,
  foundWebsite: 0,
  notFound: 0,
  updated: 0,
  failed: 0,
};

/**
 * Search College Scorecard for a school
 */
async function searchCollegeScorecard(schoolName) {
  try {
    const response = await axios.get(CONFIG.SCORECARD_API_URL, {
      params: {
        'school.name': schoolName,
        'fields': 'id,school.name,school.school_url,school.city,school.state',
        'api_key': CONFIG.SCORECARD_API_KEY,
        'per_page': 5,
      },
      timeout: 10000,
    });

    if (response.data && response.data.results && response.data.results.length > 0) {
      // Find best match (exact name match preferred)
      const exactMatch = response.data.results.find(r =>
        r['school.name'].toLowerCase() === schoolName.toLowerCase()
      );

      const bestMatch = exactMatch || response.data.results[0];

      if (bestMatch['school.school_url']) {
        return {
          website: bestMatch['school.school_url'],
          scorecard_id: bestMatch.id,
          matched_name: bestMatch['school.name'],
        };
      }
    }

    return null;
  } catch (error) {
    console.error(`   Error searching Scorecard: ${error.message}`);
    return null;
  }
}

/**
 * Update school website in database
 */
async function updateSchoolWebsite(schoolId, website, scorecardId) {
  if (CONFIG.DRY_RUN) {
    console.log(`   [DRY RUN] Would update: ${website}`);
    return true;
  }

  try {
    const updateData = {
      website: website,
      last_updated: new Date().toISOString(),
    };

    if (scorecardId) {
      updateData.college_scorecard_id = scorecardId.toString();
    }

    const { error } = await supabase
      .from('schools')
      .update(updateData)
      .eq('id', schoolId);

    if (error) throw error;

    console.log(`   ✓ Updated: ${website}`);
    return true;

  } catch (error) {
    console.error(`   ✗ Update failed: ${error.message}`);
    return false;
  }
}

/**
 * Process a single school
 */
async function processSchool(school) {
  console.log(`\n[${stats.processed + 1}/${stats.total}] ${school.name}`);

  stats.processed++;

  // Search College Scorecard
  const result = await searchCollegeScorecard(school.name);

  if (result) {
    console.log(`   ✓ Found: ${result.website}`);
    if (result.matched_name !== school.name) {
      console.log(`   Note: Matched as "${result.matched_name}"`);
    }

    stats.foundWebsite++;

    // Update database
    const updated = await updateSchoolWebsite(school.id, result.website, result.scorecard_id);

    if (updated) {
      stats.updated++;
    } else {
      stats.failed++;
    }

  } else {
    console.log(`   ✗ Not found in College Scorecard`);
    stats.notFound++;
  }

  // Rate limiting
  await new Promise(resolve => setTimeout(resolve, CONFIG.RATE_LIMIT_MS));
}

/**
 * Main function
 */
async function main() {
  console.log('\n📍 Website URL Enrichment Tool');
  console.log('='.repeat(80));

  if (CONFIG.DRY_RUN) {
    console.log('⚠️  DRY RUN MODE - No changes will be made');
    console.log('   Run with --apply to update database');
  } else {
    console.log('✅ APPLY MODE - Will update database');
  }

  console.log('='.repeat(80));

  // Check API key
  if (CONFIG.SCORECARD_API_KEY === 'DEMO_KEY') {
    console.log('\n⚠️  WARNING: Using DEMO_KEY (limited to 1,000 requests/hour)');
    console.log('   Get a free API key at: https://api.data.gov/signup/');
    console.log('   Set env var: COLLEGE_SCORECARD_API_KEY=your_key');
  }

  // Fetch schools missing website AND acceptance_rate
  console.log('\n📊 Fetching schools from database...');

  try {
    const { data: schools, error } = await supabase
      .from('schools')
      .select('id, name, state_code, type')
      .is('acceptance_rate', null)
      .is('website', null)
      .order('name');

    if (error) throw error;

    if (!schools || schools.length === 0) {
      console.log('\n✅ All schools have website URLs!');
      return;
    }

    stats.total = schools.length;

    console.log(`✓ Found ${schools.length} schools needing website URLs`);

    // Show samples
    console.log('\n📄 Sample schools:');
    schools.slice(0, 5).forEach(s => {
      console.log(`   - ${s.name} (${s.state_code || 'N/A'})`);
    });

    if (!CONFIG.DRY_RUN) {
      console.log('\n⚠️  About to update database with website URLs');
      console.log('   Press CTRL+C to cancel, or wait 5 seconds...');
      await new Promise(resolve => setTimeout(resolve, 5000));
      console.log('   Proceeding...');
    }

    // Process schools
    console.log('\n🔄 Processing schools...');

    for (const school of schools) {
      await processSchool(school);
    }

    // Summary
    console.log('\n\n' + '='.repeat(80));
    console.log('📊 ENRICHMENT SUMMARY');
    console.log('='.repeat(80));
    console.log(`\nTotal Schools: ${stats.total}`);
    console.log(`Processed: ${stats.processed}`);
    console.log(`Found Website: ${stats.foundWebsite} (${(stats.foundWebsite/stats.total*100).toFixed(1)}%)`);
    console.log(`Not Found: ${stats.notFound}`);
    console.log(`Updated: ${stats.updated}`);
    console.log(`Failed: ${stats.failed}`);

    if (CONFIG.DRY_RUN) {
      console.log('\n💡 This was a DRY RUN - no changes made');
      console.log('   Run with --apply to update database:');
      console.log('   node enrich_missing_websites.cjs --apply');
    } else {
      console.log('\n✅ Enrichment Complete!');
      console.log('\n💡 Next Steps:');
      console.log('   1. Verify updates in database');
      console.log('   2. Run CDS scraper: node scrape_cds_data.cjs');
      console.log('   3. Import results: node import_cds_results.cjs --apply');
    }

    console.log('\n' + '='.repeat(80));

  } catch (error) {
    console.error('\n❌ Fatal error:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run
main().catch(error => {
  console.error('\n❌ Fatal error:', error);
  process.exit(1);
});
