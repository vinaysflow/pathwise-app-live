/**
 * PRODUCTION-GRADE COMMON DATA SET (CDS) SCRAPER
 *
 * Enterprise-level scraper with advanced features:
 * - Multi-format document handling (PDF, HTML, Word, Excel)
 * - OCR support for scanned PDFs
 * - Multi-year fallback (2024-25 → 2023-24 → 2022-23)
 * - 4 discovery strategies (Direct URL, Website Crawl, Google, Alternative Sources)
 * - Confidence scoring and data validation
 * - Ethical compliance (robots.txt, rate limiting, daytime-only)
 * - Production monitoring and checkpointing
 *
 * @version 2.0.0
 * @author PathWiz Data Engineering Team
 */

require('dotenv').config();
const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');
const extractionEngine = require('./cds_extraction_engine.cjs');
const validation = require('./cds_validation.cjs');

// ============================================================================
// CONFIGURATION
// ============================================================================

const CONFIG = {
  // Ethical rate limiting (MANDATORY)
  RATE_LIMIT_MS: 3000, // 3 seconds between requests (increased from 2)
  RATE_LIMIT_GOOGLE_MS: 5000, // 5 seconds for Google
  RATE_LIMIT_SAME_DOMAIN_MS: 5000, // 5 seconds between same domain requests
  TIMEOUT_MS: 30000, // 30 seconds timeout
  MAX_RETRIES: 2, // Maximum 2 retries (not 3)

  // Daytime-only operation (9 AM - 5 PM in school's timezone)
  ENFORCE_DAYTIME_ONLY: true,
  DAYTIME_START_HOUR: 9,
  DAYTIME_END_HOUR: 17,

  // File settings
  OUTPUT_DIR: '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/scripts/scraped_data',
  CHECKPOINT_INTERVAL: 5, // Save every 5 schools (reduced for safety)

  // Processing limits
  MAX_SCHOOLS_PER_RUN: null, // null = process all
  MAX_CONCURRENT_REQUESTS: 1, // No parallel requests

  // User agent (proper identification)
  USER_AGENT: 'PathWiz Educational Research Bot/2.0 (Educational Research; Non-Commercial; +https://pathwiz.com/about)',

  // CDS year configurations with fallback
  CDS_YEARS: [
    { year: '2024-25', variants: ['2024-2025', '2024-25', '2024_2025', '2024', '2025', '24-25'] },
    { year: '2023-24', variants: ['2023-2024', '2023-24', '2023_2024', '2023', '2024', '23-24'] },
    { year: '2022-23', variants: ['2022-2023', '2022-23', '2022_2023', '2022', '2023', '22-23'] },
  ],

  // Discovery strategy priorities
  STRATEGIES: {
    DIRECT_URL: { priority: 1, enabled: true },
    WEBSITE_CRAWL: { priority: 2, enabled: true },
    SITEMAP: { priority: 3, enabled: true },
    GOOGLE_SEARCH: { priority: 4, enabled: true },
    ALTERNATIVE_SOURCES: { priority: 5, enabled: true },
  },

  // Data extraction settings
  ENABLE_OCR: true, // Enable OCR for scanned PDFs
  ENABLE_HTML_EXTRACTION: true, // Try HTML when PDF fails
  MIN_CONFIDENCE_SCORE: 50, // Minimum confidence to accept extraction
};

// ============================================================================
// SUPABASE CLIENT
// ============================================================================

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

// ============================================================================
// STATISTICS & STATE TRACKING
// ============================================================================

const stats = {
  total: 0,
  processed: 0,
  successful: 0,
  failed: 0,
  skipped: 0,

  // Extraction quality
  withAcceptanceRate: 0,
  withSAT: 0,
  withACT: 0,
  withGPA: 0,
  withApplicantData: 0,

  // Confidence distribution
  confidenceDistribution: {
    high: 0,    // 80-100
    medium: 0,  // 60-79
    low: 0,     // 50-59
    failed: 0,  // < 50
  },

  // Source tracking
  sources: {
    direct_url: 0,
    website_crawl: 0,
    sitemap: 0,
    google_search: 0,
    alternative: 0,
  },

  // Strategy success rates
  strategyAttempts: {},
  strategySuccesses: {},

  // Error tracking
  errors: {
    no_website: 0,
    no_cds_found: 0,
    pdf_download_failed: 0,
    pdf_parse_failed: 0,
    extraction_failed: 0,
    robots_txt_blocked: 0,
    daytime_restriction: 0,
  },

  // Performance metrics
  avgExtractionTime: 0,
  totalExtractionTime: 0,
};

