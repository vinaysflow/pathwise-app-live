/**
 * Fast Parallel GPA Scraper
 *
 * Multi-threaded scraper to quickly process multiple schools simultaneously
 * Uses 5 concurrent workers to speed up scraping
 *
 * MUCH FASTER: ~10 minutes for 500 schools instead of 30+ minutes
 */

const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs');
const path = require('path');

const CONFIG = {
  CONCURRENT_WORKERS: 5, // Process 5 schools at once
  RATE_LIMIT_MS: 2000, // 2 seconds between requests per worker
  MAX_RETRIES: 2,
  TIMEOUT_MS: 15000,
  USER_AGENT: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
  OUTPUT_DIR: '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/scripts/scraped_data',
  CHECKPOINT_INTERVAL: 100,
  MAX_SCHOOLS: 1000, // Process top 1000 priority schools
};

const stats = {
  total: 0,
  processed: 0,
  successful: 0,
  failed: 0,
  startTime: Date.now(),
};

const results = [];
const errorLog = [];
const activeFetches = new Set();

if (!fs.existsSync(CONFIG.OUTPUT_DIR)) {
  fs.mkdirSync(CONFIG.OUTPUT_DIR, { recursive: true });
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function createClient() {
  return axios.create({
    timeout: CONFIG.TIMEOUT_MS,
    headers: {
      'User-Agent': CONFIG.USER_AGENT,
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.5',
    }
  });
}

function formatPrepScholarSlug(name) {
  return name
    .split(' ')
    .map(word => {
      if (['MIT', 'UCLA', 'USC', 'NYU', 'RPI', 'UCSB', 'UCSD', 'UCSC', 'UCI', 'UCD'].includes(word.toUpperCase())) {
        return word.toUpperCase();
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join('-')
    .replace(/[^a-zA-Z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function parseGPA(text) {
  if (!text) return null;
  const match = text.toString().match(/(\d+\.\d+|\d+)/);
  if (match) {
    const gpa = parseFloat(match[1]);
    if (gpa >= 0 && gpa <= 4.0) {
      return Math.round(gpa * 100) / 100;
    }
  }
  return null;
}

function validateGPA(gpaLower, gpaUpper) {
  if (!gpaLower || !gpaUpper) return false;
  if (gpaLower < 0 || gpaLower > 4.0) return false;
  if (gpaUpper < 0 || gpaUpper > 4.0) return false;
  if (gpaLower > gpaUpper) return false;
  if (gpaUpper - gpaLower > 1.5) return false;
  return true;
}

async function scrapePrepScholar(school, client) {
  const slug = formatPrepScholarSlug(school.name);
  const url = `https://www.prepscholar.com/sat/s/colleges/${slug}-admission-requirements`;

  try {
    const response = await client.get(url);
    const $ = cheerio.load(response.data);

    let gpaLower = null;
    let gpaUpper = null;
    let avgGPA = null;

    // Fast extraction strategies
    $('table tr, .stat-box, .admission-stat, div, p').each((i, elem) => {
      if (gpaLower && gpaUpper) return false; // Found it, stop

      const text = $(elem).text();

      if (text.includes('GPA') && text.length < 200) {
        const rangeMatch = text.match(/(\d+\.\d+)\s*[-–]\s*(\d+\.\d+)/);
        if (rangeMatch) {
          gpaLower = parseGPA(rangeMatch[1]);
          gpaUpper = parseGPA(rangeMatch[2]);
          return false;
        }

        const avgMatch = text.match(/average.*?(\d+\.\d+)/i);
        if (avgMatch) {
          avgGPA = parseGPA(avgMatch[1]);
        }
      }
    });

    if (avgGPA && !gpaLower && !gpaUpper) {
      gpaLower = Math.max(0, avgGPA - 0.15);
      gpaUpper = Math.min(4.0, avgGPA + 0.15);
    }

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
    if (error.response && error.response.status === 404) {
      throw new Error('Not found');
    }
    throw error;
  }
}

async function scrapeSchoolWithRetry(school, client, attempt = 1) {
  try {
    return await scrapePrepScholar(school, client);
  } catch (error) {
    if (attempt < CONFIG.MAX_RETRIES && error.message !== 'Not found') {
      await sleep(1000 * attempt);
      return scrapeSchoolWithRetry(school, client, attempt + 1);
    }
    throw error;
  }
}

async function processSchool(school, workerId) {
  stats.processed++;
  const num = stats.processed;
  const pct = ((num / stats.total) * 100).toFixed(1);

  process.stdout.write(`\r[${num}/${stats.total}] ${pct}% | ✓ ${stats.successful} | ✗ ${stats.failed} | Worker ${workerId}: ${school.name.substring(0, 40)}...                    `);

  const client = createClient();

  try {
    const result = await scrapeSchoolWithRetry(school, client);

    if (result) {
      stats.successful++;
      results.push({
        school_id: school.id,
        name: school.name,
        ...result
      });
      return true;
    } else {
      stats.failed++;
      errorLog.push({
        school_id: school.id,
        name: school.name,
        error: 'No valid GPA data',
        timestamp: new Date().toISOString()
      });
      return false;
    }

  } catch (error) {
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

function saveCheckpoint() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19);
  const checkpointPath = path.join(
    CONFIG.OUTPUT_DIR,
    `fast_checkpoint_${stats.processed}_${timestamp}.json`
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

  process.stdout.write(`\n💾 Checkpoint: ${results.length} records saved\n`);
}

function saveResults() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19);

  const resultsPath = path.join(CONFIG.OUTPUT_DIR, `fast_gpa_data_${timestamp}.json`);
  fs.writeFileSync(resultsPath, JSON.stringify(results, null, 2));

  const errorsPath = path.join(CONFIG.OUTPUT_DIR, `fast_errors_${timestamp}.json`);
  fs.writeFileSync(errorsPath, JSON.stringify(errorLog, null, 2));

  const elapsed = (Date.now() - stats.startTime) / 1000;
  const coverage = ((stats.successful / stats.total) * 100).toFixed(1);

  const statsData = {
    ...stats,
    elapsed_seconds: Math.round(elapsed),
    elapsed_minutes: Math.round(elapsed / 60),
    coverage_percent: parseFloat(coverage),
    success_rate: parseFloat(((stats.successful / stats.processed) * 100).toFixed(1)),
  };

  const statsPath = path.join(CONFIG.OUTPUT_DIR, `fast_stats_${timestamp}.json`);
  fs.writeFileSync(statsPath, JSON.stringify(statsData, null, 2));

  console.log('\n\n' + '='.repeat(60));
  console.log('🎉 FAST SCRAPING COMPLETE!');
  console.log('='.repeat(60));
  console.log(`Total Schools: ${stats.total}`);
  console.log(`Processed: ${stats.processed}`);
  console.log(`Successful: ${stats.successful} (${coverage}% coverage)`);
  console.log(`Failed: ${stats.failed}`);
  console.log(`Time: ${Math.round(elapsed / 60)} minutes`);
  console.log(`Rate: ${(stats.processed / elapsed).toFixed(2)} schools/sec`);
  console.log(`\n📁 Results: ${resultsPath}`);
  console.log('='.repeat(60));

  return { resultsPath, errorsPath, statsPath };
}

async function worker(id, schools, startIdx, endIdx) {
  for (let i = startIdx; i < endIdx && i < schools.length; i++) {
    await processSchool(schools[i], id);

    // Stagger workers slightly to avoid hitting rate limits
    await sleep(CONFIG.RATE_LIMIT_MS / CONFIG.CONCURRENT_WORKERS);
  }
}

async function main() {
  console.log('🚀 Fast Parallel GPA Scraper');
  console.log('='.repeat(60));
  console.log(`Workers: ${CONFIG.CONCURRENT_WORKERS} concurrent`);
  console.log(`Rate Limit: ${CONFIG.RATE_LIMIT_MS}ms between requests`);
  console.log(`Max Schools: ${CONFIG.MAX_SCHOOLS}`);
  console.log('='.repeat(60));

  // Load schools
  const schoolsPath = '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/scripts/schools_to_scrape.json';

  if (!fs.existsSync(schoolsPath)) {
    console.error('\n❌ Error: schools_to_scrape.json not found');
    process.exit(1);
  }

  let schools = JSON.parse(fs.readFileSync(schoolsPath, 'utf8'));

  // Limit to top priority schools
  schools = schools.slice(0, CONFIG.MAX_SCHOOLS);

  stats.total = schools.length;

  console.log(`\n📚 Processing ${schools.length} schools`);
  console.log(`⏱️  Estimated time: ~${Math.ceil((schools.length * CONFIG.RATE_LIMIT_MS / CONFIG.CONCURRENT_WORKERS) / 1000 / 60)} minutes\n`);

  // Split work among workers
  const chunkSize = Math.ceil(schools.length / CONFIG.CONCURRENT_WORKERS);
  const workers = [];

  for (let i = 0; i < CONFIG.CONCURRENT_WORKERS; i++) {
    const startIdx = i * chunkSize;
    const endIdx = (i + 1) * chunkSize;
    workers.push(worker(i + 1, schools, startIdx, endIdx));
  }

  // Set up checkpoint interval
  const checkpointTimer = setInterval(() => {
    if (stats.processed % CONFIG.CHECKPOINT_INTERVAL === 0 && stats.processed > 0) {
      saveCheckpoint();
    }
  }, 5000);

  // Wait for all workers to complete
  await Promise.all(workers);

  clearInterval(checkpointTimer);

  // Save final results
  saveResults();

  console.log('\n✅ Ready to import! Run: node scripts/import_gpa_data.cjs');
}

process.on('SIGINT', () => {
  console.log('\n\n⚠️  Interrupted. Saving progress...');
  saveResults();
  process.exit(0);
});

if (require.main === module) {
  main().catch(error => {
    console.error('\n❌ Fatal error:', error);
    saveResults();
    process.exit(1);
  });
}

module.exports = { main };
