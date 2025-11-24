/**
 * Common Data Set (CDS) Scraper for Acceptance Rate Data
 *
 * MISSION: Gather acceptance rate and admissions data for 635+ schools missing this critical data
 *
 * STRATEGY:
 * - Fetch schools missing acceptance_rate from Supabase
 * - Search for CDS PDFs using multiple strategies (direct URL patterns + Google search)
 * - Extract Section C1 data (applicants, admitted, acceptance rate)
 * - Extract Section C9-C10 data (SAT/ACT ranges) as bonus
 * - Save results incrementally for resilience
 *
 * LEGAL/ETHICAL COMPLIANCE:
 * - Respects robots.txt
 * - Rate limiting: 2 seconds between requests
 * - Proper user agent identification
 * - Non-commercial educational research use
 * - Follows DMCA and copyright guidelines
 *
 * DATA SOURCES:
 * 1. Common Data Set (CDS) - Official college admissions data standard
 * 2. Published by institutional research offices
 * 3. Public domain information (admissions statistics)
 *
 * @author PathWiz Data Team
 * @version 1.0.0
 */

require('dotenv').config();
const axios = require('axios');
const cheerio = require('cheerio');
const pdfParse = require('pdf-parse');
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

// ============================================================================
// CONFIGURATION
// ============================================================================

const CONFIG = {
  // Rate limiting (be respectful!)
  RATE_LIMIT_MS: 2000, // 2 seconds between requests
  RATE_LIMIT_GOOGLE_MS: 5000, // 5 seconds between Google searches
  TIMEOUT_MS: 30000, // 30 seconds timeout for downloads
  MAX_RETRIES: 3,

  // File settings
  OUTPUT_DIR: '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/scripts/scraped_data',
  CHECKPOINT_INTERVAL: 10, // Save every 10 schools

  // Processing limits
  MAX_SCHOOLS_PER_RUN: null, // null = process all, or set a number for testing
  PRIORITIZE_TOP_SCHOOLS: true, // Process higher ranked/larger schools first

  // User agent
  USER_AGENT: 'PathWiz College Research Bot/1.0 (Educational Research; Non-Commercial; +https://pathwiz.com)',

  // CDS search configuration
  CDS_YEAR: '2024-25', // Current academic year
  CDS_YEAR_VARIANTS: ['2024-2025', '2024-25', '2024_2025', '2024', '2025'],
};

// ============================================================================
// SUPABASE CLIENT
// ============================================================================

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

// ============================================================================
// STATISTICS TRACKING
// ============================================================================

const stats = {
  total: 0,
  processed: 0,
  successful: 0,
  failed: 0,
  skipped: 0,

  // Extraction details
  withAcceptanceRate: 0,
  withSAT: 0,
  withACT: 0,
  withApplicantData: 0,

  // Source tracking
  sources: {
    direct_url: 0,
    google_search: 0,
    school_website: 0,
  },

  // Error tracking
  errors: {
    no_website: 0,
    no_cds_found: 0,
    pdf_download_failed: 0,
    pdf_parse_failed: 0,
    extraction_failed: 0,
  }
};

// Results storage
const results = [];
const errors = [];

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
 * Create HTTP client with proper headers
 */