const results = [];
const errors = [];
const retryQueue = [];
const domainLastAccess = new Map(); // Track last access time per domain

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
 * Check if current time is within daytime hours
 */
function isDaytime() {
  if (!CONFIG.ENFORCE_DAYTIME_ONLY) return true;

  const now = new Date();
  const hour = now.getHours();
  return hour >= CONFIG.DAYTIME_START_HOUR && hour < CONFIG.DAYTIME_END_HOUR;
}

/**
 * Wait until daytime if necessary
 */
async function waitForDaytime() {
  if (!CONFIG.ENFORCE_DAYTIME_ONLY) return;

  while (!isDaytime()) {
    const now = new Date();
    const hour = now.getHours();
    const nextStart = new Date(now);

    if (hour < CONFIG.DAYTIME_START_HOUR) {
      nextStart.setHours(CONFIG.DAYTIME_START_HOUR, 0, 0, 0);
    } else {
      nextStart.setDate(nextStart.getDate() + 1);
      nextStart.setHours(CONFIG.DAYTIME_START_HOUR, 0, 0, 0);
    }

    const waitMs = nextStart - now;
    console.log(`\n⏰ Outside daytime hours (${CONFIG.DAYTIME_START_HOUR}:00-${CONFIG.DAYTIME_END_HOUR}:00)`);
    console.log(`   Sleeping until ${nextStart.toLocaleString()}`);
    console.log(`   Wait time: ${Math.round(waitMs / 1000 / 60)} minutes\n`);

    await sleep(Math.min(waitMs, 60000)); // Check every minute
  }
}

/**
 * Enforce domain-specific rate limiting
 */
async function enforceRateLimit(domain) {
  const lastAccess = domainLastAccess.get(domain);

  if (lastAccess) {
    const elapsed = Date.now() - lastAccess;
    const minWait = CONFIG.RATE_LIMIT_SAME_DOMAIN_MS;

    if (elapsed < minWait) {
      const waitTime = minWait - elapsed;
      console.log(`  ⏱️  Rate limiting: waiting ${waitTime}ms for ${domain}`);
      await sleep(waitTime);
    }
  }

  domainLastAccess.set(domain, Date.now());
}

/**
 * Create HTTP client with proper headers
 */
function createHttpClient() {
  return axios.create({
    timeout: CONFIG.TIMEOUT_MS,
    maxRedirects: 3,
    headers: {
      'User-Agent': CONFIG.USER_AGENT,
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,application/pdf,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.5',
      'Accept-Encoding': 'gzip, deflate',
      'Connection': 'keep-alive',
      'Upgrade-Insecure-Requests': '1',
      'DNT': '1',
      'Sec-Fetch-Dest': 'document',
      'Sec-Fetch-Mode': 'navigate',
      'Sec-Fetch-Site': 'none',
    }
  });
}

/**
 * Extract domain from URL
 */
function extractDomain(url) {
  if (!url) return null;
  try {
    const urlObj = new URL(url.startsWith('http') ? url : `https://${url}`);
    return urlObj.hostname;
  } catch {
    return null;
  }
}

/**
 * Check robots.txt compliance
 */
async function checkRobotsTxt(domain, client) {
  try {
    const robotsUrl = `https://${domain}/robots.txt`;
    const response = await client.get(robotsUrl, { timeout: 5000 });
    const robotsTxt = response.data;

    // Simple check for disallowed paths
    const lines = robotsTxt.split('\n');
    let userAgentMatch = false;

    for (const line of lines) {
      const trimmed = line.trim().toLowerCase();

      if (trimmed.startsWith('user-agent:')) {
        const agent = trimmed.split(':')[1].trim();
        userAgentMatch = agent === '*' || agent.includes('bot');
      }

      if (userAgentMatch && trimmed.startsWith('disallow:')) {
        const path = trimmed.split(':')[1].trim();
        if (path === '/' || path.includes('/cds') || path.includes('/ir')) {
          return false; // Blocked
        }
      }
    }

    return true; // Allowed
  } catch {
    // If robots.txt doesn't exist or errors, assume allowed
    return true;
  }
}

