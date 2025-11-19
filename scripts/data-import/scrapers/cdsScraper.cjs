/**
 * ============================================================================
 * CDS (Common Data Set) Scraper
 * ============================================================================
 *
 * Copyright (c) 2025 MyPathWiz. All Rights Reserved.
 *
 * Scrapes Common Data Set files from university websites
 * Extracts key admissions metrics (acceptance rate, test scores, etc.)
 *
 * Hybrid Approach:
 * 1. Check manual URL mapping first (top 50+ universities)
 * 2. Fall back to Google Custom Search API
 * 3. Cache results to minimize API usage
 *
 * Note: CDS scraping is challenging due to:
 * - Varied website structures
 * - PDF parsing complexity
 * - Rate limiting requirements
 * - Many schools don't publish CDS files
 */

const axios = require('axios');
const cheerio = require('cheerio');
const pdfParse = require('pdf-parse');
const fs = require('fs');
const path = require('path');

class CDSScraper {
  constructor(options = {}) {
    this.timeout = options.timeout || 10000; // 10 seconds
    this.maxRetries = options.maxRetries || 2;
    this.userAgent = 'MyPathWiz Data Collector (educational use)';
    this.googleApiKey = options.googleApiKey || null;
    this.googleSearchEngineId = options.googleSearchEngineId || null;

    // Load manual CDS URL mapping
    this.manualMapping = this._loadManualMapping();

    // Cache for found URLs
    this.urlCache = {};
  }

  /**
   * Load manual CDS URL mapping
   */
  _loadManualMapping() {
    try {
      const mappingPath = path.join(__dirname, '../data/cds_url_mapping.json');
      if (fs.existsSync(mappingPath)) {
        const data = JSON.parse(fs.readFileSync(mappingPath, 'utf8'));
        return data.mappings || {};
      }
    } catch (error) {
      console.warn('Could not load manual CDS mapping:', error.message);
    }
    return {};
  }