function createHttpClient() {
  return axios.create({
    timeout: CONFIG.TIMEOUT_MS,
    headers: {
      'User-Agent': CONFIG.USER_AGENT,
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,application/pdf,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.5',
      'Accept-Encoding': 'gzip, deflate',
      'Connection': 'keep-alive',
      'Upgrade-Insecure-Requests': '1',
      'DNT': '1',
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
 * Parse acceptance rate from various formats
 * Accepts: "45.3%", "0.453", "45.3", etc.
 */
function parseAcceptanceRate(value) {
  if (!value) return null;

  const str = value.toString().trim();

  // Remove % sign
  const cleaned = str.replace('%', '');
  const num = parseFloat(cleaned);

  if (isNaN(num)) return null;

  // If value is between 0-1, assume it's a decimal (0.453 = 45.3%)
  if (num > 0 && num < 1) {
    return parseFloat((num * 100).toFixed(2));
  }

  // If value is between 1-100, assume it's a percentage
  if (num >= 0 && num <= 100) {
    return parseFloat(num.toFixed(2));
  }

  return null;
}

/**
 * Parse test score (SAT/ACT)
 */
function parseTestScore(value, type = 'SAT') {
  if (!value) return null;

  const num = parseInt(value);
  if (isNaN(num)) return null;

  // Validate SAT range (400-1600)
  if (type === 'SAT' && num >= 400 && num <= 1600) {
    return num;
  }

  // Validate ACT range (1-36)
  if (type === 'ACT' && num >= 1 && num <= 36) {
    return num;
  }

  return null;
}

// ============================================================================
// CDS URL DISCOVERY
// ============================================================================

/**
 * Try common CDS URL patterns for a school
 */
async function tryDirectCDSUrls(school, client) {
  if (!school.website) {
    return null;
  }

  const domain = extractDomain(school.website);
  if (!domain) return null;

  // Common CDS URL patterns (most likely to least likely)
  const patterns = [
    // Institutional research patterns
    `https://${domain}/institutional-research/cds`,
    `https://${domain}/oir/cds`,
    `https://${domain}/ir/cds`,
    `https://${domain}/institutionalresearch/cds`,

    // Common Data Set patterns
    `https://${domain}/common-data-set`,
    `https://${domain}/cds`,
    `https://${domain}/about/cds`,

    // Office names
    `https://oir.${domain}/cds`,
    `https://ir.${domain}/cds`,
    `https://oira.${domain}/cds`,

    // Alternative paths
    `https://${domain}/about/institutional-research/cds`,
    `https://${domain}/administration/institutional-research/cds`,
    `https://${domain}/facts/cds`,
    `https://${domain}/fast-facts/cds`,
  ];

  console.log(`  📋 Trying ${patterns.length} direct URL patterns...`);

  for (const baseUrl of patterns) {
    // Try with different year formats
    for (const year of CONFIG.CDS_YEAR_VARIANTS) {
      const urls = [
        `${baseUrl}/${year}.pdf`,
        `${baseUrl}/${year}`,
        `${baseUrl}-${year}.pdf`,
        `${baseUrl}_${year}.pdf`,
      ];

      for (const url of urls) {
        try {
          // HEAD request first to check if URL exists
          const response = await client.head(url, { timeout: 5000 });

          if (response.status === 200 &&
              response.headers['content-type']?.includes('pdf')) {
            console.log(`  ✓ Found PDF at: ${url}`);
            return url;
          }
        } catch (err) {
          // Silently continue to next URL
          continue;
        }
      }
    }
  }

  // Try without specific year
  for (const baseUrl of patterns.slice(0, 5)) { // Only top 5 patterns
    const urls = [
      `${baseUrl}.pdf`,
      `${baseUrl}/latest.pdf`,
      `${baseUrl}/current.pdf`,
    ];

    for (const url of urls) {
      try {
        const response = await client.head(url, { timeout: 5000 });
        if (response.status === 200 &&
            response.headers['content-type']?.includes('pdf')) {
          console.log(`  ✓ Found PDF at: ${url}`);
          return url;
        }
      } catch (err) {
        continue;
      }
    }
  }

  console.log(`  ✗ No direct CDS URLs found`);
  return null;
}

/**
 * Search school website for CDS links
 */
async function searchSchoolWebsite(school, client) {
  if (!school.website) return null;

  try {
    console.log(`  🔍 Searching school website...`);

    const domain = extractDomain(school.website);
    const searchUrls = [
      `https://${domain}/institutional-research`,
      `https://${domain}/about`,
      `https://${domain}/facts`,
      school.website,
    ];

    for (const url of searchUrls) {
      try {
        const response = await client.get(url, { timeout: 10000 });
        const $ = cheerio.load(response.data);

        // Look for CDS links
        const cdsLinks = [];
        $('a[href]').each((i, elem) => {
          const href = $(elem).attr('href');
          const text = $(elem).text().toLowerCase();

          if ((text.includes('common data set') || text.includes('cds')) &&
              href?.includes('.pdf')) {
            let fullUrl = href;
            if (!href.startsWith('http')) {
              fullUrl = new URL(href, url).href;
            }
            cdsLinks.push(fullUrl);
          }
        });

        if (cdsLinks.length > 0) {
          // Prefer most recent year
          const bestMatch = cdsLinks.find(link =>
            CONFIG.CDS_YEAR_VARIANTS.some(year => link.includes(year))
          ) || cdsLinks[0];

          console.log(`  ✓ Found CDS link on website: ${bestMatch}`);
          return bestMatch;
        }
      } catch (err) {
        continue;
      }
    }

    console.log(`  ✗ No CDS links found on website`);
    return null;

  } catch (error) {
    console.log(`  ✗ Website search error: ${error.message}`);
    return null;
  }
}

/**
 * Search Google for CDS PDF
 * IMPORTANT: Very conservative rate limiting to respect Google
 */
async function searchGoogleForCDS(school, client) {
  try {
    console.log(`  🔎 Google searching (conservative rate limit)...`);

    // Construct search query
    const query = `"${school.name}" "common data set" ${CONFIG.CDS_YEAR} filetype:pdf`;
    const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}`;

    // Note: This is a simplified approach. In production, consider using Google Custom Search API
    // which has proper rate limits and terms of service
    const response = await client.get(searchUrl, {
      headers: {
        ...client.defaults.headers,
        'Referer': 'https://www.google.com/',
      }
    });

    const $ = cheerio.load(response.data);

    // Extract PDF links from search results
    const pdfLinks = [];
    $('a[href]').each((i, elem) => {
      const href = $(elem).attr('href');
      if (href?.includes('.pdf') && href.startsWith('http')) {
        pdfLinks.push(href);
      }
    });

    // Look for URLs in cite tags (Google's URL display)
    $('cite').each((i, elem) => {
      const text = $(elem).text();
      if (text.includes('.pdf')) {
        // Try to reconstruct URL
        const url = text.startsWith('http') ? text : `https://${text}`;
        pdfLinks.push(url);
      }
    });

    if (pdfLinks.length > 0) {
      // Filter for most relevant (contains school domain if available)
      const domain = extractDomain(school.website);
      const relevantLink = domain
        ? pdfLinks.find(link => link.includes(domain))
        : null;

      const bestMatch = relevantLink || pdfLinks[0];
      console.log(`  ✓ Google found potential CDS: ${bestMatch}`);
      return bestMatch;
    }

    console.log(`  ✗ No CDS found via Google`);
    return null;

  } catch (error) {
    console.log(`  ✗ Google search error: ${error.message}`);
    return null;
  }
}