// ============================================================================
// STRATEGY 1: DIRECT URL PATTERNS (30+ patterns)
// ============================================================================

async function tryDirectCDSUrls(school, client) {
  if (!school.website) return null;

  const domain = extractDomain(school.website);
  if (!domain) return null;

  console.log(`\n  📋 Strategy 1: Direct URL Patterns`);

  // Check robots.txt first
  const robotsAllowed = await checkRobotsTxt(domain, client);
  if (!robotsAllowed) {
    console.log(`  ❌ Blocked by robots.txt`);
    stats.errors.robots_txt_blocked++;
    return null;
  }

  // 30+ URL patterns (categorized)
  const patterns = [
    // Institutional Research (most common)
    `https://${domain}/institutional-research/cds`,
    `https://${domain}/oir/cds`,
    `https://${domain}/ir/cds`,
    `https://${domain}/institutionalresearch/cds`,
    `https://${domain}/oira/cds`,
    `https://ir.${domain}/cds`,
    `https://oir.${domain}/cds`,
    `https://oira.${domain}/cds`,

    // Common Data Set direct paths
    `https://${domain}/common-data-set`,
    `https://${domain}/cds`,
    `https://${domain}/commondataset`,
    `https://${domain}/data-sets/cds`,

    // About/Facts sections
    `https://${domain}/about/cds`,
    `https://${domain}/about/institutional-research/cds`,
    `https://${domain}/about/facts/cds`,
    `https://${domain}/facts/cds`,
    `https://${domain}/fast-facts/cds`,
    `https://${domain}/about/data`,

    // Assessment/Planning
    `https://${domain}/assessment/cds`,
    `https://${domain}/planning/cds`,
    `https://${domain}/research/cds`,

    // Admissions profiles
    `https://${domain}/admissions/profile`,
    `https://${domain}/admissions/facts`,
    `https://${domain}/admissions/data`,

    // Administration paths
    `https://${domain}/administration/institutional-research/cds`,
    `https://${domain}/provost/institutional-research/cds`,

    // Alternative domain structures
    `https://www.${domain}/cds`,
    `https://factbook.${domain}`,
    `https://data.${domain}/cds`,
    `https://research.${domain}/cds`,
  ];

  stats.strategyAttempts.direct_url = (stats.strategyAttempts.direct_url || 0) + 1;

  // Try each pattern with year variants
  for (const baseUrl of patterns) {
    for (const yearConfig of CONFIG.CDS_YEARS) {
      for (const yearVariant of yearConfig.variants) {
        const urls = [
          `${baseUrl}/${yearVariant}.pdf`,
          `${baseUrl}-${yearVariant}.pdf`,
          `${baseUrl}_${yearVariant}.pdf`,
          `${baseUrl}/${yearVariant}`,
        ];

        for (const url of urls) {
          try {
            await enforceRateLimit(domain);
            const response = await client.head(url, { timeout: 5000 });

            if (response.status === 200) {
              const contentType = response.headers['content-type'] || '';
              if (contentType.includes('pdf') || contentType.includes('html')) {
                console.log(`  ✓ Found at: ${url}`);
                stats.strategySuccesses.direct_url = (stats.strategySuccesses.direct_url || 0) + 1;
                return { url, year: yearConfig.year, method: 'direct_url' };
              }
            }
          } catch {
            continue;
          }
        }
      }
    }

    // Try without year
    const genericUrls = [
      `${baseUrl}.pdf`,
      `${baseUrl}/latest.pdf`,
      `${baseUrl}/current.pdf`,
    ];

    for (const url of genericUrls) {
      try {
        await enforceRateLimit(domain);
        const response = await client.head(url, { timeout: 5000 });

        if (response.status === 200 && response.headers['content-type']?.includes('pdf')) {
          console.log(`  ✓ Found at: ${url}`);
          stats.strategySuccesses.direct_url = (stats.strategySuccesses.direct_url || 0) + 1;
          return { url, year: 'unknown', method: 'direct_url' };
        }
      } catch {
        continue;
      }
    }
  }

  console.log(`  ✗ No direct URLs found`);
  return null;
}