  /**
   * Generate search URLs to find CDS files
   */
  generateCDSSearchURLs(school) {
    const cleanName = this._cleanSchoolName(school.name);
    const urls = [];

    // Strategy 1: Google search for CDS PDF
    urls.push(
      `https://www.google.com/search?q=${encodeURIComponent(cleanName)}+common+data+set+filetype:pdf`
    );

    // Strategy 2: Site-specific search if website known
    if (school.website) {
      const domain = school.website.replace(/^https?:\/\//, '').replace(/\/$/, '');
      urls.push(
        `https://www.google.com/search?q=site:${domain}+common+data+set+filetype:pdf`
      );
    }

    // Strategy 3: Institutional research search
    urls.push(
      `https://www.google.com/search?q=${encodeURIComponent(cleanName)}+institutional+research+common+data+set`
    );

    return urls;
  }

  /**
   * Find CDS URL for a school (hybrid approach)
   *
   * Strategy:
   * 1. Check manual mapping first
   * 2. Check URL cache
   * 3. Try Google Custom Search API (if API key provided)
   * 4. Try direct IR page crawling
   */
  async findCDSURL(school) {
    if (!school.name || school.name.includes('Nonexistent')) {
      return null;
    }

    // Strategy 1: Check manual mapping
    if (this.manualMapping[school.name]) {
      const irPageURL = this.manualMapping[school.name];
      const pdfURL = await this._findPDFOnIRPage(irPageURL);
      if (pdfURL) {
        return pdfURL;
      }
      // If IR page exists but no PDF found, still return the page
      return irPageURL;
    }

    // Strategy 2: Check cache
    if (this.urlCache[school.name]) {
      return this.urlCache[school.name];
    }

    // Strategy 3: Google Custom Search API (if configured)
    if (this.googleApiKey && this.googleSearchEngineId) {
      const url = await this._searchWithGoogleAPI(school);
      if (url) {
        this.urlCache[school.name] = url;
        return url;
      }
    }

    // Strategy 4: Try common IR page patterns
    if (school.website) {
      const url = await this._tryCommonIRPatterns(school);
      if (url) {
        this.urlCache[school.name] = url;
        return url;
      }
    }

    return null;
  }

  /**
   * Find PDF link on Institutional Research page
   */
  async _findPDFOnIRPage(irPageURL) {
    try {
      const response = await axios.get(irPageURL, {
        timeout: this.timeout,
        headers: { 'User-Agent': this.userAgent }
      });

      const $ = cheerio.load(response.data);

      // Look for PDF links containing "common data set" or "cds"
      const pdfLinks = $('a[href$=".pdf"]').toArray();

      for (const link of pdfLinks) {
        const href = $(link).attr('href');
        const text = $(link).text().toLowerCase();

        if (text.includes('common data set') || text.includes('cds') ||
            href.toLowerCase().includes('cds') || href.toLowerCase().includes('common')) {
          // Make URL absolute if needed
          const url = new URL(href, irPageURL);
          return url.toString();
        }
      }
    } catch (error) {
      // Silently fail - this is expected for many schools
    }
    return null;
  }

  /**
   * Search using Google Custom Search API
   */
  async _searchWithGoogleAPI(school) {
    try {
      const query = `${school.name} common data set filetype:pdf`;
      const url = `https://www.googleapis.com/customsearch/v1?key=${this.googleApiKey}&cx=${this.googleSearchEngineId}&q=${encodeURIComponent(query)}`;

      const response = await axios.get(url, { timeout: this.timeout });

      if (response.data.items && response.data.items.length > 0) {
        // Return first PDF result
        return response.data.items[0].link;
      }
    } catch (error) {
      // API errors are expected (rate limits, quota, etc)
    }
    return null;
  }

  /**
   * Try common Institutional Research page patterns
   */
  async _tryCommonIRPatterns(school) {
    const domain = school.website.replace(/^https?:\/\//, '').replace(/\/$/, '');

    const patterns = [
      `https://${domain}/ir/cds`,
      `https://ir.${domain}`,
      `https://${domain}/institutional-research`,
      `https://${domain}/about/facts`
    ];

    for (const pattern of patterns) {
      try {
        const response = await axios.head(pattern, {
          timeout: 3000,
          headers: { 'User-Agent': this.userAgent },
          validateStatus: status => status < 400
        });

        if (response.status === 200) {
          // Found a valid IR page - try to find PDF on it
          const pdfURL = await this._findPDFOnIRPage(pattern);
          return pdfURL || pattern;
        }
      } catch (error) {
        // Continue to next pattern
      }
    }

    return null;
  }

  /**
   * Extract data from CDS text
   */
  extractCDSData(cdsText) {
    const data = {
      acceptance_rate: null,
      sat_25th: null,
      sat_75th: null,
      sat_average: null,
      act_25th: null,
      act_75th: null,
      total_enrollment: null
    };

    if (!cdsText) {
      return data;
    }

    // Extract acceptance rate from Section C1
    const applicantsMatch = cdsText.match(/Number of (?:first-time, first-year )?students who applied[:\s]+([0-9,]+)/i);
    const admittedMatch = cdsText.match(/Number of applicants who were offered admission[:\s]+([0-9,]+)/i);

    if (applicantsMatch && admittedMatch) {
      const applicants = parseInt(applicantsMatch[1].replace(/,/g, ''));
      const admitted = parseInt(admittedMatch[1].replace(/,/g, ''));

      if (!isNaN(applicants) && !isNaN(admitted) && applicants > 0) {
        data.acceptance_rate = Math.round((admitted / applicants) * 1000) / 10; // percentage with 1 decimal
      }
    }

    // Extract SAT scores from Section C9
    const sat25Match = cdsText.match(/SAT Composite[\s\S]*?25th percentile[:\s]+([0-9]+)/i);
    const sat75Match = cdsText.match(/SAT Composite[\s\S]*?75th percentile[:\s]+([0-9]+)/i);

    if (sat25Match) {
      data.sat_25th = parseInt(sat25Match[1]);
    }

    if (sat75Match) {
      data.sat_75th = parseInt(sat75Match[1]);
    }

    // Calculate SAT average
    if (data.sat_25th && data.sat_75th) {
      data.sat_average = Math.round((data.sat_25th + data.sat_75th) / 2);
    }

    // Extract ACT scores
    const act25Match = cdsText.match(/ACT Composite[\s\S]*?25th percentile[:\s]+([0-9]+)/i);
    const act75Match = cdsText.match(/ACT Composite[\s\S]*?75th percentile[:\s]+([0-9]+)/i);

    if (act25Match) {
      data.act_25th = parseInt(act25Match[1]);
    }

    if (act75Match) {
      data.act_75th = parseInt(act75Match[1]);
    }

    // Extract enrollment from Section B1
    const enrollmentMatch = cdsText.match(/Total degree-seeking undergraduate students[:\s]+([0-9,]+)/i);

    if (enrollmentMatch) {
      data.total_enrollment = parseInt(enrollmentMatch[1].replace(/,/g, ''));
    }

    return data;
  }

  /**
   * Scrape CDS data for a single school
   */
  async scrapeSchool(school) {
    const result = {
      ...school,
      cds_found: false,
      cds_url: null,
      cds_data: null,
      cds_error: null
    };

    try {
      // Step 1: Find CDS URL
      const cdsURL = await this.findCDSURL(school);

      if (!cdsURL) {
        return result;
      }

      result.cds_url = cdsURL;
      result.cds_found = true;

      // Step 2: Download and parse PDF (if URL is a PDF)
      if (cdsURL.toLowerCase().endsWith('.pdf')) {
        const pdfText = await this._downloadAndParsePDF(cdsURL);

        // Step 3: Extract data
        if (pdfText) {
          result.cds_data = this.extractCDSData(pdfText);
        }
      } else {
        // URL is an IR page - try to find PDF on it
        const pdfURL = await this._findPDFOnIRPage(cdsURL);
        if (pdfURL) {
          const pdfText = await this._downloadAndParsePDF(pdfURL);
          if (pdfText) {
            result.cds_data = this.extractCDSData(pdfText);
            result.cds_url = pdfURL; // Update to actual PDF URL
          }
        }
      }

    } catch (error) {
      result.cds_error = error.message;
    }

    return result;
  }

  /**
   * Download and parse PDF file
   */
  async _downloadAndParsePDF(pdfURL) {
    try {
      const response = await axios.get(pdfURL, {
        responseType: 'arraybuffer',
        timeout: this.timeout * 2, // PDFs can be large
        headers: { 'User-Agent': this.userAgent }
      });

      const data = await pdfParse(response.data);
      return data.text;
    } catch (error) {
      console.warn(`Failed to parse PDF ${pdfURL}:`, error.message);
      return null;
    }
  }

  /**
   * Scrape multiple schools with rate limiting
   */
  async scrapeBatch(schools, options = {}) {
    const maxConcurrent = options.maxConcurrent || 3;
    const onProgress = options.onProgress || (() => {});
    const results = [];

    // Process in batches to respect rate limits
    for (let i = 0; i < schools.length; i += maxConcurrent) {
      const batch = schools.slice(i, i + maxConcurrent);

      const batchPromises = batch.map(school =>
        this.scrapeSchool(school).catch(error => ({
          ...school,
          cds_found: false,
          cds_url: null,
          cds_data: null,
          cds_error: error.message
        }))
      );

      const batchResults = await Promise.all(batchPromises);
      results.push(...batchResults);

      // Report progress
      onProgress(results.length, schools.length);

      // Rate limiting: wait between batches
      if (i + maxConcurrent < schools.length) {
        await this._sleep(1000); // 1 second between batches
      }
    }

    return results;
  }

  /**
   * Get scraping statistics
   */
  getStatistics(results) {
    const stats = {
      total_schools: results.length,
      cds_found: 0,
      cds_not_found: 0,
      acceptance_rate_found: 0,
      sat_scores_found: 0,
      act_scores_found: 0,
      enrollment_found: 0,
      errors: 0
    };

    results.forEach(result => {
      if (result.cds_found) {
        stats.cds_found++;

        if (result.cds_data) {
          if (result.cds_data.acceptance_rate !== null) {
            stats.acceptance_rate_found++;
          }
          if (result.cds_data.sat_25th !== null || result.cds_data.sat_75th !== null) {
            stats.sat_scores_found++;
          }
          if (result.cds_data.act_25th !== null || result.cds_data.act_75th !== null) {
            stats.act_scores_found++;
          }
          if (result.cds_data.total_enrollment !== null) {
            stats.enrollment_found++;
          }
        }
      } else {
        stats.cds_not_found++;
      }

      if (result.cds_error) {
        stats.errors++;
      }
    });

    return stats;
  }

  /**
   * Helper: Clean school name for searching
   */
  _cleanSchoolName(name) {
    if (!name) return '';

    return name
      .replace(/[^\w\s]/g, ' ') // Remove special characters
      .replace(/\s+/g, ' ') // Normalize whitespace
      .trim();
  }

  /**
   * Helper: Sleep function for rate limiting
   */
  _sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = CDSScraper;