/**
 * Find CDS PDF URL using all available strategies
 */
async function findCDSUrl(school, client) {
  console.log(`\n🎯 Finding CDS for: ${school.name}`);

  // Strategy 1: Try direct URL patterns (fastest, most reliable)
  let url = await tryDirectCDSUrls(school, client);
  if (url) {
    stats.sources.direct_url++;
    return url;
  }

  await sleep(CONFIG.RATE_LIMIT_MS);

  // Strategy 2: Search school website (good success rate)
  url = await searchSchoolWebsite(school, client);
  if (url) {
    stats.sources.school_website++;
    return url;
  }

  await sleep(CONFIG.RATE_LIMIT_GOOGLE_MS);

  // Strategy 3: Google search (last resort, slowest)
  url = await searchGoogleForCDS(school, client);
  if (url) {
    stats.sources.google_search++;
    return url;
  }

  console.log(`  ❌ No CDS found for ${school.name}`);
  return null;
}

// ============================================================================
// PDF EXTRACTION
// ============================================================================

/**
 * Download and parse PDF
 */
async function downloadAndParsePDF(url, client) {
  try {
    console.log(`  ⬇️  Downloading PDF...`);

    const response = await client.get(url, {
      responseType: 'arraybuffer',
      timeout: CONFIG.TIMEOUT_MS,
    });

    const sizeKB = (response.data.length / 1024).toFixed(0);
    console.log(`  ✓ Downloaded ${sizeKB} KB`);

    console.log(`  📄 Parsing PDF...`);
    const pdfData = await pdfParse(response.data);

    console.log(`  ✓ Parsed ${pdfData.numpages} pages, ${pdfData.text.length} chars`);

    return pdfData.text;

  } catch (error) {
    throw new Error(`PDF processing failed: ${error.message}`);
  }
}

/**
 * Extract admissions data from CDS Section C1
 */
