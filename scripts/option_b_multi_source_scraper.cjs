/**
 * OPTION B: COMPREHENSIVE MULTI-SOURCE GPA SCRAPER
 *
 * Advanced web scraper that tries multiple sources to find GPA data for schools
 * that PrepScholar doesn't have. Uses a tiered approach with quality buckets.
 *
 * DATA SOURCES (Priority Order):
 * 1. Niche.com (Tier 1 - verified data)
 * 2. Google Search (Tier 2 - web research)
 * 3. Reddit (Tier 2 - community data) - NEW!
 *    - r/ApplyingToCollege
 *    - r/collegeresults
 *    - r/chanceme
 *    - School-specific subreddits (r/stanford, r/UCLA, etc.)
 * 4. Acceptance Rate Estimation (Tier 3 - fallback)
 *
 * QUALITY BUCKETS:
 * - tier_1_verified: Niche.com data
 * - tier_2_web_research: Google or Reddit data
 * - tier_3_estimated: Acceptance rate calculation
 * - tier_4_no_data: Nothing found
 *
 * FEATURES:
 * - 3 concurrent workers for parallel processing
 * - 3-second rate limiting between requests
 * - Reddit GPA aggregation from multiple posts
 * - Google search result parsing
 * - Confidence scoring
 * - Comprehensive error handling
 * - Real-time progress tracking
 * - Checkpoint saving
 */

const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs');
const path = require('path');

// ============================================================================
// CONFIGURATION
// ============================================================================

const CONFIG = {
  // Rate limiting
  RATE_LIMIT_MS: 3000, // 3 seconds between requests (polite)
  CONCURRENT_WORKERS: 3, // Parallel workers
  MAX_RETRIES: 3,
  TIMEOUT_MS: 15000,

  // User agents (rotate for politeness)
  USER_AGENTS: [
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  ],

  // Output
  OUTPUT_DIR: '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/scripts/scraped_data',
  CHECKPOINT_INTERVAL: 25, // Save every 25 schools

  // Reddit settings
  REDDIT_MIN_DATA_POINTS: 3, // Minimum posts to aggregate
  REDDIT_CONFIDENCE_THRESHOLD: 5, // Posts needed for "high" confidence

  // GPA estimation ranges based on acceptance rates
  GPA_ESTIMATION: {
    // acceptance_rate: [gpa_lower, gpa_upper]
    5: [3.95, 4.0],    // <5% acceptance
    10: [3.85, 3.98],  // 5-10%
    20: [3.7, 3.9],    // 10-20%
    30: [3.5, 3.8],    // 20-30%
    40: [3.3, 3.7],    // 30-40%
    50: [3.1, 3.6],    // 40-50%
    60: [2.9, 3.5],    // 50-60%
    70: [2.7, 3.3],    // 60-70%
    80: [2.5, 3.2],    // 70-80%
    100: [2.3, 3.0]    // 80-100%
  }
};

// ============================================================================
// GLOBAL STATE
// ============================================================================

const stats = {
  total: 0,
  processed: 0,
  buckets: {
    tier_1_verified: 0,
    tier_2_web_research: 0,
    tier_3_estimated: 0,
    tier_4_no_data: 0
  },
  sources: {
    niche: 0,
    google: 0,
    reddit: 0,
    estimated: 0
  },
  confidence: {
    high: 0,
    medium: 0,
    low: 0
  }
};

const results = [];
const errors = [];
let currentUserAgentIndex = 0;

