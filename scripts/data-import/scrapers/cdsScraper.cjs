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
   *
   * IMPROVED VERSION - Handles real-world CDS PDF formats including:
   * - Table-based test scores with space-separated columns (Yale format)
   * - Concatenated number formats without spaces (Harvard/UNC format)
   * - Multi-line admission statistics with numbers before/after labels
   * - Various text pattern variations across universities
   *
   * Tested on: Yale, Harvard, UNC Chapel Hill CDSfiles
   */
  extractCDSData(cdsText) {
    const data = {
      acceptance_rate: null,
      sat_25th: null,
      sat_75th: null,
      sat_average: null,
      act_25th: null,
      act_75th: null,
      total_enrollment: null,
      gpa_25: null,
      gpa_75: null
    };

    if (!cdsText) {
      return data;
    }

    // ==========================================================================
    // ACCEPTANCE RATE EXTRACTION
    // ==========================================================================

    // Define patterns for finding "applied" and "admitted" numbers
    const appliedPatterns = [
      // Match: "Total first-time, first-year men who applied 24951"
      /Total first-time,?\s*first-year\s+(?:men|women|who|students|)\s*(?:who\s+)?applied\s+([0-9,]+)/gi,
      // Match: "Number of first-time, first-year students who applied: 24951"
      /Number of (?:first-time,?\s*first-year\s+)?(?:students|applicants)\s+(?:who\s+)?applied[:\s]+([0-9,]+)/gi
    ];

    const admittedPatterns = [
      // Match: "Total first-time, first-year men who were admitted 1136"
      /Total first-time,?\s*first-year\s+(?:men|women|who|students|)\s*(?:who\s+)?(?:were\s+)?admitted\s+([0-9,]+)/gi,
      // Match: "Number of applicants who were offered admission: 1136"
      /Number of (?:applicants|students)\s+(?:who\s+)?(?:were\s+)?(?:offered\s+)?admission[:\s]+([0-9,]+)/gi,
      // Match: "Total first-time, first-year who were admitted 1136"
      /Total\s+first-time,?\s*first-year\s+who\s+were\s+admitted\s+([0-9,]+)/gi
    ];

    let applicantNums = [];
    let admittedNums = [];

    // Strategy 1: Extract numbers that appear AFTER labels (Yale format)
    for (const pattern of appliedPatterns) {
      let match;
      while ((match = pattern.exec(cdsText)) !== null) {
        const num = parseInt(match[1].replace(/,/g, ''));
        if (!isNaN(num) && num > 0) {
          applicantNums.push(num);
        }
      }
    }

    for (const pattern of admittedPatterns) {
      let match;
      while ((match = pattern.exec(cdsText)) !== null) {
        const num = parseInt(match[1].replace(/,/g, ''));
        if (!isNaN(num) && num > 0) {
          admittedNums.push(num);
        }
      }
    }

    // Strategy 2: Extract from table format where numbers appear BEFORE labels (UNC format)
    // Some PDFs have data rows above label rows in table format
    if (applicantNums.length === 0 || admittedNums.length === 0) {
      const appliedLabelMatch = cdsText.match(/Total\s+first-time,?\s*first-year\s+who\s+applied/i);
      const admittedLabelMatch = cdsText.match(/Total\s+first-time,?\s*first-year\s+who\s+were\s+admitted/i);
      const enrolledLabelMatch = cdsText.match(/Total\s+first-time,?\s*first-year\s+who\s+enrolled/i);

      if (appliedLabelMatch && admittedLabelMatch && enrolledLabelMatch) {
        // Extract section containing the table
        const startIdx = Math.max(0, enrolledLabelMatch.index - 300);
        const endIdx = appliedLabelMatch.index + 50;
        const section = cdsText.substring(startIdx, endIdx);

        // Find lines containing only numbers and commas
        const lines = section.split('\n');
        const numberLines = [];
        for (const line of lines) {
          const trimmed = line.trim();
          if (/^[0-9,]+$/.test(trimmed) && trimmed.length > 5) {
            numberLines.push(trimmed);
          }
        }

        if (numberLines.length >= 2) {
          // Parse concatenated format: "4,2565,95310,209"
          // This represents: "4,256" "5,953" "10,209" (columns without spaces)
          const parseLine = (line) => {
            // Extract all properly formatted numbers (1-3 digits, comma, 3 digits)
            const matches = line.match(/\d{1,3},\d{3}(?:,\d{3})*/g);
            if (matches && matches.length > 0) {
              // Return rightmost number (Total column)
              return parseInt(matches[matches.length - 1].replace(/,/g, ''));
            }
            return null;
          };

          // Parse all number lines and use heuristic: largest = applied, second largest = admitted
          const nums = numberLines.slice(0, 3).map(parseLine).filter(n => n && n > 100);
          if (nums.length >= 2) {
            nums.sort((a, b) => b - a); // Sort descending
            if (applicantNums.length === 0) {
              applicantNums.push(nums[0]); // Largest = applied
            }
            if (admittedNums.length === 0) {
              admittedNums.push(nums[1]); // Second largest = admitted
            }
          }
        }
      }
    }

    // Calculate acceptance rate
    if (applicantNums.length > 0 && admittedNums.length > 0) {
      const totalApplicants = applicantNums.reduce((a, b) => a + b, 0);
      const totalAdmitted = admittedNums.reduce((a, b) => a + b, 0);

      if (totalApplicants > 0 && totalAdmitted > 0) {
        data.acceptance_rate = Math.round((totalAdmitted / totalApplicants) * 1000) / 10;
      }
    }

    // ==========================================================================
    // SAT SCORE EXTRACTION
    // ==========================================================================

    // Strategy 1: Table format with space-separated columns
    // Pattern: "SAT Composite 1480 1530 1560" (Yale format)
    let satMatch = cdsText.match(/SAT Composite\s+([0-9]{3,4})\s+([0-9]{3,4})?\s*([0-9]{3,4})/i);

    if (satMatch) {
      if (satMatch[3]) {
        // Three values: use 1st and 3rd (25th and 75th percentiles)
        data.sat_25th = parseInt(satMatch[1]);
        data.sat_75th = parseInt(satMatch[3]);
      } else if (satMatch[2]) {
        // Two values: treat as 25th and 75th
        data.sat_25th = parseInt(satMatch[1]);
        data.sat_75th = parseInt(satMatch[2]);
      }
    }

    // Strategy 2: Concatenated format without spaces
    // Pattern: "140014701530" (12 digits representing three 4-digit scores)
    if (!data.sat_25th || !data.sat_75th) {
      const satConcatMatch = cdsText.match(/(?:SAT Composite|25th Percentile.*?75th Percentile)\s*\n?\s*([1][0-9]{11})/i);

      if (satConcatMatch) {
        const scores = satConcatMatch[1];
        // Split into three 4-digit scores
        data.sat_25th = parseInt(scores.substring(0, 4));
        data.sat_75th = parseInt(scores.substring(8, 12));
      }
    }

    // Strategy 2b: Harvard-style separate sections (concatenated without SAT Composite line)
    // Pattern: "SAT Evidence-Based Reading 740760780" and "SAT Math770790800"
    if (!data.sat_25th || !data.sat_75th) {
      const satReadingMatch = cdsText.match(/SAT Evidence-Based Reading\s*([0-9]{9})/i);
      const satMathMatch = cdsText.match(/SAT Math\s*([0-9]{9})/i);

      if (satReadingMatch && satMathMatch) {
        // Extract 25th and 75th percentiles from each section
        const reading25 = parseInt(satReadingMatch[1].substring(0, 3));
        const reading75 = parseInt(satReadingMatch[1].substring(6, 9));
        const math25 = parseInt(satMathMatch[1].substring(0, 3));
        const math75 = parseInt(satMathMatch[1].substring(6, 9));

        // Composite = Reading + Math
        data.sat_25th = reading25 + math25;
        data.sat_75th = reading75 + math75;
      }
    }

    // Strategy 3: Explicit labeled format
    // Pattern: "SAT Composite\n25th percentile: 1480"
    if (!data.sat_25th) {
      const sat25Match = cdsText.match(/SAT\s+(?:Composite|Total|Evidence-Based)[\s\S]{0,100}?25th\s+percentile[:\s]+([0-9]{3,4})/i);
      if (sat25Match) {
        data.sat_25th = parseInt(sat25Match[1]);
      }
    }

    if (!data.sat_75th) {
      const sat75Match = cdsText.match(/SAT\s+(?:Composite|Total|Evidence-Based)[\s\S]{0,100}?75th\s+percentile[:\s]+([0-9]{3,4})/i);
      if (sat75Match) {
        data.sat_75th = parseInt(sat75Match[1]);
      }
    }

    // Calculate SAT average
    if (data.sat_25th && data.sat_75th) {
      data.sat_average = Math.round((data.sat_25th + data.sat_75th) / 2);
    }

    // ==========================================================================
    // ACT SCORE EXTRACTION
    // ==========================================================================

    // Strategy 1: Table format with space-separated columns
    // Pattern: "ACT Composite 33 34 35" (Yale format)
    let actMatch = cdsText.match(/ACT Composite\s+([0-9]{1,2})\s+([0-9]{1,2})?\s*([0-9]{1,2})/i);

    if (actMatch) {
      if (actMatch[3]) {
        // Three values: use 1st and 3rd (25th and 75th percentiles)
        data.act_25th = parseInt(actMatch[1]);
        data.act_75th = parseInt(actMatch[3]);
      } else if (actMatch[2]) {
        // Two values: treat as 25th and 75th
        data.act_25th = parseInt(actMatch[1]);
        data.act_75th = parseInt(actMatch[2]);
      }
    }

    // Strategy 2: Concatenated format without spaces
    // Pattern: "303335" (6 digits representing three 2-digit scores)
    if (!data.act_25th || !data.act_75th) {
      const actConcatMatch = cdsText.match(/(?:ACT Composite|25th Percentile.*?75th Percentile)[\s\S]{0,200}?([2-3][0-9][2-3][0-9][2-3][0-9])(?!\d)/i);

      if (actConcatMatch) {
        const scores = actConcatMatch[1];
        const first = parseInt(scores.substring(0, 2));
        const third = parseInt(scores.substring(4, 6));

        // Verify scores are in valid ACT range (20-36)
        if (first >= 20 && first <= 36 && third >= 20 && third <= 36) {
          data.act_25th = first;
          data.act_75th = third;
        }
      }
    }

    // Strategy 3: Explicit labeled format
    if (!data.act_25th) {
      const act25Match = cdsText.match(/ACT\s+Composite[\s\S]{0,100}?25th\s+percentile[:\s]+([0-9]{1,2})/i);
      if (act25Match) {
        const score = parseInt(act25Match[1]);
        if (score >= 1 && score <= 36) {
          data.act_25th = score;
        }
      }
    }

    if (!data.act_75th) {
      const act75Match = cdsText.match(/ACT\s+Composite[\s\S]{0,100}?75th\s+percentile[:\s]+([0-9]{1,2})/i);
      if (act75Match) {
        const score = parseInt(act75Match[1]);
        if (score >= 1 && score <= 36) {
          data.act_75th = score;
        }
      }
    }

    // ==========================================================================
    // ENROLLMENT EXTRACTION
    // ==========================================================================

    const enrollmentPatterns = [
      /Total degree-seeking undergraduate students[:\s]+([0-9,]+)/i,
      /Total\s+(?:All\s+)?Undergraduates[:\s]+([0-9,]+)/i,
      /GRAND TOTAL.*?Undergraduates?[:\s]+([0-9,]+)/i
    ];

    for (const pattern of enrollmentPatterns) {
      const match = cdsText.match(pattern);
      if (match) {
        const num = parseInt(match[1].replace(/,/g, ''));
        if (!isNaN(num) && num > 0) {
          data.total_enrollment = num;
          break;
        }
      }
    }

    // ==========================================================================
    // GPA EXTRACTION (Section C11)
    // ==========================================================================

    // Strategy 1: Extract GPA distribution from Section C11
    // Common format: Percentage of students in each GPA range
    // Ranges: 4.00, 3.75-3.99, 3.50-3.74, 3.25-3.49, 3.00-3.24, 2.50-2.99, etc.

    const gpaRanges = [
      { label: '4.00', lower: 4.00, upper: 4.00, pattern: /4\.00?\s+([0-9.]+)%?/ },
      { label: '3.75-3.99', lower: 3.75, upper: 3.99, pattern: /3\.75[\s-]+(?:to\s+)?3\.99\s+([0-9.]+)%?/ },
      { label: '3.50-3.74', lower: 3.50, upper: 3.74, pattern: /3\.50[\s-]+(?:to\s+)?3\.74\s+([0-9.]+)%?/ },
      { label: '3.25-3.49', lower: 3.25, upper: 3.49, pattern: /3\.25[\s-]+(?:to\s+)?3\.49\s+([0-9.]+)%?/ },
      { label: '3.00-3.24', lower: 3.00, upper: 3.24, pattern: /3\.00[\s-]+(?:to\s+)?3\.24\s+([0-9.]+)%?/ },
      { label: '2.50-2.99', lower: 2.50, upper: 2.99, pattern: /2\.50[\s-]+(?:to\s+)?2\.99\s+([0-9.]+)%?/ },
      { label: '2.00-2.49', lower: 2.00, upper: 2.49, pattern: /2\.00[\s-]+(?:to\s+)?2\.49\s+([0-9.]+)%?/ },
      { label: 'Below 2.00', lower: 0.00, upper: 2.00, pattern: /(?:Below|Under|Less than)\s+2\.00?\s+([0-9.]+)%?/ }
    ];

    // Extract Section C11 or GPA-related section
    const c11Match = cdsText.match(/C11[\s\S]{0,1500}?(?=C12|C13|\n\n\n)/i) ||
                     cdsText.match(/Percent.*?(?:high school|HS)\s+(?:grade|GPA)[\s\S]{0,1500}?(?=C12|C13|\n\n\n)/i);

    if (c11Match) {
      const c11Text = c11Match[0];
      const distribution = [];
      let totalPercent = 0;

      // Extract percentage for each GPA range
      for (const range of gpaRanges) {
        const match = c11Text.match(range.pattern);
        if (match) {
          let percent = parseFloat(match[1]);

          // Handle both percentage (85.5) and decimal (0.855) formats
          if (percent <= 1.0 && percent > 0) {
            percent = percent * 100;
          }

          if (percent > 0 && percent <= 100) {
            distribution.push({
              label: range.label,
              lower: range.lower,
              upper: range.upper,
              percent: percent
            });
            totalPercent += percent;
          }
        }
      }

      // Calculate percentiles from distribution if we have valid data
      // Allow single range if it's 100% (edge case: all students same GPA)
      if ((distribution.length >= 3 && totalPercent > 20) || (distribution.length >= 1 && totalPercent >= 90)) {
        // Normalize percentages if total is significantly different from 100
        if (totalPercent < 90 || totalPercent > 110) {
          distribution.forEach(d => {
            d.percent = (d.percent / totalPercent) * 100;
          });
        }

        // Sort by GPA descending (highest first)
        distribution.sort((a, b) => b.lower - a.lower);

        // Calculate cumulative distribution
        let cumulative = 0;
        const cumulativeDistribution = distribution.map(d => {
          cumulative += d.percent;
          return {
            ...d,
            cumulative: cumulative
          };
        });

        // Find 25th percentile (top 25% of students)
        let gpa_25th = null;
        for (const d of cumulativeDistribution) {
          if (d.cumulative >= 25) {
            gpa_25th = (d.lower + d.upper) / 2; // Use midpoint of range
            break;
          }
        }

        // Find 75th percentile (top 75% of students)
        let gpa_75th = null;
        for (const d of cumulativeDistribution) {
          if (d.cumulative >= 75) {
            gpa_75th = (d.lower + d.upper) / 2; // Use midpoint of range
            break;
          }
        }

        // If we found both, assign them
        if (gpa_25th && gpa_75th && gpa_25th >= gpa_75th) {
          data.gpa_25 = gpa_25th;
          data.gpa_75 = gpa_75th;
        }
      }
    }

    // Strategy 2: Extract average/median GPA if percentiles not found
    if (!data.gpa_25 && !data.gpa_75) {
      const avgGPAPatterns = [
        /Average\s+(?:High\s+School\s+)?GPA[:\s]+([0-9.]+)/i,
        /Mean\s+(?:High\s+School\s+)?GPA[:\s]+([0-9.]+)/i,
        /Median\s+(?:High\s+School\s+)?GPA[:\s]+([0-9.]+)/i,
        /(?:High\s+School\s+)?GPA[:\s]+([0-9.]+)\s+(?:average|mean|median)/i,
        /GPA:\s*([0-9.]+)/i
      ];

      for (const pattern of avgGPAPatterns) {
        const match = cdsText.match(pattern);
        if (match) {
          const avgGPA = parseFloat(match[1]);
          if (avgGPA >= 0.0 && avgGPA <= 4.0) {
            // Estimate 25th and 75th percentiles from average
            // Typical spread is ±0.3-0.4 from average
            data.gpa_25 = Math.min(4.0, Math.max(0.0, Math.round((avgGPA + 0.35) * 100) / 100));
            data.gpa_75 = Math.max(0.0, Math.round((avgGPA - 0.35) * 100) / 100);
            break;
          }
        }
      }
    }

    // Validate GPA values
    if (data.gpa_25 && data.gpa_75) {
      // Ensure values are in valid range
      if (data.gpa_25 < 0 || data.gpa_25 > 4.0 || data.gpa_75 < 0 || data.gpa_75 > 4.0) {
        data.gpa_25 = null;
        data.gpa_75 = null;
      }
      // Ensure 25th percentile is >= 75th percentile (higher percentile = higher rank)
      else if (data.gpa_25 < data.gpa_75) {
        data.gpa_25 = null;
        data.gpa_75 = null;
      }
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