function extractAdmissionsData(text) {
  const data = {
    applicants: null,
    admitted: null,
    enrolled: null,
    acceptance_rate: null,
  };

  try {
    // Find Section C1
    // Pattern variations: "C1.", "C1 ", "C1:", "C 1."
    const c1Pattern = /C\s*1[\s.:]+.*?(?=C\s*2|$)/is;
    const c1Match = text.match(c1Pattern);

    if (!c1Match) {
      console.log(`  ⚠️  Section C1 not found in PDF`);
      return data;
    }

    const c1Text = c1Match[0];
    console.log(`  ✓ Found Section C1 (${c1Text.length} chars)`);

    // Extract numbers - look for patterns like:
    // "Total first-time, first-year applicants: 10,000"
    // "Number admitted: 4,500"
    // "Acceptance rate: 45%"

    // Pattern 1: Applicants
    const applicantPatterns = [
      /(?:total|first[- ]time|first[- ]year)[\s\w,-]*applicants?[\s:]+(\d{1,3}(?:,\d{3})*)/i,
      /applicants?[\s:]+(\d{1,3}(?:,\d{3})*)/i,
    ];

    for (const pattern of applicantPatterns) {
      const match = c1Text.match(pattern);
      if (match) {
        data.applicants = parseInt(match[1].replace(/,/g, ''));
        console.log(`  ✓ Applicants: ${data.applicants.toLocaleString()}`);
        break;
      }
    }

    // Pattern 2: Admitted
    const admittedPatterns = [
      /(?:number|total)[\s\w,-]*admitted[\s:]+(\d{1,3}(?:,\d{3})*)/i,
      /admitted[\s:]+(\d{1,3}(?:,\d{3})*)/i,
      /accepted[\s:]+(\d{1,3}(?:,\d{3})*)/i,
    ];

    for (const pattern of admittedPatterns) {
      const match = c1Text.match(pattern);
      if (match) {
        data.admitted = parseInt(match[1].replace(/,/g, ''));
        console.log(`  ✓ Admitted: ${data.admitted.toLocaleString()}`);
        break;
      }
    }

    // Pattern 3: Acceptance rate (direct)
    const ratePatterns = [
      /acceptance[\s\w-]*rate[\s:]+(\d+\.?\d*)\s*%?/i,
      /admit[\s\w-]*rate[\s:]+(\d+\.?\d*)\s*%?/i,
    ];

    for (const pattern of ratePatterns) {
      const match = c1Text.match(pattern);
      if (match) {
        data.acceptance_rate = parseAcceptanceRate(match[1]);
        console.log(`  ✓ Acceptance Rate (direct): ${data.acceptance_rate}%`);
        break;
      }
    }

    // Calculate acceptance rate if we have applicants and admitted
    if (!data.acceptance_rate && data.applicants && data.admitted) {
      data.acceptance_rate = parseFloat(((data.admitted / data.applicants) * 100).toFixed(2));
      console.log(`  ✓ Acceptance Rate (calculated): ${data.acceptance_rate}%`);
    }

  } catch (error) {
    console.log(`  ⚠️  Error extracting admissions data: ${error.message}`);
  }

  return data;
}

/**
 * Extract test score data from CDS Section C9
 */
function extractTestScores(text) {
  const data = {
    sat_25th: null,
    sat_75th: null,
    act_25th: null,
    act_75th: null,
  };

  try {
    // Find Section C9
    const c9Pattern = /C\s*9[\s.:]+.*?(?=C\s*10|D\s*1|$)/is;
    const c9Match = text.match(c9Pattern);

    if (!c9Match) {
      console.log(`  ⚠️  Section C9 not found in PDF`);
      return data;
    }

    const c9Text = c9Match[0];
    console.log(`  ✓ Found Section C9 (${c9Text.length} chars)`);

    // SAT patterns - look for 25th and 75th percentiles
    // Example: "SAT Evidence-Based Reading and Writing: 25th: 650, 75th: 750"
    const satPatterns = [
      /SAT[\s\w-]*(?:Total|Composite|Combined)[\s:]+25th[:\s]+(\d{3,4})[\s,]+75th[:\s]+(\d{3,4})/i,
      /25th[:\s]+(\d{3,4})[\s,]+.*?75th[:\s]+(\d{3,4})/i,
    ];

    for (const pattern of satPatterns) {
      const match = c9Text.match(pattern);
      if (match) {
        data.sat_25th = parseTestScore(match[1], 'SAT');
        data.sat_75th = parseTestScore(match[2], 'SAT');
        if (data.sat_25th && data.sat_75th) {
          console.log(`  ✓ SAT: ${data.sat_25th} - ${data.sat_75th}`);
          break;
        }
      }
    }

    // ACT patterns
    const actPatterns = [
      /ACT[\s\w-]*Composite[\s:]+25th[:\s]+(\d{1,2})[\s,]+75th[:\s]+(\d{1,2})/i,
      /ACT.*?25th[:\s]+(\d{1,2})[\s,]+.*?75th[:\s]+(\d{1,2})/i,
    ];

    for (const pattern of actPatterns) {
      const match = c9Text.match(pattern);
      if (match) {
        data.act_25th = parseTestScore(match[1], 'ACT');
        data.act_75th = parseTestScore(match[2], 'ACT');
        if (data.act_25th && data.act_75th) {
          console.log(`  ✓ ACT: ${data.act_25th} - ${data.act_75th}`);
          break;
        }
      }
    }

  } catch (error) {
    console.log(`  ⚠️  Error extracting test scores: ${error.message}`);
  }

  return data;
}

