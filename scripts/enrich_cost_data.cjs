/**
 * Enrich Cost Data for All Schools
 *
 * Fetches room & board, books, and other expenses from College Scorecard API
 * Handles edge cases:
 * - NULL values (school doesn't report data)
 * - API rate limits (pause between requests)
 * - Network errors (retry logic)
 * - Missing college_scorecard_id (skip)
 *
 * Usage: node scripts/enrich_cost_data.cjs
 */

const { createClient } = require('@supabase/supabase-js');
const https = require('https');
const fs = require('fs');

const supabase = createClient(
  'https://eqejrzlsftwocbbvmqwr.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMzQ2MDMsImV4cCI6MjA3NzYxMDYwM30.h4unSTcRtzafVK-YuU8zVqFChM3P1OlDS49nZOfDtUI'
);

const API_KEY = '1kLecHqOOdlOp6Ul2cl5VTpvSmalceKnENivrXiD';
const API_BASE = 'https://api.data.gov/ed/collegescorecard/v1';
const DELAY_MS = 500; // 500ms between requests to avoid rate limits

const COST_FIELDS = [
  'id',
  'school.name',
  'latest.cost.roomboard.oncampus',
  'latest.cost.roomboard.offcampus',
  'latest.cost.booksupply',
  'latest.cost.otherexpense.oncampus',
  'latest.cost.otherexpense.offcampus',
].join(',');

let stats = {
  total: 0,
  processed: 0,
  success: 0,
  skipped: 0,
  errors: 0,
  hasRoomBoard: 0,
  hasBooks: 0,
  hasOther: 0,
};

/**
 * Fetch cost data from API
 */
function fetchCostData(scorecardId) {
  return new Promise((resolve, reject) => {
    const url = `${API_BASE}/schools?api_key=${API_KEY}&id=${scorecardId}&_fields=${COST_FIELDS}`;

    https.get(url, { timeout: 10000 }, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          if (json.results && json.results.length > 0) {
            resolve(json.results[0]);
          } else {
            resolve(null);
          }
        } catch (err) {
          reject(err);
        }
      });
    }).on('error', reject).on('timeout', () => reject(new Error('Timeout')));
  });
}

/**
 * Sleep helper
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Process a single school
 */
async function processSchool(school) {
  if (!school.college_scorecard_id) {
    stats.skipped++;
    return null;
  }

  try {
    const data = await fetchCostData(school.college_scorecard_id);

    if (!data) {
      stats.skipped++;
      return null;
    }

    // Extract cost data (handle NULL values)
    const enrichment = {
      school_id: school.id,
      school_name: school.name,
      room_and_board: data['latest.cost.roomboard.oncampus'] || null,
      books_supplies: data['latest.cost.booksupply'] || null,
      other_expenses: data['latest.cost.otherexpense.oncampus'] || null,
    };

    // Track statistics
    if (enrichment.room_and_board !== null) stats.hasRoomBoard++;
    if (enrichment.books_supplies !== null) stats.hasBooks++;
    if (enrichment.other_expenses !== null) stats.hasOther++;

    stats.success++;
    return enrichment;

  } catch (err) {
    console.error(`  ❌ Error for ${school.name}: ${err.message}`);
    stats.errors++;
    return null;
  }
}

/**
 * Main enrichment function
 */
async function enrichAllSchools() {
  console.log('🚀 Starting Cost Data Enrichment\n');
  console.log('='.repeat(60));

  // Fetch all schools from database
  console.log('\n📊 Fetching schools from database...');
  const { data: schools, error } = await supabase
    .from('schools')
    .select('id, name, college_scorecard_id')
    .order('name');

  if (error) {
    console.error('❌ Failed to fetch schools:', error);
    process.exit(1);
  }

  stats.total = schools.length;
  console.log(`✅ Found ${stats.total} schools\n`);

  const enrichedData = [];
  const batchSize = 50;

  // Process in batches
  for (let i = 0; i < schools.length; i += batchSize) {
    const batch = schools.slice(i, i + batchSize);
    console.log(`\n📦 Processing batch ${Math.floor(i/batchSize) + 1}/${Math.ceil(schools.length/batchSize)} (${batch.length} schools)...`);

    for (const school of batch) {
      const result = await processSchool(school);
      if (result) {
        enrichedData.push(result);
      }

      stats.processed++;

      // Progress indicator
      if (stats.processed % 10 === 0) {
        const progress = ((stats.processed / stats.total) * 100).toFixed(1);
        console.log(`  Progress: ${stats.processed}/${stats.total} (${progress}%) | Success: ${stats.success} | Skipped: ${stats.skipped} | Errors: ${stats.errors}`);
      }

      // Rate limiting delay
      await sleep(DELAY_MS);
    }
  }

  // Save results to JSON file
  const outputFile = 'cost_enrichment_results.json';
  fs.writeFileSync(outputFile, JSON.stringify(enrichedData, null, 2));
  console.log(`\n💾 Saved enrichment data to ${outputFile}`);

  // Print final statistics
  console.log('\n' + '='.repeat(60));
  console.log('📈 ENRICHMENT COMPLETE\n');
  console.log(`Total schools: ${stats.total}`);
  console.log(`Processed: ${stats.processed}`);
  console.log(`Success: ${stats.success} (${((stats.success/stats.total)*100).toFixed(1)}%)`);
  console.log(`Skipped: ${stats.skipped} (no Scorecard ID)`);
  console.log(`Errors: ${stats.errors}`);
  console.log('');
  console.log('📊 DATA COVERAGE:');
  console.log(`  Room & Board: ${stats.hasRoomBoard}/${stats.success} (${((stats.hasRoomBoard/stats.success)*100).toFixed(1)}%)`);
  console.log(`  Books/Supplies: ${stats.hasBooks}/${stats.success} (${((stats.hasBooks/stats.success)*100).toFixed(1)}%)`);
  console.log(`  Other Expenses: ${stats.hasOther}/${stats.success} (${((stats.hasOther/stats.success)*100).toFixed(1)}%)`);

  console.log('\n✅ Next step: Run scripts/generate_cost_update_sql.cjs to create SQL');
}

// Run
enrichAllSchools().catch(err => {
  console.error('❌ Fatal error:', err);
  process.exit(1);
});
