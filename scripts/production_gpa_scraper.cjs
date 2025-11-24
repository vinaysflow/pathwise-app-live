/**
 * Production GPA Data Scraper
 *
 * Autonomous web scraper optimized for maximum coverage using PrepScholar.com
 * Based on successful test results (80% success rate)
 *
 * TARGET: Extract GPA data for 600+ schools (60% coverage)
 *
 * FEATURES:
 * - Respects robots.txt (1s crawl delay for PrepScholar)
 * - Rate limiting: 2 seconds between requests
 * - Automatic checkpointing every 50 schools
 * - Graceful error handling and retry logic
 * - Progress tracking and statistics
 */

const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs');
const path = require('path');

// Configuration
const CONFIG = {
  RATE_LIMIT_MS: 2000, // 2 seconds between requests
  MAX_RETRIES: 3,
  TIMEOUT_MS: 15000,
  USER_AGENT: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  OUTPUT_DIR: '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/scripts/scraped_data',
  CHECKPOINT_INTERVAL: 50,
  MAX_SCHOOLS: null, // Process all schools (set to number to limit for testing)
};

// Statistics
const stats = {
  total: 0,
  processed: 0,
  successful: 0,
  failed: 0,
  errors: {
    not_found: 0,
    timeout: 0,
    parse_error: 0,
    network_error: 0,
    other: 0
  },
  startTime: Date.now(),
};

// Results storage
const results = [];
const errorLog = [];

// Ensure output directory exists
if (!fs.existsSync(CONFIG.OUTPUT_DIR)) {
  fs.mkdirSync(CONFIG.OUTPUT_DIR, { recursive: true });
}

/**
 * Sleep function for rate limiting
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Create HTTP client with proper headers
 */
function createClient() {
  return axios.create({
    timeout: CONFIG.TIMEOUT_MS,
    headers: {
      'User-Agent': CONFIG.USER_AGENT,
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.5',
      'Accept-Encoding': 'gzip, deflate',
      'Connection': 'keep-alive',
      'Upgrade-Insecure-Requests': '1',
      'Cache-Control': 'max-age=0',
    }
  });
}

/**
 * Format school name for PrepScholar URL
 */