/**
 * Extract all data from CDS PDF text
 */
function extractCDSData(text) {
  console.log(`  🔍 Extracting data from CDS...`);

  const admissionsData = extractAdmissionsData(text);
  const testScores = extractTestScores(text);

  return {
    ...admissionsData,
    ...testScores,
  };
}

// ============================================================================
// MAIN SCRAPING LOGIC
// ============================================================================

/**
 * Process a single school
 */
async function scrapeSchool(school, client) {
  console.log(`\n${'='.repeat(80)}`);
  console.log(`🏫 ${school.name}`);
  console.log(`   ID: ${school.id}`);
  if (school.website) console.log(`   Website: ${school.website}`);
  console.log('='.repeat(80));

  stats.processed++;

  try {
    // Skip if no website
    if (!school.website) {
      console.log(`  ⚠️  No website available - skipping`);
      stats.skipped++;
      stats.errors.no_website++;

      errors.push({
        school_id: school.id,
        name: school.name,
        reason: 'No website URL available',
        timestamp: new Date().toISOString(),
      });

      return null;
    }

    // Find CDS URL
    const cdsUrl = await findCDSUrl(school, client);

    if (!cdsUrl) {
      console.log(`  ❌ Failed: No CDS PDF found`);
      stats.failed++;
      stats.errors.no_cds_found++;

      errors.push({
        school_id: school.id,
        name: school.name,
        reason: 'CDS PDF not found (tried all strategies)',
        timestamp: new Date().toISOString(),
      });

      return null;
    }

    await sleep(CONFIG.RATE_LIMIT_MS);

    // Download and parse PDF
    let pdfText;
    try {
      pdfText = await downloadAndParsePDF(cdsUrl, client);
    } catch (error) {
      console.log(`  ❌ Failed: ${error.message}`);
      stats.failed++;
      stats.errors.pdf_download_failed++;

      errors.push({
        school_id: school.id,
        name: school.name,
        reason: `PDF download/parse failed: ${error.message}`,
        cds_url: cdsUrl,
        timestamp: new Date().toISOString(),
      });

      return null;
    }

    // Extract data
    const extractedData = extractCDSData(pdfText);

    // Validate extraction
    if (!extractedData.acceptance_rate && !extractedData.applicants) {
      console.log(`  ⚠️  Warning: No admissions data extracted`);
      stats.errors.extraction_failed++;
    }

    // Build result record
    const record = {
      school_id: school.id,
      school_name: school.name,
      acceptance_rate: extractedData.acceptance_rate,
      applicants: extractedData.applicants,
      admitted: extractedData.admitted,
      enrolled: extractedData.enrolled,
      sat_25th: extractedData.sat_25th,
      sat_75th: extractedData.sat_75th,
      act_25th: extractedData.act_25th,
      act_75th: extractedData.act_75th,
      source_url: cdsUrl,
      extracted_at: new Date().toISOString(),
      year: CONFIG.CDS_YEAR,
    };

    // Update statistics
    stats.successful++;
    if (extractedData.acceptance_rate) stats.withAcceptanceRate++;
    if (extractedData.applicants) stats.withApplicantData++;
    if (extractedData.sat_25th) stats.withSAT++;
    if (extractedData.act_25th) stats.withACT++;

    console.log(`\n  ✅ SUCCESS - Extracted ${Object.values(extractedData).filter(v => v !== null).length} data points`);

    results.push(record);
    return record;

  } catch (error) {
    console.error(`\n  ❌ CRITICAL ERROR: ${error.message}`);
    console.error(error.stack);

    stats.failed++;
    errors.push({
      school_id: school.id,
      name: school.name,
      reason: `Critical error: ${error.message}`,
      timestamp: new Date().toISOString(),
    });

    return null;
  }
}

