/**
 * ============================================================================
 * College Scorecard CSV Parser
 * ============================================================================
 *
 * Copyright (c) 2025 MyPathWiz. All Rights Reserved.
 *
 * Parses local College Scorecard CSV files from US Department of Education
 * Data Source: https://collegescorecard.ed.gov/data/
 *
 * Handles:
 * - NULL and PrivacySuppressed values
 * - Percentage conversions (0.25 → 25%)
 * - School type mapping (1=public, 2=private, 3=for-profit)
 * - Data quality scoring
 * - Streaming for large files
 */

const fs = require('fs');
const readline = require('readline');

class CollegeScorecardCSVParser {
  constructor() {
    // Column mapping from CSV to our schema
    this.columnMapping = {
      'UNITID': 'id',
      'INSTNM': 'name',
      'CITY': 'city',
      'STABBR': 'state',
      'ZIP': 'zip',
      'CONTROL': 'school_type',
      'ADM_RATE': 'acceptance_rate',
      'SAT_AVG': 'sat_average',
      'SATVR25': 'sat_verbal_25th',
      'SATVR75': 'sat_verbal_75th',
      'SATMT25': 'sat_math_25th',
      'SATMT75': 'sat_math_75th',
      'ACTCM25': 'act_25th',
      'ACTCM75': 'act_75th',
      'TUITIONFEE_IN': 'tuition_in_state',
      'TUITIONFEE_OUT': 'tuition_out_state',
      'ROOMBOARD_ON': 'room_board',
      'NPT4_PUB': 'net_price_public',
      'NPT4_PRIV': 'net_price_private',
      'NPT41_PUB': 'net_price_0_30k_public',
      'NPT42_PUB': 'net_price_30_48k_public',
      'NPT43_PUB': 'net_price_48_75k_public',
      'NPT44_PUB': 'net_price_75_110k_public',
      'NPT45_PUB': 'net_price_110k_plus_public',
      'NPT41_PRIV': 'net_price_0_30k_private',
      'NPT42_PRIV': 'net_price_30_48k_private',
      'NPT43_PRIV': 'net_price_48_75k_private',
      'NPT44_PRIV': 'net_price_75_110k_private',
      'NPT45_PRIV': 'net_price_110k_plus_private',
      'C150_4': 'graduation_rate_4yr',
      'C150_L4': 'graduation_rate_overall',
      'MD_EARN_WNE_P10': 'median_earnings_10yr',
      'UGDS': 'total_enrollment'
    };
  }

  /**
   * Parse entire CSV file
   */
  async parseFile(filePath) {
    // Check if file exists
    if (!fs.existsSync(filePath)) {
      throw new Error('File not found');
    }

    return new Promise((resolve, reject) => {
      const schools = [];
      const fileStream = fs.createReadStream(filePath);
      const rl = readline.createInterface({
        input: fileStream,
        crlfDelay: Infinity
      });

      let headers = null;
      let isFirstLine = true;

      rl.on('line', (line) => {
        if (isFirstLine) {
          // Parse header row
          headers = this._parseCSVLine(line);
          isFirstLine = false;
          return;
        }

        // Parse data row
        const values = this._parseCSVLine(line);
        if (values.length === 0) return; // Skip empty lines

        // Create row object
        const row = {};
        headers.forEach((header, index) => {
          row[header] = values[index] || null;
        });

        // Transform and add to schools
        const school = this.transformRow(row);
        schools.push(school);
      });

      rl.on('close', () => {
        resolve(schools);
      });

      rl.on('error', (error) => {
        reject(error);
      });
    });
  }

  /**
   * Parse CSV file with streaming (memory-efficient)
   */
  async parseFileStreaming(filePath, callback) {
    return new Promise((resolve, reject) => {
      const fileStream = fs.createReadStream(filePath);
      const rl = readline.createInterface({
        input: fileStream,
        crlfDelay: Infinity
      });

      let headers = null;
      let isFirstLine = true;

      rl.on('line', (line) => {
        if (isFirstLine) {
          headers = this._parseCSVLine(line);
          isFirstLine = false;
          return;
        }

        const values = this._parseCSVLine(line);
        if (values.length === 0) return;

        const row = {};
        headers.forEach((header, index) => {
          row[header] = values[index] || null;
        });

        const school = this.transformRow(row);
        callback(school);
      });

      rl.on('close', () => {
        resolve();
      });

      rl.on('error', (error) => {
        reject(error);
      });
    });
  }

