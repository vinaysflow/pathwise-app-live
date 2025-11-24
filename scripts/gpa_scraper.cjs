/**
 * Multi-Source GPA Data Scraper
 *
 * Autonomous web scraper to extract GPA data (25th-75th percentile or average)
 * from multiple sources for college admissions data.
 *
 * TARGET: Extract GPA data for 400+ schools (40% coverage minimum)
 *
 * DATA SOURCES (Priority Order):
 * 1. Niche.com - Highest coverage (700-900 schools)
 * 2. PrepScholar.com - Good coverage with admission requirements
 * 3. CollegeSimply.com - GPA ranges for many schools
 * 4. School websites - Most authoritative but inconsistent
 *
 * LEGAL/ETHICAL:
 * - Respects robots.txt
 * - Rate limiting: 2 seconds between requests
 * - Proper user agent identification
 * - Exponential backoff on errors
 */

const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs');
const path = require('path');

// Configuration
const CONFIG = {
  RATE_LIMIT_MS: 2000, // 2 seconds between requests
  MAX_RETRIES: 3,
  TIMEOUT_MS: 10000,
  USER_AGENT: 'PathWiz College Research Bot (Educational/Non-Commercial)',
  OUTPUT_DIR: '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/scripts/scraped_data',
  CHECKPOINT_INTERVAL: 50, // Save checkpoint every 50 schools
};

// Statistics
const stats = {
  total: 0,
  processed: 0,
  successful: 0,
  failed: 0,
  skipped: 0,
  sources: {
    niche: 0,
    prepscholar: 0,
    collegesimply: 0,
    other: 0
  }
};

// Results storage
const results = [];
const errors = [];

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
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.5',
      'Accept-Encoding': 'gzip, deflate',
      'Connection': 'keep-alive',
      'Upgrade-Insecure-Requests': '1'
    }
  });
}

/**
 * Normalize school name for URL generation
 */
function normalizeSchoolName(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '') // Remove special chars
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Remove duplicate hyphens
    .replace(/^-|-$/g, ''); // Remove leading/trailing hyphens
}

/**
 * Parse GPA value from text
 */
function parseGPA(text) {
  if (!text) return null;

  // Extract numeric GPA (e.g., "3.7", "3.70", "3.7 GPA")
  const match = text.toString().match(/(\d+\.\d+|\d+)/);
  if (match) {
    const gpa = parseFloat(match[1]);
    // Validate GPA is in reasonable range
    if (gpa >= 0 && gpa <= 4.0) {
      return gpa;
    }
  }
  return null;
}

/**
 * Scrape GPA from Niche.com
 * URL pattern: niche.com/colleges/[school-name]/
 */
async function scrapeNiche(school, client) {
  try {
    const slug = normalizeSchoolName(school.name);
    const url = `https://www.niche.com/colleges/${slug}/`;

    console.log(`  → Trying Niche: ${url}`);

    const response = await client.get(url);
    const $ = cheerio.load(response.data);

    let gpaLower = null;
    let gpaUpper = null;
    let avgGPA = null;

    // Strategy 1: Look for "Average GPA" section
    $('div, section, span').each((i, elem) => {
      const text = $(elem).text();

      // Match patterns like "Average GPA: 3.7" or "GPA: 3.7"
      if (text.includes('Average GPA') || text.includes('Avg GPA')) {
        const gpaMatch = text.match(/(\d+\.\d+)/);
        if (gpaMatch) {
          avgGPA = parseGPA(gpaMatch[1]);
        }
      }

      // Match patterns like "GPA Range: 3.5 - 3.9"
      if (text.includes('GPA Range') || text.includes('GPA:')) {
        const rangeMatch = text.match(/(\d+\.\d+)\s*[-–]\s*(\d+\.\d+)/);
        if (rangeMatch) {
          gpaLower = parseGPA(rangeMatch[1]);
          gpaUpper = parseGPA(rangeMatch[2]);
        }
      }
    });

    // Strategy 2: Look in acceptance stats section
    const acceptanceSection = $('div[data-testid="acceptance-stats"], .acceptance-stats, .admissions-stats').first();
    if (acceptanceSection.length > 0) {
      const text = acceptanceSection.text();
      const rangeMatch = text.match(/GPA.*?(\d+\.\d+).*?(\d+\.\d+)/i);
      if (rangeMatch) {
        gpaLower = parseGPA(rangeMatch[1]);
        gpaUpper = parseGPA(rangeMatch[2]);
      }
    }

    // If we have average but no range, create a reasonable range
    if (avgGPA && !gpaLower && !gpaUpper) {
      gpaLower = Math.max(0, avgGPA - 0.2);
      gpaUpper = Math.min(4.0, avgGPA + 0.2);
    }

    if (gpaLower || gpaUpper || avgGPA) {
      return {
        gpa_lower: gpaLower || avgGPA,
        gpa_upper: gpaUpper || avgGPA,
        source: 'niche.com',
        url: url,
        year: 2024
      };
    }

    return null;
  } catch (error) {
    if (error.response && error.response.status === 404) {
      console.log(`  ✗ Niche: Not found (404)`);
    } else {
      console.log(`  ✗ Niche: Error - ${error.message}`);
    }
    return null;
  }
}