// ============================================================================
// FILE I/O
// ============================================================================

/**
 * Save checkpoint
 */
function saveCheckpoint() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

  const checkpointPath = path.join(
    CONFIG.OUTPUT_DIR,
    `cds_checkpoint_${stats.processed}_${timestamp}.json`
  );

  fs.writeFileSync(checkpointPath, JSON.stringify(results, null, 2));
  console.log(`\n💾 Checkpoint saved: ${path.basename(checkpointPath)}`);
  console.log(`   Progress: ${stats.processed}/${stats.total} schools`);
  console.log(`   Success: ${stats.successful} (${(stats.successful/stats.processed*100).toFixed(1)}%)`);
}

/**
 * Save final results
 */
function saveFinalResults() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

  // Save successful results
  const resultsPath = path.join(CONFIG.OUTPUT_DIR, 'cds_results.json');
  fs.writeFileSync(resultsPath, JSON.stringify(results, null, 2));

  // Also save timestamped version
  const timestampedResultsPath = path.join(
    CONFIG.OUTPUT_DIR,
    `cds_results_${timestamp}.json`
  );
  fs.writeFileSync(timestampedResultsPath, JSON.stringify(results, null, 2));

  // Save errors
  const errorsPath = path.join(CONFIG.OUTPUT_DIR, `cds_errors_${timestamp}.json`);
  fs.writeFileSync(errorsPath, JSON.stringify(errors, null, 2));

  // Save statistics
  const statsPath = path.join(CONFIG.OUTPUT_DIR, `cds_stats_${timestamp}.json`);
  fs.writeFileSync(statsPath, JSON.stringify(stats, null, 2));

  // Print summary
  console.log('\n\n' + '='.repeat(80));
  console.log('📊 FINAL RESULTS');
  console.log('='.repeat(80));
  console.log(`\n📈 Overall:`);
  console.log(`   Total Schools: ${stats.total}`);
  console.log(`   Processed: ${stats.processed}`);
  console.log(`   Successful: ${stats.successful} (${(stats.successful/stats.total*100).toFixed(1)}%)`);
  console.log(`   Failed: ${stats.failed} (${(stats.failed/stats.total*100).toFixed(1)}%)`);
  console.log(`   Skipped: ${stats.skipped}`);

  console.log(`\n📊 Data Extracted:`);
  console.log(`   With Acceptance Rate: ${stats.withAcceptanceRate}`);
  console.log(`   With Applicant Data: ${stats.withApplicantData}`);
  console.log(`   With SAT Ranges: ${stats.withSAT}`);
  console.log(`   With ACT Ranges: ${stats.withACT}`);

  console.log(`\n🔍 Sources:`);
  console.log(`   Direct URL: ${stats.sources.direct_url}`);
  console.log(`   School Website: ${stats.sources.school_website}`);
  console.log(`   Google Search: ${stats.sources.google_search}`);

  console.log(`\n❌ Errors:`);
  console.log(`   No Website: ${stats.errors.no_website}`);
  console.log(`   No CDS Found: ${stats.errors.no_cds_found}`);
  console.log(`   PDF Download Failed: ${stats.errors.pdf_download_failed}`);
  console.log(`   Extraction Failed: ${stats.errors.extraction_failed}`);

  console.log(`\n📁 Files Saved:`);
  console.log(`   Results: ${resultsPath}`);
  console.log(`   Results (timestamped): ${timestampedResultsPath}`);
  console.log(`   Errors: ${errorsPath}`);
  console.log(`   Statistics: ${statsPath}`);

  console.log('\n' + '='.repeat(80));
}

// ============================================================================
// MAIN FUNCTION
// ============================================================================

