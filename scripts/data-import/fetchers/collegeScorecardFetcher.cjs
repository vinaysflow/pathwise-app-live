/**
 * ============================================================================
 * College Scorecard API Fetcher
 * ============================================================================
 *
 * Copyright (c) 2025 MyPathWiz. All Rights Reserved.
 *
 * Fetches school data from US Department of Education College Scorecard API
 * API Docs: https://collegescorecard.ed.gov/data/documentation/
 * Free API Key: https://api.data.gov/signup/
 */

const https = require('https');

class CollegeScorecardFetcher {
  constructor(config) {
    if (!config.apiKey) {
      throw new Error('API key is required');
    }

    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl || 'https://api.data.gov/ed/collegescorecard/v1';
    this.rateLimit = config.rateLimit || 100; // ms between requests
    this.lastRequestTime = 0;
  }

  /**
   * Fetch schools with pagination
   */
  async fetchSchools(options = {}) {
    const {
      state,
      schoolType,
      limit = 100,
      page = 0,
      perPage = 100,
      retries = 3
    } = options;

    const allSchools = [];
    let currentPage = page;
    let totalFetched = 0;

    while (totalFetched < limit) {
      try {
        const params = this._buildQueryParams({
          state,
          schoolType,
          page: currentPage,
          perPage: Math.min(perPage, limit - totalFetched)
        });

        const response = await this._makeRequest(params, retries);

        const schools = response.results.map(raw => this._transformSchool(raw));
        allSchools.push(...schools);

        totalFetched += schools.length;
        currentPage++;

        // Check if we've fetched all available schools
        if (schools.length < perPage || totalFetched >= response.metadata.total) {
          break;
        }
      } catch (error) {
        if (retries <= 0) {
          throw error;
        }
        // Retry logic handled in _makeRequest
        throw error;
      }
    }

    return {
      schools: allSchools,
      total: allSchools.length,
      page: currentPage - 1
    };
  }

  /**
   * Fetch single school by ID
   */
  async fetchSchoolById(schoolId) {
    const params = {
      id: schoolId,
      'fields[]': this._getRequiredFields()
    };

    const response = await this._makeRequest(params);

    if (!response.results || response.results.length === 0) {
      return null;
    }

    return this._transformSchool(response.results[0]);
  }

  /**
   * Make HTTP request with rate limiting and retries
   */
  async _makeRequest(params, retries = 3) {
    // Rate limiting
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;
    if (timeSinceLastRequest < this.rateLimit) {
      await this._sleep(this.rateLimit - timeSinceLastRequest);
    }
    this.lastRequestTime = Date.now();

    const queryString = new URLSearchParams(params).toString();
    const url = `${this.baseUrl}/schools?api_key=${this.apiKey}&${queryString}`;

    try {
      const data = await this._httpGet(url);
      return JSON.parse(data);
    } catch (error) {
      if (retries > 0 && this._isRetryableError(error)) {
        await this._sleep(1000); // Wait 1 second before retry
        return this._makeRequest(params, retries - 1);
      }
      throw error;
    }
  }

  /**
   * HTTP GET request
   */
  _httpGet(url) {
    return new Promise((resolve, reject) => {
      https.get(url, (res) => {
        let data = '';

        res.on('data', (chunk) => {
          data += chunk;
        });

        res.on('end', () => {
          if (res.statusCode === 200) {
            resolve(data);
          } else {
            reject(new Error(`HTTP ${res.statusCode}: ${data}`));
          }
        });
      }).on('error', (error) => {
        reject(error);
      });
    });
  }

  /**
   * Build query parameters
   */
  _buildQueryParams(options) {
    const params = {
      'fields[]': this._getRequiredFields(),
      page: options.page || 0,
      per_page: options.perPage || 100
    };

    // State filter
    if (options.state) {
      params['school.state'] = options.state;
    }

    // School type filter
    if (options.schoolType) {
      params['school.ownership'] = this._getOwnershipCode(options.schoolType);
    }

    // Only operating schools
    params['school.operating'] = 1;

    // Only degree-granting institutions
    params['school.degrees_awarded.predominant'] = '2,3'; // Associate or Bachelor's

    return params;
  }

  /**
   * Get required fields for API request
   */
  _getRequiredFields() {
    return [
      'id',
      'school.name',
      'school.city',
      'school.state',
      'school.zip',
      'school.ownership',
      'latest.admissions.admission_rate.overall',
      'latest.admissions.sat_scores.average.overall',
      'latest.admissions.sat_scores.25th_percentile.critical_reading',
      'latest.admissions.sat_scores.75th_percentile.critical_reading',
      'latest.admissions.sat_scores.25th_percentile.math',
      'latest.admissions.sat_scores.75th_percentile.math',
      'latest.admissions.act_scores.midpoint.cumulative',
      'latest.cost.tuition.in_state',
      'latest.cost.tuition.out_of_state',
      'latest.cost.roomboard.oncampus',
      'latest.cost.avg_net_price.overall',
      'latest.cost.net_price.income.0-30000',
      'latest.cost.net_price.income.30001-48000',
      'latest.cost.net_price.income.48001-75000',
      'latest.cost.net_price.income.75001-110000',
      'latest.cost.net_price.income.110001-plus',
      'latest.completion.rate_suppressed.four_year',
      'latest.completion.rate_suppressed.overall',
      'latest.earnings.10_yrs_after_entry.median',
      'latest.student.size',
      'latest.student.demographics.race_ethnicity.white',
      'latest.student.demographics.race_ethnicity.black',
      'latest.student.demographics.race_ethnicity.hispanic',
      'school.carnegie_size_setting'
    ].join(',');
  }