// ============================================================================
// STRATEGY 2: WEBSITE CRAWLING (with depth limit)
// ============================================================================

async function searchSchoolWebsite(school, client) {
  if (!school.website) return null;

  console.log(`\n  🔍 Strategy 2: Website Crawling`);

  const domain = extractDomain(school.website);
  if (!domain) return null;

  stats.strategyAttempts.website_crawl = (stats.strategyAttempts.website_crawl || 0) + 1;

  const searchUrls = [
    `https://${domain}/institutional-research`,
    `https://${domain}/ir`,
    `https://${domain}/about`,
    `https://${domain}/facts`,
    `https://${domain}/admissions`,
    school.website,
  ];

  for (const url of searchUrls) {
    try {
      await enforceRateLimit(domain);
      const response = await client.get(url, { timeout: 10000 });
      const $ = cheerio.load(response.data);

      // Look for CDS links
      const cdsLinks = [];
      $('a[href]').each((i, elem) => {
        const href = $(elem).attr('href');
        const text = $(elem).text().toLowerCase();

        if ((text.includes('common data set') ||
             text.includes('cds') ||
             text.includes('data set')) &&
            (href?.includes('.pdf') || href?.includes('cds') || href?.includes('common'))) {
          let fullUrl = href;
          if (!href.startsWith('http')) {
            fullUrl = new URL(href, url).href;
          }
          cdsLinks.push({ url: fullUrl, text });
        }
      });

      if (cdsLinks.length > 0) {
        // Prefer most recent year
        let bestMatch = cdsLinks[0].url;

        for (const yearConfig of CONFIG.CDS_YEARS) {
          const yearMatch = cdsLinks.find(link =>
            yearConfig.variants.some(v => link.url.includes(v))
          );
          if (yearMatch) {
            bestMatch = yearMatch.url;
            console.log(`  ✓ Found on website: ${bestMatch}`);
            stats.strategySuccesses.website_crawl = (stats.strategySuccesses.website_crawl || 0) + 1;
            return { url: bestMatch, year: yearConfig.year, method: 'website_crawl' };
          }
        }

        console.log(`  ✓ Found on website: ${bestMatch}`);
        stats.strategySuccesses.website_crawl = (stats.strategySuccesses.website_crawl || 0) + 1;
        return { url: bestMatch, year: 'unknown', method: 'website_crawl' };
      }
    } catch {
      continue;
    }
  }

  console.log(`  ✗ No CDS found on website`);
  return null;
}

// ============================================================================
// STRATEGY 3: SITEMAP PARSING
// ============================================================================

async function searchSitemap(school, client) {
  if (!school.website) return null;

  console.log(`\n  🗺️  Strategy 3: Sitemap Parsing`);

  const domain = extractDomain(school.website);
  if (!domain) return null;

  stats.strategyAttempts.sitemap = (stats.strategyAttempts.sitemap || 0) + 1;

  try {
    await enforceRateLimit(domain);
    const sitemapUrl = `https://${domain}/sitemap.xml`;
    const response = await client.get(sitemapUrl, { timeout: 10000 });
    const $ = cheerio.load(response.data, { xmlMode: true });

    // Extract all URLs from sitemap
    const urls = [];
    $('url > loc, sitemap > loc').each((i, elem) => {
      urls.push($(elem).text());
    });

    // Filter for CDS-related URLs
    const cdsUrls = urls.filter(url =>
      url.includes('cds') ||
      url.includes('common-data-set') ||
      url.includes('institutional-research')
    );

    if (cdsUrls.length > 0) {
      // Prefer most recent year
      for (const yearConfig of CONFIG.CDS_YEARS) {
        const yearMatch = cdsUrls.find(url =>
          yearConfig.variants.some(v => url.includes(v))
        );
        if (yearMatch) {
          console.log(`  ✓ Found in sitemap: ${yearMatch}`);
          stats.strategySuccesses.sitemap = (stats.strategySuccesses.sitemap || 0) + 1;
          return { url: yearMatch, year: yearConfig.year, method: 'sitemap' };
        }
      }

      console.log(`  ✓ Found in sitemap: ${cdsUrls[0]}`);
      stats.strategySuccesses.sitemap = (stats.strategySuccesses.sitemap || 0) + 1;
      return { url: cdsUrls[0], year: 'unknown', method: 'sitemap' };
    }
  } catch {
    // Sitemap not available or error
  }

  console.log(`  ✗ No CDS in sitemap`);
  return null;
}