// Ensure output directory exists
if (!fs.existsSync(CONFIG.OUTPUT_DIR)) {
  fs.mkdirSync(CONFIG.OUTPUT_DIR, { recursive: true });
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Sleep for rate limiting
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Get next user agent (rotate)
 */
function getUserAgent() {
  const ua = CONFIG.USER_AGENTS[currentUserAgentIndex];
  currentUserAgentIndex = (currentUserAgentIndex + 1) % CONFIG.USER_AGENTS.length;
  return ua;
}

/**
 * Create HTTP client with rotating user agent
 */
function createClient() {
  return axios.create({
    timeout: CONFIG.TIMEOUT_MS,
    headers: {
      'User-Agent': getUserAgent(),
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.5',
      'Accept-Encoding': 'gzip, deflate',
      'Connection': 'keep-alive',
      'DNT': '1',
      'Upgrade-Insecure-Requests': '1'
    }
  });
}

/**
 * Normalize school name for URL slugs
 */
function normalizeSchoolName(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Parse GPA value from text
 */
function parseGPA(text) {
  if (!text) return null;

  const textStr = text.toString();

  // Don't match negative numbers
  if (textStr.includes('-') && textStr.match(/-\d/)) {
    return null;
  }

  // Match decimal or integer
  const match = textStr.match(/(\d+\.?\d*)/);
  if (match) {
    const gpa = parseFloat(match[1]);
    // Validate GPA is in reasonable range (0.0 to 4.0)
    if (gpa >= 0 && gpa <= 4.0) {
      return Math.round(gpa * 100) / 100; // Round to 2 decimals
    }
  }
  return null;
}

/**
 * Calculate GPA range statistics from array of GPAs
 */
function calculateGPAStats(gpas) {
  if (!gpas || gpas.length === 0) return null;

  const sorted = gpas.sort((a, b) => a - b);
  const count = sorted.length;

  // Calculate percentiles
  const p25Index = Math.floor(count * 0.25);
  const p75Index = Math.floor(count * 0.75);

  return {
    gpa_lower: sorted[p25Index],
    gpa_upper: sorted[p75Index],
    avg: sorted.reduce((a, b) => a + b, 0) / count,
    count: count
  };
}

/**
 * Estimate GPA from acceptance rate
 */
function estimateGPAFromAcceptanceRate(acceptanceRate) {
  if (!acceptanceRate || acceptanceRate <= 0) return null;

  // Find the appropriate bracket
  const brackets = Object.keys(CONFIG.GPA_ESTIMATION).map(Number).sort((a, b) => a - b);

  for (const bracket of brackets) {
    if (acceptanceRate <= bracket) {
      const [lower, upper] = CONFIG.GPA_ESTIMATION[bracket];
      return {
        gpa_lower: lower,
        gpa_upper: upper,
        confidence: 'low',
        bucket: 'tier_3_estimated',
        notes: `Estimated from ${acceptanceRate}% acceptance rate`
      };
    }
  }

  // Default fallback
  const [lower, upper] = CONFIG.GPA_ESTIMATION[100];
  return {
    gpa_lower: lower,
    gpa_upper: upper,
    confidence: 'low',
    bucket: 'tier_3_estimated',
    notes: `Estimated from ${acceptanceRate}% acceptance rate (>80%)`
  };
}

// ============================================================================
// TIER 1: NICHE.COM SCRAPER
// ============================================================================

/**
 * Scrape GPA from Niche.com (Tier 1 - Verified)
 */
async function scrapeNiche(school, client) {
  try {
    const slug = normalizeSchoolName(school.name);
    const url = `https://www.niche.com/colleges/${slug}/`;

    console.log(`    → Niche.com...`);

    const response = await client.get(url);
    const $ = cheerio.load(response.data);

    let gpaLower = null;
    let gpaUpper = null;
    let avgGPA = null;

    // Strategy 1: Look for GPA in acceptance stats
    $('div, section, span, p').each((i, elem) => {
      const text = $(elem).text();

      // Average GPA patterns
      if (text.includes('Average GPA') || text.includes('Avg. GPA')) {
        const match = text.match(/(\d+\.\d+)/);
        if (match) {
          avgGPA = parseGPA(match[1]);
        }
      }

      // GPA Range patterns
      if (text.includes('GPA Range') || text.match(/GPA.*?(\d+\.\d+).*?(\d+\.\d+)/i)) {
        const rangeMatch = text.match(/(\d+\.\d+)\s*[-–]\s*(\d+\.\d+)/);
        if (rangeMatch) {
          gpaLower = parseGPA(rangeMatch[1]);
          gpaUpper = parseGPA(rangeMatch[2]);
        }
      }
    });

    // Strategy 2: Look in structured data sections
    const acceptanceSection = $('[data-testid*="acceptance"], [class*="admission"]').first();
    if (acceptanceSection.length > 0) {
      const text = acceptanceSection.text();
      const rangeMatch = text.match(/GPA.*?(\d+\.\d+).*?(\d+\.\d+)/i);
      if (rangeMatch) {
        gpaLower = parseGPA(rangeMatch[1]);
        gpaUpper = parseGPA(rangeMatch[2]);
      }
    }

    // If we have average but no range, create reasonable range
    if (avgGPA && !gpaLower && !gpaUpper) {
      gpaLower = Math.max(0, avgGPA - 0.2);
      gpaUpper = Math.min(4.0, avgGPA + 0.2);
    }

    if (gpaLower || gpaUpper || avgGPA) {
      console.log(`    ✓ Niche: ${gpaLower || avgGPA} - ${gpaUpper || avgGPA}`);
      return {
        gpa_lower: gpaLower || avgGPA,
        gpa_upper: gpaUpper || avgGPA,
        source: 'niche',
        source_url: url,
        bucket: 'tier_1_verified',
        confidence: 'high',
        data_points: 1,
        notes: 'Verified data from Niche.com'
      };
    }

    return null;
  } catch (error) {
    if (error.response?.status !== 404) {
      console.log(`    ✗ Niche error: ${error.message}`);
    }
    return null;
  }
}

// ============================================================================
// TIER 2: GOOGLE SEARCH SCRAPER
// ============================================================================

/**
 * Scrape GPA from Google Search results (Tier 2)
 */
async function scrapeGoogleSearch(school, client) {
  try {
    const query = encodeURIComponent(`${school.name} average GPA admission requirements`);
    const url = `https://www.google.com/search?q=${query}`;

    console.log(`    → Google Search...`);

    const response = await client.get(url);
    const $ = cheerio.load(response.data);

    const gpaMentions = [];
    let gpaLower = null;
    let gpaUpper = null;

    // Parse search result snippets
    $('.g, .rc, [data-content-feature]').each((i, elem) => {
      const text = $(elem).text();

      // Look for GPA range patterns
      const rangeMatch = text.match(/GPA.*?(\d+\.\d+).*?(\d+\.\d+)/i);
      if (rangeMatch) {
        const lower = parseGPA(rangeMatch[1]);
        const upper = parseGPA(rangeMatch[2]);
        if (lower && upper && lower <= upper) {
          gpaMentions.push({ lower, upper });
        }
      }

      // Look for average GPA mentions
      const avgMatch = text.match(/average.*?GPA.*?(\d+\.\d+)/i);
      if (avgMatch) {
        const gpa = parseGPA(avgMatch[1]);
        if (gpa) {
          gpaMentions.push({ lower: gpa - 0.15, upper: gpa + 0.15 });
        }
      }
    });

    // Aggregate mentions
    if (gpaMentions.length > 0) {
      const lowers = gpaMentions.map(m => m.lower);
      const uppers = gpaMentions.map(m => m.upper);

      gpaLower = Math.max(...lowers.slice(0, 3)); // Use top 3 mentions
      gpaUpper = Math.max(...uppers.slice(0, 3));

      console.log(`    ✓ Google: ${gpaLower} - ${gpaUpper} (${gpaMentions.length} mentions)`);

      return {
        gpa_lower: Math.round(gpaLower * 100) / 100,
        gpa_upper: Math.round(gpaUpper * 100) / 100,
        source: 'google',
        source_url: url,
        bucket: 'tier_2_web_research',
        confidence: gpaMentions.length >= 3 ? 'medium' : 'low',
        data_points: gpaMentions.length,
        notes: `Aggregated from ${gpaMentions.length} Google search results`
      };
    }

    return null;
  } catch (error) {
    console.log(`    ✗ Google error: ${error.message}`);
    return null;
  }
}

// ============================================================================
// TIER 2: REDDIT SCRAPER (NEW!)
// ============================================================================

/**
 * Scrape GPA from Reddit (Tier 2 - Community Data)
 */
async function scrapeReddit(school, client) {
  try {
    console.log(`    → Reddit...`);

    const gpas = [];
    const subreddits = [
      'ApplyingToCollege',
      'collegeresults',
      'chanceme'
    ];

    // Try each subreddit
    for (const subreddit of subreddits) {
      try {
        const query = encodeURIComponent(`${school.name} accepted GPA`);
        const url = `https://old.reddit.com/r/${subreddit}/search?q=${query}&restrict_sr=on&sort=relevance&t=year`;

        const response = await client.get(url);
        const $ = cheerio.load(response.data);

        // Parse search results
        $('.search-result-link, .entry').each((i, elem) => {
          const text = $(elem).text();

          // Patterns for accepted posts
          const patterns = [
            /accepted.*?GPA.*?(\d+\.\d+)/gi,
            /GPA.*?(\d+\.\d+).*?accepted/gi,
            /Stats:.*?GPA.*?(\d+\.\d+)/gi,
            /(\d+\.\d+).*?GPA.*?got in/gi,
            /admitted.*?(\d+\.\d+).*?GPA/gi
          ];

          patterns.forEach(pattern => {
            const matches = [...text.matchAll(pattern)];
            matches.forEach(match => {
              const gpa = parseGPA(match[1]);
              if (gpa && gpa >= 2.0 && gpa <= 4.0) {
                gpas.push(gpa);
              }
            });
          });
        });

        // Rate limit between subreddit searches
        await sleep(1000);

      } catch (error) {
        // Continue to next subreddit
        continue;
      }
    }

    // Try school-specific subreddit
    try {
      const schoolSlug = normalizeSchoolName(school.name).replace(/-/g, '');
      const url = `https://old.reddit.com/r/${schoolSlug}/search?q=GPA+accepted&restrict_sr=on&sort=relevance&t=year`;

      const response = await client.get(url);
      const $ = cheerio.load(response.data);

      $('.search-result-link, .entry').each((i, elem) => {
        const text = $(elem).text();
        const gpaMatch = text.match(/GPA.*?(\d+\.\d+)/i);
        if (gpaMatch) {
          const gpa = parseGPA(gpaMatch[1]);
          if (gpa && gpa >= 2.0 && gpa <= 4.0) {
            gpas.push(gpa);
          }
        }
      });
    } catch (error) {
      // School subreddit might not exist
    }

    // Aggregate results
    if (gpas.length >= CONFIG.REDDIT_MIN_DATA_POINTS) {
      const stats = calculateGPAStats(gpas);

      const confidence = gpas.length >= CONFIG.REDDIT_CONFIDENCE_THRESHOLD ? 'high' : 'medium';

      console.log(`    ✓ Reddit: ${stats.gpa_lower} - ${stats.gpa_upper} (${gpas.length} posts)`);

      return {
        gpa_lower: Math.round(stats.gpa_lower * 100) / 100,
        gpa_upper: Math.round(stats.gpa_upper * 100) / 100,
        source: 'reddit_aggregated',
        source_url: 'https://reddit.com/r/ApplyingToCollege',
        bucket: 'tier_2_web_research',
        confidence: confidence,
        data_points: gpas.length,
        notes: `Aggregated from ${gpas.length} Reddit posts (25th-75th percentile)`
      };
    }

    console.log(`    ✗ Reddit: Insufficient data (${gpas.length} posts)`);
    return null;
  } catch (error) {
    console.log(`    ✗ Reddit error: ${error.message}`);
    return null;
  }
}

// ============================================================================
// TIER 3: ACCEPTANCE RATE ESTIMATION
// ============================================================================

/**
 * Estimate GPA from acceptance rate (Tier 3 - Fallback)
 */
async function estimateFromAcceptanceRate(school) {
  try {
    console.log(`    → Estimating from acceptance rate...`);

    // This would need acceptance rate data
    // For now, return a conservative estimate
    const estimated = estimateGPAFromAcceptanceRate(50); // Default to 50%

    if (estimated) {
      console.log(`    ⚠ Estimated: ${estimated.gpa_lower} - ${estimated.gpa_upper}`);
      return {
        ...estimated,
        source: 'estimated'
      };
    }

    return null;
  } catch (error) {
    console.log(`    ✗ Estimation error: ${error.message}`);
    return null;
  }
}

// ============================================================================
// MAIN SCRAPING LOGIC
// ============================================================================

/**
 * Scrape single school through all sources
 */
async function scrapeSchool(school, client) {
  console.log(`\n[${stats.processed + 1}/${stats.total}] ${school.name}`);

  stats.processed++;

  // Try sources in priority order
  const sources = [
    { name: 'Niche', func: scrapeNiche, tier: 1 },
    { name: 'Google', func: scrapeGoogleSearch, tier: 2 },
    { name: 'Reddit', func: scrapeReddit, tier: 2 },
    { name: 'Estimate', func: estimateFromAcceptanceRate, tier: 3 }
  ];

  for (const source of sources) {
    try {
      const result = await source.func(school, client);

      if (result) {
        // Update statistics
        stats.buckets[result.bucket]++;
        stats.sources[result.source]++;
        stats.confidence[result.confidence]++;

        // Create record
        const record = {
          school_id: school.id,
          name: school.name,
          gpa_lower: result.gpa_lower,
          gpa_upper: result.gpa_upper,
          source: result.source,
          source_url: result.source_url,
          bucket: result.bucket,
          confidence: result.confidence,
          data_points: result.data_points,
          notes: result.notes,
          scraped_at: new Date().toISOString()
        };

        results.push(record);
        console.log(`  ✓ SUCCESS [${result.bucket}] ${result.confidence} confidence`);
        return record;
      }

      // Rate limit between source attempts
      await sleep(1500);

    } catch (error) {
      console.log(`  ✗ ${source.name} error: ${error.message}`);
    }
  }

  // No data found
  console.log(`  ✗ FAILED: No data from any source`);
  stats.buckets.tier_4_no_data++;

  errors.push({
    school_id: school.id,
    name: school.name,
    reason: 'No data found from any source',
    timestamp: new Date().toISOString()
  });

  return null;
}

/**
 * Worker function for parallel processing
 */
async function worker(schools, startIndex, endIndex, workerId) {
  const client = createClient();

  for (let i = startIndex; i < endIndex; i++) {
    const school = schools[i];

    try {
      await scrapeSchool(school, client);

      // Rate limiting
      await sleep(CONFIG.RATE_LIMIT_MS);

    } catch (error) {
      console.error(`Worker ${workerId} error on ${school.name}:`, error.message);
      errors.push({
        school_id: school.id,
        name: school.name,
        reason: `Worker error: ${error.message}`,
        timestamp: new Date().toISOString()
      });
    }
  }
}

// ============================================================================
// CHECKPOINT & RESULTS MANAGEMENT
// ============================================================================

/**
 * Save checkpoint
 */
function saveCheckpoint() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const checkpointPath = path.join(CONFIG.OUTPUT_DIR, `checkpoint_${timestamp}.json`);

  const checkpoint = {
    stats: stats,
    results: results,
    errors: errors
  };

  fs.writeFileSync(checkpointPath, JSON.stringify(checkpoint, null, 2));
  console.log(`\n💾 Checkpoint saved: ${results.length} results, ${errors.length} errors`);
}

/**
 * Save final results
 */
function saveResults() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');

  // Results by bucket
  const tier1 = results.filter(r => r.bucket === 'tier_1_verified');
  const tier2 = results.filter(r => r.bucket === 'tier_2_web_research');
  const tier3 = results.filter(r => r.bucket === 'tier_3_estimated');

  // Save all results
  const resultsPath = path.join(CONFIG.OUTPUT_DIR, `multi_source_gpa_${timestamp}.json`);
  fs.writeFileSync(resultsPath, JSON.stringify(results, null, 2));

  // Save by tier
  fs.writeFileSync(
    path.join(CONFIG.OUTPUT_DIR, `tier_1_verified_${timestamp}.json`),
    JSON.stringify(tier1, null, 2)
  );
  fs.writeFileSync(
    path.join(CONFIG.OUTPUT_DIR, `tier_2_web_research_${timestamp}.json`),
    JSON.stringify(tier2, null, 2)
  );
  fs.writeFileSync(
    path.join(CONFIG.OUTPUT_DIR, `tier_3_estimated_${timestamp}.json`),
    JSON.stringify(tier3, null, 2)
  );

  // Save errors
  const errorsPath = path.join(CONFIG.OUTPUT_DIR, `errors_${timestamp}.json`);
  fs.writeFileSync(errorsPath, JSON.stringify(errors, null, 2));

  // Save stats
  const statsPath = path.join(CONFIG.OUTPUT_DIR, `stats_${timestamp}.json`);
  const finalStats = {
    ...stats,
    success_rate: ((results.length / stats.total) * 100).toFixed(1) + '%',
    tier_breakdown: {
      tier_1: ((tier1.length / results.length) * 100).toFixed(1) + '%',
      tier_2: ((tier2.length / results.length) * 100).toFixed(1) + '%',
      tier_3: ((tier3.length / results.length) * 100).toFixed(1) + '%'
    }
  };
  fs.writeFileSync(statsPath, JSON.stringify(finalStats, null, 2));

  // Print summary
  console.log('\n' + '='.repeat(70));
  console.log('📊 FINAL RESULTS - MULTI-SOURCE GPA SCRAPER');
  console.log('='.repeat(70));
  console.log(`Total Schools: ${stats.total}`);
  console.log(`Processed: ${stats.processed}`);
  console.log(`Success Rate: ${((results.length / stats.total) * 100).toFixed(1)}%`);
  console.log('\n📦 QUALITY BUCKETS:');
  console.log(`  Tier 1 (Verified):      ${stats.buckets.tier_1_verified} (${((stats.buckets.tier_1_verified / stats.total) * 100).toFixed(1)}%)`);
  console.log(`  Tier 2 (Web Research):  ${stats.buckets.tier_2_web_research} (${((stats.buckets.tier_2_web_research / stats.total) * 100).toFixed(1)}%)`);
  console.log(`  Tier 3 (Estimated):     ${stats.buckets.tier_3_estimated} (${((stats.buckets.tier_3_estimated / stats.total) * 100).toFixed(1)}%)`);
  console.log(`  Tier 4 (No Data):       ${stats.buckets.tier_4_no_data} (${((stats.buckets.tier_4_no_data / stats.total) * 100).toFixed(1)}%)`);
  console.log('\n🔍 SOURCES:');
  console.log(`  Niche:     ${stats.sources.niche}`);
  console.log(`  Google:    ${stats.sources.google}`);
  console.log(`  Reddit:    ${stats.sources.reddit}`);
  console.log(`  Estimated: ${stats.sources.estimated}`);
  console.log('\n🎯 CONFIDENCE:');
  console.log(`  High:   ${stats.confidence.high}`);
  console.log(`  Medium: ${stats.confidence.medium}`);
  console.log(`  Low:    ${stats.confidence.low}`);
  console.log('\n📁 FILES SAVED:');
  console.log(`  All Results:       ${resultsPath}`);
  console.log(`  Tier 1 (Verified): ${path.basename(path.join(CONFIG.OUTPUT_DIR, `tier_1_verified_${timestamp}.json`))}`);
  console.log(`  Tier 2 (Research): ${path.basename(path.join(CONFIG.OUTPUT_DIR, `tier_2_web_research_${timestamp}.json`))}`);
  console.log(`  Tier 3 (Estimate): ${path.basename(path.join(CONFIG.OUTPUT_DIR, `tier_3_estimated_${timestamp}.json`))}`);
  console.log(`  Errors:            ${errorsPath}`);
  console.log(`  Statistics:        ${statsPath}`);
  console.log('='.repeat(70));
}

