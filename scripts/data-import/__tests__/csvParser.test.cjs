/**
 * ============================================================================
 * College Scorecard CSV Parser - Unit Tests (TDD)
 * ============================================================================
 *
 * Tests written FIRST, implementation comes after
 * Parsing local CSV files from College Scorecard data dump
 */

const { describe, it, expect, beforeEach } = require('@jest/globals');
const fs = require('fs');
const path = require('path');

// Will implement after tests
const CollegeScorecardCSVParser = require('../parsers/csvParser.cjs');

describe('CollegeScorecardCSVParser', () => {
  let parser;
  const testCSVPath = path.join(__dirname, '../__fixtures__/test_scorecard.csv');

  beforeEach(() => {
    parser = new CollegeScorecardCSVParser();
  });

  describe('Constructor', () => {
    it('should create parser instance', () => {
      expect(parser).toBeDefined();
    });
  });

  describe('parseFile', () => {
    it('should parse CSV file and return schools array', async () => {
      // Create test CSV
      const testCSV = `UNITID,INSTNM,CITY,STABBR,ZIP,CONTROL,ADM_RATE,SAT_AVG
100654,Alabama A & M University,Normal,AL,35762,1,0.9,900`;

      fs.writeFileSync(testCSVPath, testCSV);

      const schools = await parser.parseFile(testCSVPath);

      expect(Array.isArray(schools)).toBe(true);
      expect(schools.length).toBe(1);
      expect(schools[0].name).toBe('Alabama A & M University');

      // Cleanup
      fs.unlinkSync(testCSVPath);
    });

    it('should handle file not found error', async () => {
      await expect(parser.parseFile('/nonexistent/file.csv'))
        .rejects
        .toThrow('File not found');
    });

    it('should skip header row', async () => {
      const testCSV = `UNITID,INSTNM
100654,School 1
100655,School 2`;

      fs.writeFileSync(testCSVPath, testCSV);

      const schools = await parser.parseFile(testCSVPath);

      expect(schools.length).toBe(2);
      expect(schools[0].name).toBe('School 1');

      fs.unlinkSync(testCSVPath);
    });

    it('should handle empty CSV', async () => {
      const testCSV = `UNITID,INSTNM`;
      fs.writeFileSync(testCSVPath, testCSV);

      const schools = await parser.parseFile(testCSVPath);

      expect(schools.length).toBe(0);

      fs.unlinkSync(testCSVPath);
    });
  });

  describe('transformRow', () => {
    it('should transform CSV row to school object', () => {
      const row = {
        UNITID: '100654',
        INSTNM: 'Stanford University',
        CITY: 'Stanford',
        STABBR: 'CA',
        ZIP: '94305',
        CONTROL: '2',  // Private
        ADM_RATE: '0.047',
        SAT_AVG: '1500',
        TUITIONFEE_IN: '55000',
        TUITIONFEE_OUT: '55000'
      };

      const school = parser.transformRow(row);

      expect(school).toMatchObject({
        id: '100654',
        name: 'Stanford University',
        city: 'Stanford',
        state: 'CA',
        zip: '94305',
        school_type: 'private',
        acceptance_rate: 4.7,
        sat_average: 1500,
        tuition_in_state: 55000,
        tuition_out_state: 55000
      });
    });

    it('should handle NULL values', () => {
      const row = {
        UNITID: '123',
        INSTNM: 'Test School',
        STABBR: 'CA',
        ADM_RATE: 'NULL',
        SAT_AVG: 'NULL'
      };

      const school = parser.transformRow(row);

      expect(school.acceptance_rate).toBeNull();
      expect(school.sat_average).toBeNull();
    });

    it('should handle PrivacySuppressed values', () => {
      const row = {
        UNITID: '123',
        INSTNM: 'Test School',
        STABBR: 'CA',
        ADM_RATE: 'PrivacySuppressed'
      };

      const school = parser.transformRow(row);

      expect(school.acceptance_rate).toBeNull();
    });

    it('should convert percentages correctly', () => {
      const row = {
        UNITID: '123',
        INSTNM: 'Test',
        STABBR: 'CA',
        ADM_RATE: '0.25',  // 25%
        C150_4: '0.80'     // 80% graduation rate
      };

      const school = parser.transformRow(row);

      expect(school.acceptance_rate).toBe(25);
      expect(school.graduation_rate_4yr).toBe(80);
    });

    it('should map CONTROL codes to school types', () => {
      const testCases = [
        { CONTROL: '1', expected: 'public' },
        { CONTROL: '2', expected: 'private' },
        { CONTROL: '3', expected: 'for-profit' }
      ];

      testCases.forEach(({ CONTROL, expected }) => {
        const row = { UNITID: '123', INSTNM: 'Test', STABBR: 'CA', CONTROL };
        const school = parser.transformRow(row);
        expect(school.school_type).toBe(expected);
      });
    });
  });

  describe('calculateQualityScore', () => {
    it('should give high score for complete data', () => {
      const school = {
        name: 'Test',
        state: 'CA',
        acceptance_rate: 25,
        sat_average: 1200,
        tuition_in_state: 10000,
        tuition_out_state: 25000,
        graduation_rate_4yr: 80,
        median_earnings_10yr: 60000,
        total_enrollment: 5000,
        school_type: 'public'
      };

      const score = parser.calculateQualityScore(school);

      expect(score).toBeGreaterThanOrEqual(80);
    });

    it('should give low score for incomplete data', () => {
      const school = {
        name: 'Test',
        state: 'CA'
        // Most fields missing
      };

      const score = parser.calculateQualityScore(school);

      expect(score).toBeLessThan(40);
    });
  });

  describe('parseFileStreaming', () => {
    it('should parse large file without loading all into memory', async () => {
      // Create larger test file
      let rows = 'UNITID,INSTNM,CITY,STABBR\n';
      for (let i = 0; i < 1000; i++) {
        rows += `${i},School ${i},City,CA\n`;
      }

      fs.writeFileSync(testCSVPath, rows);

      const schools = [];
      await parser.parseFileStreaming(testCSVPath, (school) => {
        schools.push(school);
      });

      expect(schools.length).toBe(1000);
      expect(schools[0].name).toBe('School 0');
      expect(schools[999].name).toBe('School 999');

      fs.unlinkSync(testCSVPath);
    });

    it('should call callback for each row', async () => {
      const testCSV = `UNITID,INSTNM,STABBR
1,School 1,CA
2,School 2,NY`;

      fs.writeFileSync(testCSVPath, testCSV);

      const callbackMock = jest.fn();
      await parser.parseFileStreaming(testCSVPath, callbackMock);

      expect(callbackMock).toHaveBeenCalledTimes(2);

      fs.unlinkSync(testCSVPath);
    });
  });

  describe('getColumnMapping', () => {
    it('should return correct column mapping', () => {
      const mapping = parser.getColumnMapping();

      expect(mapping).toHaveProperty('UNITID');
      expect(mapping).toHaveProperty('INSTNM');
      expect(mapping).toHaveProperty('ADM_RATE');
      expect(mapping.UNITID).toBe('id');
      expect(mapping.INSTNM).toBe('name');
    });
  });

  describe('Integration Test', () => {
    it('should parse actual College Scorecard CSV format', async () => {
      const realCSV = `UNITID,OPEID,OPEID6,INSTNM,CITY,STABBR,ZIP,CONTROL,ADM_RATE,SAT_AVG,TUITIONFEE_IN,TUITIONFEE_OUT,C150_4,MD_EARN_WNE_P10,UGDS
100654,00100200,001002,Alabama A & M University,Normal,AL,35762,1,0.9,900,10000,10000,0.35,30000,5000`;

      fs.writeFileSync(testCSVPath, realCSV);

      const schools = await parser.parseFile(testCSVPath);

      expect(schools.length).toBe(1);
      expect(schools[0]).toMatchObject({
        id: '100654',
        name: 'Alabama A & M University',
        city: 'Normal',
        state: 'AL',
        zip: '35762',
        school_type: 'public',
        acceptance_rate: 90,
        sat_average: 900,
        tuition_in_state: 10000,
        tuition_out_state: 10000,
        graduation_rate_4yr: 35,
        median_earnings_10yr: 30000,
        total_enrollment: 5000
      });

      fs.unlinkSync(testCSVPath);
    });
  });
});