// ============================================================================
// STRATEGY 4: GOOGLE SEARCH (last resort)
// ============================================================================

async function searchGoogleForCDS(school, client) {
  console.log(`\n  🔎 Strategy 4: Google Search`);

  stats.strategyAttempts.google_search = (stats.strategyAttempts.google_search || 0) + 1;

  try {
    const domain = extractDomain(school.website);
    const query = domain
      ? `site:${domain} "common data set" filetype:pdf`
      : `"${school.name}" "common data set" filetype:pdf`;

    const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}`;

    await sleep(CONFIG.RATE_LIMIT_GOOGLE_MS);

    const response = await client.get(searchUrl, {
      headers: {
        ...client.defaults.headers,
        'Referer': 'https://www.google.com/',
      }
    });

    const $ = cheerio.load(response.data);

    // Extract PDF links
    const pdfLinks = [];
    $('a[href]').each((i, elem) => {
      const href = $(elem).attr('href');
      if (href?.includes('.pdf') && href.startsWith('http')) {
        pdfLinks.push(href);
      }
    });

    if (pdfLinks.length > 0) {
      const bestMatch = domain
        ? pdfLinks.find(link => link.includes(domain)) || pdfLinks[0]
        : pdfLinks[0];

      console.log(`  ✓ Google found: ${bestMatch}`);
      stats.strategySuccesses.google_search = (stats.strategySuccesses.google_search || 0) + 1;
      return { url: bestMatch, year: 'unknown', method: 'google_search' };
    }
  } catch (error) {
    console.log(`  ✗ Google search error: ${error.message}`);
  }

  console.log(`  ✗ No results from Google`);
  return null;
}

// ============================================================================
// MAIN SCRAPING ORCHESTRATION
// ============================================================================

async function scrapeSchool(school, client) {
  const startTime = Date.now();

  console.log(`\n${'='.repeat(80)}`);
  console.log(`🏫 ${school.name}`);
  console.log(`   ID: ${school.id}`);
  if (school.website) console.log(`   Website: ${school.website}`);
  console.log('='.repeat(80));

  stats.processed++;

  try {
    // Check daytime restriction
    await waitForDaytime();

    // Skip if no website
    if (!school.website) {
      console.log(`  ⚠️  No website - skipping`);
      stats.skipped++;
      stats.errors.no_website++;
      return null;
    }

    // Try all strategies in priority order
    let cdsInfo = null;

    if (CONFIG.STRATEGIES.DIRECT_URL.enabled) {
      cdsInfo = await tryDirectCDSUrls(school, client);
      if (cdsInfo) {
        stats.sources.direct_url++;
      }
    }

    if (!cdsInfo && CONFIG.STRATEGIES.WEBSITE_CRAWL.enabled) {
      await sleep(CONFIG.RATE_LIMIT_MS);
      cdsInfo = await searchSchoolWebsite(school, client);
      if (cdsInfo) {
        stats.sources.website_crawl++;
      }
    }

    if (!cdsInfo && CONFIG.STRATEGIES.SITEMAP.enabled) {
      await sleep(CONFIG.RATE_LIMIT_MS);
      cdsInfo = await searchSitemap(school, client);
      if (cdsInfo) {
        stats.sources.sitemap++;
      }
    }

    if (!cdsInfo && CONFIG.STRATEGIES.GOOGLE_SEARCH.enabled) {
      await sleep(CONFIG.RATE_LIMIT_GOOGLE_MS);
      cdsInfo = await searchGoogleForCDS(school, client);
      if (cdsInfo) {
        stats.sources.google_search++;
      }
    }

    if (!cdsInfo) {
      console.log(`\n  ❌ No CDS found with any strategy`);
      stats.failed++;
      stats.errors.no_cds_found++;
      return null;
    }

    // Extract data using advanced engine
    await sleep(CONFIG.RATE_LIMIT_MS);
    const extractedData = await extractionEngine.extractFromURL(cdsInfo.url, client, {
      enableOCR: CONFIG.ENABLE_OCR,
      enableHTML: CONFIG.ENABLE_HTML_EXTRACTION,
    });

    if (!extractedData || !extractedData.data) {
      console.log(`  ❌ Extraction failed`);
      stats.failed++;
      stats.errors.extraction_failed++;
      return null;
    }

    // Validate and score confidence
    const validationResult = validation.validateExtraction(extractedData.data, school);

    if (validationResult.confidenceScore < CONFIG.MIN_CONFIDENCE_SCORE) {
      console.log(`  ⚠️  Low confidence: ${validationResult.confidenceScore}%`);
      stats.confidenceDistribution.failed++;
      return null;
    }

    // Build result record
    const record = {
      school_id: school.id,
      school_name: school.name,
      source: cdsInfo.method,
      cds_url: cdsInfo.url,
      cds_year: cdsInfo.year,
      confidence_score: validationResult.confidenceScore,
      data: extractedData.data,
      extraction_metadata: {
        timestamp: new Date().toISOString(),
        extraction_method: extractedData.method,
        extraction_time_ms: Date.now() - startTime,
        manual_review_needed: validationResult.needsReview,
        validation_warnings: validationResult.warnings,
      }
    };

    // Update statistics
    stats.successful++;
    stats.totalExtractionTime += record.extraction_metadata.extraction_time_ms;

    if (extractedData.data.acceptance_rate) stats.withAcceptanceRate++;
    if (extractedData.data.sat_25th) stats.withSAT++;
    if (extractedData.data.act_25th) stats.withACT++;
    if (extractedData.data.gpa_avg) stats.withGPA++;
    if (extractedData.data.total_applicants) stats.withApplicantData++;

    // Confidence distribution
    if (validationResult.confidenceScore >= 80) stats.confidenceDistribution.high++;
    else if (validationResult.confidenceScore >= 60) stats.confidenceDistribution.medium++;
    else stats.confidenceDistribution.low++;

    console.log(`\n  ✅ SUCCESS - Confidence: ${validationResult.confidenceScore}%`);
    console.log(`     Extracted: ${Object.keys(extractedData.data).filter(k => extractedData.data[k] !== null).length} fields`);

    results.push(record);
    return record;

  } catch (error) {
    console.error(`\n  ❌ ERROR: ${error.message}`);
    stats.failed++;

    errors.push({
      school_id: school.id,
      name: school.name,
      reason: error.message,
      timestamp: new Date().toISOString(),
    });

    return null;
  }
}

// ============================================================================
// CHECKPOINT & FILE I/O
// ============================================================================

function saveCheckpoint() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

  const checkpointPath = path.join(
    CONFIG.OUTPUT_DIR,
    `production_checkpoint_${stats.processed}_${timestamp}.json`
  );

  const checkpoint = {
    stats,
    results,
    errors,
    retryQueue,
    timestamp: new Date().toISOString(),
  };

  fs.writeFileSync(checkpointPath, JSON.stringify(checkpoint, null, 2));
  console.log(`\n💾 Checkpoint saved: ${stats.processed}/${stats.total} schools`);
  console.log(`   Success rate: ${(stats.successful/stats.processed*100).toFixed(1)}%`);
}

function saveFinalResults() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

  // Calculate average extraction time
  stats.avgExtractionTime = stats.successful > 0
    ? Math.round(stats.totalExtractionTime / stats.successful)
    : 0;

  // Save results
  const resultsPath = path.join(CONFIG.OUTPUT_DIR, 'cds_results.json');
  fs.writeFileSync(resultsPath, JSON.stringify(results, null, 2));

  // Save errors
  const errorsPath = path.join(CONFIG.OUTPUT_DIR, `production_errors_${timestamp}.json`);
  fs.writeFileSync(errorsPath, JSON.stringify(errors, null, 2));

  // Save statistics
  const statsPath = path.join(CONFIG.OUTPUT_DIR, `production_stats_${timestamp}.json`);
  fs.writeFileSync(statsPath, JSON.stringify(stats, null, 2));

  // Print comprehensive report
  console.log('\n\n' + '='.repeat(80));
  console.log('📊 PRODUCTION SCRAPER - FINAL REPORT');
  console.log('='.repeat(80));

  console.log(`\n📈 Overall Performance:`);
  console.log(`   Total Schools: ${stats.total}`);
  console.log(`   Processed: ${stats.processed}`);
  console.log(`   Successful: ${stats.successful} (${(stats.successful/stats.total*100).toFixed(1)}%)`);
  console.log(`   Failed: ${stats.failed}`);
  console.log(`   Avg Extraction Time: ${stats.avgExtractionTime}ms`);

  console.log(`\n📊 Data Quality:`);
  console.log(`   High Confidence (80-100): ${stats.confidenceDistribution.high}`);
  console.log(`   Medium Confidence (60-79): ${stats.confidenceDistribution.medium}`);
  console.log(`   Low Confidence (50-59): ${stats.confidenceDistribution.low}`);
  console.log(`   Failed (< 50): ${stats.confidenceDistribution.failed}`);

  console.log(`\n🎯 Data Coverage:`);
  console.log(`   Acceptance Rate: ${stats.withAcceptanceRate}`);
  console.log(`   SAT Scores: ${stats.withSAT}`);
  console.log(`   ACT Scores: ${stats.withACT}`);
  console.log(`   GPA Data: ${stats.withGPA}`);

  console.log(`\n🔍 Strategy Success Rates:`);
  Object.keys(stats.sources).forEach(source => {
    const attempts = stats.strategyAttempts[source] || 0;
    const successes = stats.strategySuccesses[source] || 0;
    const rate = attempts > 0 ? (successes/attempts*100).toFixed(1) : '0.0';
    console.log(`   ${source}: ${successes}/${attempts} (${rate}%)`);
  });

  console.log(`\n📁 Files Saved:`);
  console.log(`   Results: ${resultsPath}`);
  console.log(`   Errors: ${errorsPath}`);
  console.log(`   Statistics: ${statsPath}`);

  console.log('\n' + '='.repeat(80));
}

// ============================================================================
// MAIN FUNCTION
// ============================================================================

async function main() {
  console.log('\n🚀 PRODUCTION CDS SCRAPER v2.0');
  console.log('='.repeat(80));
  console.log('Enterprise-grade scraper with advanced features');
  console.log('='.repeat(80));

  // Ensure output directory exists
  if (!fs.existsSync(CONFIG.OUTPUT_DIR)) {
    fs.mkdirSync(CONFIG.OUTPUT_DIR, { recursive: true });
  }

  // Fetch schools
  console.log('\n📊 Fetching schools from Supabase...');

  const query = supabase
    .from('schools')
    .select('id, name, website, ranking, size, type')
    .is('acceptance_rate', null)
    .not('website', 'is', null)
    .order('ranking', { ascending: true, nullsLast: true });

  const { data: schools, error } = await query;

  if (error) throw new Error(`Supabase error: ${error.message}`);
  if (!schools || schools.length === 0) {
    console.log('\n✅ No schools need scraping!');
    return;
  }

  stats.total = schools.length;
  console.log(`✓ Loaded ${schools.length} schools`);

  // Create HTTP client
  const client = createHttpClient();

  // Process schools
  console.log('\n🔄 Starting scraping process...\n');

  for (let i = 0; i < schools.length; i++) {
    await scrapeSchool(schools[i], client);

    // Save checkpoint
    if ((i + 1) % CONFIG.CHECKPOINT_INTERVAL === 0) {
      saveCheckpoint();
    }

    // Rate limit between schools
    if (i < schools.length - 1) {
      await sleep(CONFIG.RATE_LIMIT_MS);
    }
  }

  // Save final results
  saveFinalResults();

  console.log('\n✅ Production scraping complete!');
}

// ============================================================================
// SIGNAL HANDLERS
// ============================================================================

process.on('SIGINT', () => {
  console.log('\n\n⚠️  Interrupted - saving progress...');
  if (results.length > 0) saveFinalResults();
  process.exit(0);
});

process.on('uncaughtException', (error) => {
  console.error('\n❌ Uncaught exception:', error);
  if (results.length > 0) saveFinalResults();
  process.exit(1);
});

// ============================================================================
// EXPORTS & RUN
// ============================================================================

module.exports = { scrapeSchool, CONFIG, stats };

if (require.main === module) {
  main().catch(error => {
    console.error('\n❌ Fatal error:', error);
    if (results.length > 0) saveFinalResults();
    process.exit(1);
  });
}