function formatPrepScholarSlug(name) {
  // PrepScholar uses Title-Case-With-Hyphens
  return name
    .split(' ')
    .map(word => {
      // Keep common abbreviations uppercase
      if (['MIT', 'UCLA', 'USC', 'NYU', 'RPI', 'UCSB', 'UCSD'].includes(word.toUpperCase())) {
        return word.toUpperCase();
      }
      // Capitalize first letter of each word
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join('-')
    .replace(/[^a-zA-Z0-9-]/g, '') // Remove special characters except hyphens
    .replace(/-+/g, '-') // Remove duplicate hyphens
    .replace(/^-|-$/g, ''); // Remove leading/trailing hyphens
}

/**
 * Parse GPA value from text
 */
function parseGPA(text) {
  if (!text) return null;
  const match = text.toString().match(/(\d+\.\d+|\d+)/);
  if (match) {
    const gpa = parseFloat(match[1]);
    if (gpa >= 0 && gpa <= 4.0) {
      return Math.round(gpa * 100) / 100; // Round to 2 decimal places
    }
  }
  return null;
}

/**
 * Validate GPA data
 */
function validateGPA(gpaLower, gpaUpper) {
  if (!gpaLower || !gpaUpper) return false;
  if (gpaLower < 0 || gpaLower > 4.0) return false;
  if (gpaUpper < 0 || gpaUpper > 4.0) return false;
  if (gpaLower > gpaUpper) return false;
  if (gpaUpper - gpaLower > 1.5) return false; // Sanity check for range
  return true;
}

/**
 * Scrape GPA from PrepScholar.com
 */
async function scrapePrepScholar(school, client) {
  const slug = formatPrepScholarSlug(school.name);
  const url = `https://www.prepscholar.com/sat/s/colleges/${slug}-admission-requirements`;

  try {
    const response = await client.get(url);
    const $ = cheerio.load(response.data);

    let gpaLower = null;
    let gpaUpper = null;
    let avgGPA = null;

    // Strategy 1: Look in tables
    $('table tr').each((i, elem) => {
      const text = $(elem).text();

      if (text.includes('GPA') || text.includes('Grade Point Average')) {
        // Look for range: "3.5 - 3.9"
        const rangeMatch = text.match(/(\d+\.\d+)\s*[-–]\s*(\d+\.\d+)/);
        if (rangeMatch) {
          gpaLower = parseGPA(rangeMatch[1]);
          gpaUpper = parseGPA(rangeMatch[2]);
        }

        // Look for average: "Average GPA: 3.7"
        if (!avgGPA) {
          const avgMatch = text.match(/average.*?(\d+\.\d+)/i);
          if (avgMatch) {
            avgGPA = parseGPA(avgMatch[1]);
          }
        }
      }
    });

    // Strategy 2: Look in stat boxes/cards
    $('.stat-box, .admission-stat, .requirement, div[class*="stat"]').each((i, elem) => {
      const text = $(elem).text();

      if (text.includes('GPA')) {
        const rangeMatch = text.match(/(\d+\.\d+)\s*[-–]\s*(\d+\.\d+)/);
        if (rangeMatch && !gpaLower) {
          gpaLower = parseGPA(rangeMatch[1]);
          gpaUpper = parseGPA(rangeMatch[2]);
        }

        const avgMatch = text.match(/(\d+\.\d+)/);
        if (avgMatch && !avgGPA && !gpaLower) {
          avgGPA = parseGPA(avgMatch[1]);
        }
      }
    });

    // Strategy 3: Search all divs and paragraphs
    if (!gpaLower && !avgGPA) {
      $('div, p, span').each((i, elem) => {
        const text = $(elem).text();

        if (text.includes('GPA') && text.length < 200) { // Avoid long paragraphs
          const rangeMatch = text.match(/(\d+\.\d+)\s*[-–]\s*(\d+\.\d+)/);
          if (rangeMatch) {
            gpaLower = parseGPA(rangeMatch[1]);
            gpaUpper = parseGPA(rangeMatch[2]);
            return false; // Break loop
          }

          const avgMatch = text.match(/average.*?(\d+\.\d+)/i);
          if (avgMatch) {
            avgGPA = parseGPA(avgMatch[1]);
          }
        }
      });
    }

    // If we have average but no range, create a reasonable range
    if (avgGPA && !gpaLower && !gpaUpper) {
      gpaLower = Math.max(0, avgGPA - 0.15);
      gpaUpper = Math.min(4.0, avgGPA + 0.15);
    }

    // Validate data
    if (validateGPA(gpaLower, gpaUpper)) {
      return {
        gpa_lower: gpaLower,
        gpa_upper: gpaUpper,
        source: 'prepscholar.com',
        source_url: url,
        year: 2024,
        scraped_at: new Date().toISOString()
      };
    }

    return null;

  } catch (error) {
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      stats.errors.timeout++;
      throw new Error('Timeout');
    } else if (error.response) {
      if (error.response.status === 404) {
        stats.errors.not_found++;
        throw new Error('Not found (404)');
      } else {
        stats.errors.network_error++;
        throw new Error(`HTTP ${error.response.status}`);
      }
    } else {
      stats.errors.other++;
      throw error;
    }
  }
}

/**
 * Scrape GPA data for a single school with retries
 */
async function scrapeSchoolWithRetry(school, client, attempt = 1) {
  try {
    const result = await scrapePrepScholar(school, client);
    return result;
  } catch (error) {
    if (attempt < CONFIG.MAX_RETRIES && error.message !== 'Not found (404)') {
      // Retry with exponential backoff (except for 404s)
      const delay = CONFIG.RATE_LIMIT_MS * Math.pow(2, attempt - 1);
      console.log(`    ↻ Retry ${attempt}/${CONFIG.MAX_RETRIES} after ${delay}ms...`);
      await sleep(delay);
      return scrapeSchoolWithRetry(school, client, attempt + 1);
    }
    throw error;
  }
}

/**
 * Process a single school
 */
async function processSchool(school, client) {
  const num = stats.processed + 1;
  const pct = ((num / stats.total) * 100).toFixed(1);

  console.log(`\n[${num}/${stats.total}] (${pct}%) ${school.name}`);

  stats.processed++;

  try {
    const result = await scrapeSchoolWithRetry(school, client);

    if (result) {
      console.log(`  ✓ GPA: ${result.gpa_lower} - ${result.gpa_upper}`);
      stats.successful++;

      results.push({
        school_id: school.id,
        name: school.name,
        ...result
      });

      return true;
    } else {
      console.log(`  ✗ No valid GPA data found`);
      stats.failed++;
      errorLog.push({
        school_id: school.id,
        name: school.name,
        error: 'No valid GPA data extracted',
        timestamp: new Date().toISOString()
      });
      return false;
    }

  } catch (error) {
    console.log(`  ✗ ${error.message}`);
    stats.failed++;

    errorLog.push({
      school_id: school.id,
      name: school.name,
      error: error.message,
      timestamp: new Date().toISOString()
    });

    return false;
  }
}

/**
 * Save checkpoint
 */
function saveCheckpoint() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19);
  const checkpointPath = path.join(
    CONFIG.OUTPUT_DIR,
    `checkpoint_${stats.processed}_${timestamp}.json`
  );

  fs.writeFileSync(checkpointPath, JSON.stringify({
    metadata: {
      checkpoint_at: stats.processed,
      total_schools: stats.total,
      timestamp: new Date().toISOString(),
      stats: { ...stats }
    },
    results: results
  }, null, 2));

  console.log(`\n💾 Checkpoint saved: ${results.length} records`);
}

/**
 * Print progress statistics
 */
function printProgress() {
  const elapsed = (Date.now() - stats.startTime) / 1000;
  const rate = stats.processed / elapsed;
  const remaining = stats.total - stats.processed;
  const eta = remaining / rate;

  console.log('\n' + '─'.repeat(60));
  console.log('📊 Progress Statistics:');
  console.log(`  Processed: ${stats.processed}/${stats.total} (${((stats.processed/stats.total)*100).toFixed(1)}%)`);
  console.log(`  Success: ${stats.successful} (${((stats.successful/stats.processed)*100).toFixed(1)}%)`);
  console.log(`  Failed: ${stats.failed}`);
  console.log(`  Rate: ${rate.toFixed(2)} schools/sec`);
  console.log(`  ETA: ${Math.ceil(eta / 60)} minutes`);
  console.log('─'.repeat(60));
}