  /**
   * Transform CSV row to school object
   */
  transformRow(row) {
    const school = {
      data_source: 'college_scorecard_csv',
      fetched_at: new Date().toISOString()
    };

    // Map all fields from CSV to our schema
    Object.entries(this.columnMapping).forEach(([csvCol, schemaField]) => {
      const value = row[csvCol];
      school[schemaField] = this._parseValue(value, schemaField);
    });

    // Special handling for school type
    if (row['CONTROL']) {
      school.school_type = this._getSchoolType(row['CONTROL']);
    }

    // Special handling for SAT percentiles (add verbal + math)
    if (row['SATVR25'] && row['SATMT25']) {
      const verbal = this._parseValue(row['SATVR25'], 'sat_verbal_25th');
      const math = this._parseValue(row['SATMT25'], 'sat_math_25th');
      if (verbal !== null && math !== null) {
        school.sat_25th = verbal + math;
      }
    }

    if (row['SATVR75'] && row['SATMT75']) {
      const verbal = this._parseValue(row['SATVR75'], 'sat_verbal_75th');
      const math = this._parseValue(row['SATMT75'], 'sat_math_75th');
      if (verbal !== null && math !== null) {
        school.sat_75th = verbal + math;
      }
    }

    // Calculate data quality score
    school.data_quality_score = this.calculateQualityScore(school);

    return school;
  }

  /**
   * Parse value from CSV (handles NULL, PrivacySuppressed, percentages)
   */
  _parseValue(value, fieldName) {
    // Handle missing/null values
    if (!value || value === 'NULL' || value === 'PrivacySuppressed' || value === '') {
      return null;
    }

    // Convert percentages (0.25 → 25)
    const percentageFields = [
      'acceptance_rate',
      'graduation_rate_4yr',
      'graduation_rate_overall'
    ];

    if (percentageFields.includes(fieldName)) {
      const num = parseFloat(value);
      if (isNaN(num)) return null;
      return Math.round(num * 100 * 10) / 10; // Round to 1 decimal
    }

    // Convert to number for numeric fields
    const numericFields = [
      'sat_average', 'sat_25th', 'sat_75th',
      'sat_verbal_25th', 'sat_math_25th', 'sat_verbal_75th', 'sat_math_75th',
      'act_25th', 'act_75th',
      'tuition_in_state', 'tuition_out_state', 'room_board',
      'median_earnings_10yr', 'total_enrollment',
      'net_price_public', 'net_price_private',
      'net_price_0_30k_public', 'net_price_30_48k_public',
      'net_price_48_75k_public', 'net_price_75_110k_public',
      'net_price_110k_plus_public',
      'net_price_0_30k_private', 'net_price_30_48k_private',
      'net_price_48_75k_private', 'net_price_75_110k_private',
      'net_price_110k_plus_private'
    ];

    if (numericFields.includes(fieldName)) {
      const num = parseFloat(value);
      return isNaN(num) ? null : num;
    }

    // Return as string
    return value;
  }

  /**
   * Get school type from CONTROL code
   */
  _getSchoolType(controlCode) {
    const types = {
      '1': 'public',
      '2': 'private',
      '3': 'for-profit'
    };
    return types[controlCode] || null;
  }

  /**
   * Calculate data quality score (0-100)
   */
  calculateQualityScore(school) {
    const criticalFields = [
      'name', 'state', 'acceptance_rate', 'sat_average',
      'tuition_in_state', 'tuition_out_state',
      'graduation_rate_4yr', 'median_earnings_10yr',
      'total_enrollment', 'school_type'
    ];

    const presentFields = criticalFields.filter(field => {
      const value = school[field];
      return value !== null && value !== undefined && value !== '';
    });

    return Math.round((presentFields.length / criticalFields.length) * 100);
  }

  /**
   * Get column mapping
   */
  getColumnMapping() {
    return this.columnMapping;
  }

  /**
   * Parse CSV line (handles commas in quoted strings)
   */
  _parseCSVLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];

      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }

    // Add last field
    result.push(current.trim());

    return result;
  }
}

module.exports = CollegeScorecardCSVParser;