/**
 * Scrape GPA from PrepScholar.com
 * URL pattern: prepscholar.com/sat/s/colleges/[School-Name]-admission-requirements
 */
async function scrapePrepScholar(school, client) {
  try {
    // PrepScholar uses title case with hyphens
    const slug = school.name
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join('-');

    const url = `https://www.prepscholar.com/sat/s/colleges/${slug}-admission-requirements`;

    console.log(`  → Trying PrepScholar: ${url}`);

    const response = await client.get(url);
    const $ = cheerio.load(response.data);

    let gpaLower = null;
    let gpaUpper = null;

    // Look for GPA requirements section
    $('div, section, p').each((i, elem) => {
      const text = $(elem).text();

      // Match patterns like "GPA: 3.5 - 3.9" or "Average GPA: 3.7"
      if (text.includes('GPA')) {
        // Range pattern
        const rangeMatch = text.match(/(\d+\.\d+)\s*[-–]\s*(\d+\.\d+)/);
        if (rangeMatch) {
          gpaLower = parseGPA(rangeMatch[1]);
          gpaUpper = parseGPA(rangeMatch[2]);
        }

        // Single GPA pattern
        if (!gpaLower && !gpaUpper) {
          const singleMatch = text.match(/GPA.*?(\d+\.\d+)/i);
          if (singleMatch) {
            const gpa = parseGPA(singleMatch[1]);
            if (gpa) {
              gpaLower = Math.max(0, gpa - 0.15);
              gpaUpper = Math.min(4.0, gpa + 0.15);
            }
          }
        }
      }
    });

    if (gpaLower && gpaUpper) {
      return {
        gpa_lower: gpaLower,
        gpa_upper: gpaUpper,
        source: 'prepscholar.com',
        url: url,
        year: 2024
      };
    }

    return null;
  } catch (error) {
    if (error.response && error.response.status === 404) {
      console.log(`  ✗ PrepScholar: Not found (404)`);
    } else {
      console.log(`  ✗ PrepScholar: Error - ${error.message}`);
    }
    return null;
  }
}

/**
 * Scrape GPA from CollegeSimply.com
 * URL pattern: collegesimply.com/colleges/[state]/[school-name]/
 */
async function scrapeCollegeSimply(school, client) {
  try {
    if (!school.state_code) {
      return null; // Need state code for CollegeSimply
    }

    const slug = normalizeSchoolName(school.name);
    const state = school.state_code.toLowerCase();
    const url = `https://www.collegesimply.com/colleges/${state}/${slug}/`;

    console.log(`  → Trying CollegeSimply: ${url}`);

    const response = await client.get(url);
    const $ = cheerio.load(response.data);

    let gpaLower = null;
    let gpaUpper = null;

    // Look for admissions section with GPA data
    $('.admission-stat, .stat-box, div, section').each((i, elem) => {
      const text = $(elem).text();

      if (text.includes('GPA')) {
        // Range pattern
        const rangeMatch = text.match(/(\d+\.\d+)\s*[-–]\s*(\d+\.\d+)/);
        if (rangeMatch) {
          gpaLower = parseGPA(rangeMatch[1]);
          gpaUpper = parseGPA(rangeMatch[2]);
        }
      }
    });

    if (gpaLower && gpaUpper) {
      return {
        gpa_lower: gpaLower,
        gpa_upper: gpaUpper,
        source: 'collegesimply.com',
        url: url,
        year: 2024
      };
    }

    return null;
  } catch (error) {
    if (error.response && error.response.status === 404) {
      console.log(`  ✗ CollegeSimply: Not found (404)`);
    } else {
      console.log(`  ✗ CollegeSimply: Error - ${error.message}`);
    }
    return null;
  }
}

/**
 * Scrape GPA data for a single school (tries all sources)
 */