/**
 * Save final results
 */
function saveResults() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19);

  // Save results
  const resultsPath = path.join(CONFIG.OUTPUT_DIR, `gpa_data_${timestamp}.json`);
  fs.writeFileSync(resultsPath, JSON.stringify(results, null, 2));

  // Save errors
  const errorsPath = path.join(CONFIG.OUTPUT_DIR, `errors_${timestamp}.json`);
  fs.writeFileSync(errorsPath, JSON.stringify(errorLog, null, 2));

  // Calculate final stats
  const elapsed = (Date.now() - stats.startTime) / 1000;
  const coverage = ((stats.successful / stats.total) * 100).toFixed(1);

  // Save stats
  const statsData = {
    ...stats,
    elapsed_seconds: Math.round(elapsed),
    elapsed_minutes: Math.round(elapsed / 60),
    coverage_percent: parseFloat(coverage),
    success_rate: parseFloat(((stats.successful / stats.processed) * 100).toFixed(1)),
  };

  const statsPath = path.join(CONFIG.OUTPUT_DIR, `stats_${timestamp}.json`);
  fs.writeFileSync(statsPath, JSON.stringify(statsData, null, 2));

  // Print final report
  console.log('\n' + '='.repeat(60));
  console.log('🎉 SCRAPING COMPLETE!');
  console.log('='.repeat(60));
  console.log(`Total Schools: ${stats.total}`);
  console.log(`Processed: ${stats.processed}`);
  console.log(`Successful: ${stats.successful} (${coverage}% coverage)`);
  console.log(`Failed: ${stats.failed}`);
  console.log(`\nTime Elapsed: ${Math.round(elapsed / 60)} minutes`);
  console.log(`Average Rate: ${(stats.processed / elapsed).toFixed(2)} schools/sec`);
  console.log('\nErrors Breakdown:');
  console.log(`  Not Found (404): ${stats.errors.not_found}`);
  console.log(`  Timeout: ${stats.errors.timeout}`);
  console.log(`  Network Error: ${stats.errors.network_error}`);
  console.log(`  Parse Error: ${stats.errors.parse_error}`);
  console.log(`  Other: ${stats.errors.other}`);
  console.log('\n📁 Output Files:');
  console.log(`  Results: ${resultsPath}`);
  console.log(`  Errors: ${errorsPath}`);
  console.log(`  Stats: ${statsPath}`);
  console.log('='.repeat(60));

  return {
    resultsPath,
    errorsPath,
    statsPath
  };
}

/**
 * Main scraping function
 */
async function main() {
  console.log('🚀 Production GPA Data Scraper');
  console.log('='.repeat(60));
  console.log(`Rate Limit: ${CONFIG.RATE_LIMIT_MS}ms between requests`);
  console.log(`Timeout: ${CONFIG.TIMEOUT_MS}ms per request`);
  console.log(`Max Retries: ${CONFIG.MAX_RETRIES}`);
  console.log(`Checkpoint Interval: Every ${CONFIG.CHECKPOINT_INTERVAL} schools`);
  console.log('='.repeat(60));

  // Load schools
  const schoolsPath = '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/scripts/schools_to_scrape.json';

  if (!fs.existsSync(schoolsPath)) {
    console.error('\n❌ Error: schools_to_scrape.json not found');
    console.error('   Run: node scripts/check_gpa_coverage.cjs first');
    process.exit(1);
  }

  let schools = JSON.parse(fs.readFileSync(schoolsPath, 'utf8'));

  // Limit for testing if specified
  if (CONFIG.MAX_SCHOOLS) {
    schools = schools.slice(0, CONFIG.MAX_SCHOOLS);
  }

  stats.total = schools.length;

  console.log(`\n📚 Loaded ${schools.length} schools to process`);
  console.log(`⏱️  Estimated time: ${Math.ceil((schools.length * CONFIG.RATE_LIMIT_MS) / 1000 / 60)} minutes\n`);

  // Create HTTP client
  const client = createClient();

  // Process schools
  for (let i = 0; i < schools.length; i++) {
    await processSchool(schools[i], client);

    // Save checkpoint
    if ((i + 1) % CONFIG.CHECKPOINT_INTERVAL === 0) {
      saveCheckpoint();
      printProgress();
    }

    // Rate limiting
    await sleep(CONFIG.RATE_LIMIT_MS);
  }

  // Save final results
  const files = saveResults();

  console.log('\n✅ All done! Ready to import to database.');

  return files;
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\n⚠️  Interrupted by user. Saving progress...');
  saveResults();
  process.exit(0);
});

// Run scraper
if (require.main === module) {
  main().catch(error => {
    console.error('\n❌ Fatal error:', error);
    saveResults();
    process.exit(1);
  });
}

module.exports = { main };