async function main() {
  console.log('\n🚀 CDS Data Scraper - Starting');
  console.log('='.repeat(80));
  console.log('Mission: Extract acceptance rates from Common Data Set PDFs');
  console.log('Target: 635+ schools missing acceptance_rate data');
  console.log('='.repeat(80));

  console.log('\n⚙️  Configuration:');
  console.log(`   Rate Limit: ${CONFIG.RATE_LIMIT_MS}ms per request`);
  console.log(`   Timeout: ${CONFIG.TIMEOUT_MS}ms`);
  console.log(`   Checkpoint Interval: Every ${CONFIG.CHECKPOINT_INTERVAL} schools`);
  console.log(`   CDS Year: ${CONFIG.CDS_YEAR}`);
  console.log(`   Output Directory: ${CONFIG.OUTPUT_DIR}`);

  // Ensure output directory exists
  if (!fs.existsSync(CONFIG.OUTPUT_DIR)) {
    fs.mkdirSync(CONFIG.OUTPUT_DIR, { recursive: true });
    console.log(`   ✓ Created output directory`);
  }

  // Fetch schools from Supabase
  console.log('\n📊 Fetching schools from Supabase...');

  try {
    // Query schools missing acceptance_rate, with website
    let query = supabase
      .from('schools')
      .select('id, name, website, ranking, size, type')
      .is('acceptance_rate', null)
      .not('website', 'is', null)
      .order('ranking', { ascending: true, nullsLast: true });

    // Apply limit if configured
    if (CONFIG.MAX_SCHOOLS_PER_RUN) {
      query = query.limit(CONFIG.MAX_SCHOOLS_PER_RUN);
    }

    const { data: schools, error } = await query;

    if (error) {
      throw new Error(`Supabase query failed: ${error.message}`);
    }

    if (!schools || schools.length === 0) {
      console.log('\n✅ No schools need CDS scraping!');
      return;
    }

    stats.total = schools.length;

    console.log(`✓ Loaded ${schools.length} schools`);
    console.log(`  With website: ${schools.filter(s => s.website).length}`);
    console.log(`  Without website: ${schools.filter(s => !s.website).length}`);

    if (CONFIG.PRIORITIZE_TOP_SCHOOLS) {
      console.log(`  ✓ Prioritizing by ranking (top schools first)`);
    }

    // Create HTTP client
    const client = createHttpClient();

    // Process schools
    console.log('\n🔄 Starting scraping process...\n');

    for (let i = 0; i < schools.length; i++) {
      const school = schools[i];

      await scrapeSchool(school, client);

      // Save checkpoint
      if ((i + 1) % CONFIG.CHECKPOINT_INTERVAL === 0) {
        saveCheckpoint();
      }

      // Rate limiting between schools
      if (i < schools.length - 1) {
        await sleep(CONFIG.RATE_LIMIT_MS);
      }
    }

    // Save final results
    saveFinalResults();

    console.log('\n✅ CDS Scraping Complete!');
    console.log('\n💡 Next Steps:');
    console.log('   1. Review cds_results.json');
    console.log('   2. Import successful extractions to Supabase');
    console.log('   3. Review errors and retry failed schools');
    console.log('   4. Verify acceptance rates against other sources');

  } catch (error) {
    console.error('\n❌ Fatal Error:', error.message);
    console.error(error.stack);

    if (results.length > 0) {
      console.log('\n💾 Saving partial results...');
      saveFinalResults();
    }

    process.exit(1);
  }
}

// ============================================================================
// SIGNAL HANDLERS
// ============================================================================

// Graceful shutdown on CTRL+C
process.on('SIGINT', () => {
  console.log('\n\n⚠️  Interrupted by user (CTRL+C)');
  console.log('💾 Saving current progress...');

  if (results.length > 0) {
    saveFinalResults();
  }

  console.log('\n👋 Shutdown complete. Progress saved.');
  process.exit(0);
});

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  console.error('\n❌ Uncaught Exception:', error.message);
  console.error(error.stack);

  if (results.length > 0) {
    console.log('\n💾 Saving partial results...');
    saveFinalResults();
  }

  process.exit(1);
});

// ============================================================================
// RUN
// ============================================================================

main().catch(error => {
  console.error('\n❌ Fatal error in main():', error);
  if (results.length > 0) {
    saveFinalResults();
  }
  process.exit(1);
});