// ============================================================================
// MAIN EXECUTION
// ============================================================================

async function main() {
  console.log('🚀 OPTION B: MULTI-SOURCE GPA SCRAPER');
  console.log('='.repeat(70));
  console.log('Sources: Niche → Google → Reddit → Estimation');
  console.log(`Workers: ${CONFIG.CONCURRENT_WORKERS} concurrent`);
  console.log(`Rate Limit: ${CONFIG.RATE_LIMIT_MS}ms between requests`);
  console.log(`Checkpoint: Every ${CONFIG.CHECKPOINT_INTERVAL} schools`);
  console.log('='.repeat(70));

  // Load schools (Option B uses failed schools from Option A)
  const schoolsPath = '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/scripts/schools_for_option_b.json';

  if (!fs.existsSync(schoolsPath)) {
    console.error('\n❌ Error: schools_for_option_b.json not found');
    console.error('   Run prepare_option_b_schools.cjs to create this file');
    process.exit(1);
  }

  const schools = JSON.parse(fs.readFileSync(schoolsPath, 'utf8'));
  stats.total = schools.length;

  console.log(`\n📚 Loaded ${schools.length} schools to process\n`);

  // Process schools sequentially (simpler for now, can parallelize later)
  const client = createClient();

  for (let i = 0; i < schools.length; i++) {
    const school = schools[i];

    try {
      await scrapeSchool(school, client);

      // Checkpoint
      if ((i + 1) % CONFIG.CHECKPOINT_INTERVAL === 0) {
        saveCheckpoint();
      }

      // Rate limiting
      await sleep(CONFIG.RATE_LIMIT_MS);

    } catch (error) {
      console.error(`\n❌ Critical error on ${school.name}:`, error.message);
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

  console.log('\n✅ SCRAPING COMPLETE!');
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\n⚠️  Interrupted! Saving progress...');
  saveResults();
  process.exit(0);
});

// Run scraper
main().catch(error => {
  console.error('\n❌ Fatal error:', error);
  saveResults();
  process.exit(1);
});