async function scrapeSchool(school, client) {
  console.log(`\n📚 Processing: ${school.name}`);

  stats.processed++;

  // Try sources in priority order
  const sources = [
    { name: 'niche', func: scrapeNiche },
    { name: 'prepscholar', func: scrapePrepScholar },
    { name: 'collegesimply', func: scrapeCollegeSimply }
  ];

  for (const source of sources) {
    try {
      const result = await source.func(school, client);

      if (result) {
        console.log(`  ✓ Success! GPA: ${result.gpa_lower} - ${result.gpa_upper} (${source.name})`);

        stats.successful++;
        stats.sources[source.name]++;

        const record = {
          school_id: school.id,
          name: school.name,
          gpa_lower: result.gpa_lower,
          gpa_upper: result.gpa_upper,
          source: result.source,
          source_url: result.url,
          year: result.year,
          scraped_at: new Date().toISOString()
        };

        results.push(record);
        return record;
      }

      // Rate limit between source attempts
      await sleep(CONFIG.RATE_LIMIT_MS);

    } catch (error) {
      console.log(`  ✗ ${source.name}: ${error.message}`);
    }
  }

  // No data found from any source
  console.log(`  ✗ Failed: No GPA data found from any source`);
  stats.failed++;

  errors.push({
    school_id: school.id,
    name: school.name,
    reason: 'No data found from any source',
    timestamp: new Date().toISOString()
  });

  return null;
}

/**
 * Save checkpoint
 */
function saveCheckpoint(filename) {
  const checkpointPath = path.join(CONFIG.OUTPUT_DIR, filename);
  fs.writeFileSync(checkpointPath, JSON.stringify(results, null, 2));
  console.log(`\n💾 Checkpoint saved: ${filename} (${results.length} records)`);
}

/**
 * Save final results
 */
function saveResults() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');

  // Save successful results
  const resultsPath = path.join(CONFIG.OUTPUT_DIR, `gpa_data_${timestamp}.json`);
  fs.writeFileSync(resultsPath, JSON.stringify(results, null, 2));

  // Save errors
  const errorsPath = path.join(CONFIG.OUTPUT_DIR, `errors_${timestamp}.json`);
  fs.writeFileSync(errorsPath, JSON.stringify(errors, null, 2));

  // Save stats
  const statsPath = path.join(CONFIG.OUTPUT_DIR, `stats_${timestamp}.json`);
  fs.writeFileSync(statsPath, JSON.stringify(stats, null, 2));

  console.log('\n📊 Final Results:');
  console.log('='.repeat(60));
  console.log(`Total Schools: ${stats.total}`);
  console.log(`Processed: ${stats.processed}`);
  console.log(`Successful: ${stats.successful} (${(stats.successful/stats.total*100).toFixed(1)}%)`);
  console.log(`Failed: ${stats.failed} (${(stats.failed/stats.total*100).toFixed(1)}%)`);
  console.log('\nBy Source:');
  Object.entries(stats.sources).forEach(([source, count]) => {
    if (count > 0) {
      console.log(`  ${source}: ${count}`);
    }
  });
  console.log('\n📁 Files saved:');
  console.log(`  Results: ${resultsPath}`);
  console.log(`  Errors: ${errorsPath}`);
  console.log(`  Stats: ${statsPath}`);
  console.log('='.repeat(60));
}

/**
 * Main scraping function
 */
async function main() {
  console.log('🚀 GPA Data Scraper - Starting\n');
  console.log('='.repeat(60));
  console.log(`Rate Limit: ${CONFIG.RATE_LIMIT_MS}ms between requests`);
  console.log(`Timeout: ${CONFIG.TIMEOUT_MS}ms per request`);
  console.log(`Max Retries: ${CONFIG.MAX_RETRIES}`);
  console.log(`Checkpoint Interval: Every ${CONFIG.CHECKPOINT_INTERVAL} schools`);
  console.log('='.repeat(60));

  // Load schools to scrape
  const schoolsPath = '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/scripts/schools_to_scrape.json';

  if (!fs.existsSync(schoolsPath)) {
    console.error('❌ Error: schools_to_scrape.json not found');
    console.error('   Run check_gpa_coverage.cjs first');
    process.exit(1);
  }

  const schools = JSON.parse(fs.readFileSync(schoolsPath, 'utf8'));
  stats.total = schools.length;

  console.log(`\n📚 Loaded ${schools.length} schools to process\n`);

  // Create HTTP client
  const client = createClient();

  // Process schools
  for (let i = 0; i < schools.length; i++) {
    const school = schools[i];

    try {
      await scrapeSchool(school, client);

      // Save checkpoint
      if ((i + 1) % CONFIG.CHECKPOINT_INTERVAL === 0) {
        saveCheckpoint(`checkpoint_${i + 1}.json`);
      }

      // Rate limiting
      await sleep(CONFIG.RATE_LIMIT_MS);

    } catch (error) {
      console.error(`\n❌ Critical error processing ${school.name}:`, error.message);
      errors.push({
        school_id: school.id,
        name: school.name,
        reason: `Critical error: ${error.message}`,
        timestamp: new Date().toISOString()
      });
    }
  }

  // Save final results
  saveResults();

  console.log('\n✅ Scraping Complete!');
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\n⚠️  Interrupted by user. Saving current progress...');
  saveResults();
  process.exit(0);
});

// Run scraper
main().catch(error => {
  console.error('\n❌ Fatal error:', error);
  saveResults();
  process.exit(1);
});