  /**
   * Transform raw API data to our schema
   */
  _transformSchool(raw) {
    const getValue = (path) => {
      return raw[path] !== null && raw[path] !== undefined ? raw[path] : null;
    };

    const getPercentage = (path) => {
      const val = getValue(path);
      return val !== null ? Math.round(val * 100 * 10) / 10 : null;
    };

    const transformed = {
      id: String(raw.id),
      name: getValue('school.name'),
      city: getValue('school.city'),
      state: getValue('school.state'),
      zip: getValue('school.zip'),

      // Academic
      acceptance_rate: getPercentage('latest.admissions.admission_rate.overall'),
      sat_average: getValue('latest.admissions.sat_scores.average.overall'),
      sat_25th: this._calculateSAT25th(raw),
      sat_75th: this._calculateSAT75th(raw),
      act_midpoint: getValue('latest.admissions.act_scores.midpoint.cumulative'),

      // Financial
      tuition_in_state: getValue('latest.cost.tuition.in_state'),
      tuition_out_state: getValue('latest.cost.tuition.out_of_state'),
      room_board: getValue('latest.cost.roomboard.oncampus'),
      avg_net_price: getValue('latest.cost.avg_net_price.overall'),
      net_price_0_30k: getValue('latest.cost.net_price.income.0-30000'),
      net_price_30_48k: getValue('latest.cost.net_price.income.30001-48000'),
      net_price_48_75k: getValue('latest.cost.net_price.income.48001-75000'),
      net_price_75_110k: getValue('latest.cost.net_price.income.75001-110000'),
      net_price_110k_plus: getValue('latest.cost.net_price.income.110001-plus'),

      // Outcomes
      graduation_rate_4yr: getPercentage('latest.completion.rate_suppressed.four_year'),
      graduation_rate_overall: getPercentage('latest.completion.rate_suppressed.overall'),
      median_earnings_10yr: getValue('latest.earnings.10_yrs_after_entry.median'),

      // Demographics
      total_enrollment: getValue('latest.student.size'),

      // Classification
      school_type: this._getSchoolType(getValue('school.ownership')),

      // Metadata
      data_source: 'college_scorecard',
      fetched_at: new Date().toISOString()
    };

    // Calculate data quality score
    transformed.data_quality_score = this._calculateQualityScore(transformed);

    return transformed;
  }

  /**
   * Calculate SAT 25th percentile (CR + Math)
   */
  _calculateSAT25th(raw) {
    const cr = raw['latest.admissions.sat_scores.25th_percentile.critical_reading'];
    const math = raw['latest.admissions.sat_scores.25th_percentile.math'];

    if (cr !== null && math !== null) {
      return cr + math;
    }
    return null;
  }

  /**
   * Calculate SAT 75th percentile (CR + Math)
   */
  _calculateSAT75th(raw) {
    const cr = raw['latest.admissions.sat_scores.75th_percentile.critical_reading'];
    const math = raw['latest.admissions.sat_scores.75th_percentile.math'];

    if (cr !== null && math !== null) {
      return cr + math;
    }
    return null;
  }

  /**
   * Get school type from ownership code
   */
  _getSchoolType(ownershipCode) {
    const types = {
      1: 'public',
      2: 'private',
      3: 'for-profit'
    };
    return types[ownershipCode] || null;
  }

  /**
   * Get ownership code from school type
   */
  _getOwnershipCode(schoolType) {
    const codes = {
      'public': 1,
      'private': 2,
      'for-profit': 3
    };
    return codes[schoolType];
  }

  /**
   * Calculate data quality score (0-100)
   */
  _calculateQualityScore(school) {
    const fields = [
      'name', 'state', 'acceptance_rate', 'sat_average',
      'tuition_in_state', 'tuition_out_state', 'graduation_rate_4yr',
      'median_earnings_10yr', 'total_enrollment', 'school_type'
    ];

    const presentFields = fields.filter(field =>
      school[field] !== null && school[field] !== undefined
    );

    return Math.round((presentFields.length / fields.length) * 100);
  }

  /**
   * Check if error is retryable
   */
  _isRetryableError(error) {
    const retryableErrors = ['ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND'];
    return retryableErrors.some(err => error.message.includes(err));
  }

  /**
   * Sleep utility
   */
  _sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = CollegeScorecardFetcher;
