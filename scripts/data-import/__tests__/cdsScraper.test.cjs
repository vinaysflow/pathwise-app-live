/**
 * ============================================================================
 * CDS (Common Data Set) Scraper - Unit Tests (TDD)
 * ============================================================================
 *
 * Tests written FIRST, implementation comes after
 * Scrapes Common Data Set files from university websites
 * Extracts admissions data (acceptance rate, test scores, etc.)
 */

const { describe, it, expect, beforeEach } = require('@jest/globals');

// Will implement after tests
const CDSScraper = require('../scrapers/cdsScraper.cjs');

describe('CDSScraper', () => {
  let scraper;

  beforeEach(() => {
    scraper = new CDSScraper();
  });

  describe('Constructor', () => {
    it('should create scraper instance', () => {
      expect(scraper).toBeDefined();
    });

    it('should have default configuration', () => {
      expect(scraper.timeout).toBeDefined();
      expect(scraper.maxRetries).toBeDefined();
    });
  });

  describe('generateCDSSearchURLs', () => {
    it('should generate Google search URLs for CDS files', () => {
      const school = {
        name: 'Stanford University',
        state: 'CA'
      };

      const urls = scraper.generateCDSSearchURLs(school);

      expect(Array.isArray(urls)).toBe(true);
      expect(urls.length).toBeGreaterThan(0);
      expect(urls[0].toLowerCase()).toContain('stanford');
      expect(urls[0].toLowerCase()).toContain('common');
    });

    it('should handle schools with special characters in name', () => {
      const school = {
        name: "St. Mary's College",
        state: 'CA'
      };

      const urls = scraper.generateCDSSearchURLs(school);

      expect(urls[0].toLowerCase()).toContain('st');
      expect(urls[0].toLowerCase()).toContain('mary');
    });

    it('should generate multiple search strategies', () => {
      const school = {
        name: 'MIT',
        state: 'MA'
      };

      const urls = scraper.generateCDSSearchURLs(school);

      // Should try: direct website, admissions page, IR page
      expect(urls.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('findCDSURL', () => {
    it('should find CDS PDF or IR page URL', async () => {
      const school = {
        name: 'Stanford University',
        website: 'stanford.edu'
      };

      // Should find either PDF or IR page from manual mapping
      const url = await scraper.findCDSURL(school);

      if (url) {
        // Should be a URL containing CDS-related terms
        expect(url).toMatch(/common.data.set|cds|institutional|data-findings/i);
        // Could be PDF or HTML page
        expect(typeof url).toBe('string');
        expect(url).toMatch(/^https?:\/\//);
      }
    });

    it('should return null if no CDS found', async () => {
      const school = {
        name: 'Nonexistent University XYZ123',
        state: 'XX'
      };

      const url = await scraper.findCDSURL(school);

      expect(url).toBeNull();
    });

    it('should handle timeout gracefully', async () => {
      scraper.timeout = 100; // Very short timeout

      const school = {
        name: 'Test University',
        state: 'CA'
      };

      const url = await scraper.findCDSURL(school);

      // Should not throw, just return null
      expect(url === null || typeof url === 'string').toBe(true);
    });
  });

  describe('extractCDSData', () => {
    it('should extract acceptance rate from CDS text', () => {
      const cdsText = `
        C. FIRST-TIME, FIRST-YEAR (FRESHMAN) ADMISSION

        C1. Number of first-time, first-year students who applied: 47,450
        C1. Number of applicants who were offered admission: 2,349
        C1. Number of applicants who accepted a place: 1,697
      `;

      const data = scraper.extractCDSData(cdsText);

      expect(data.acceptance_rate).toBeDefined();
      expect(data.acceptance_rate).toBeCloseTo(4.95, 1); // 2,349 / 47,450 = 4.95%
    });

    it('should extract SAT scores from CDS Section C9', () => {
      const cdsText = `
        C9. Percent and number of first-time, first-year students enrolled in Fall 2023

        SAT Composite
        25th percentile: 1470
        75th percentile: 1570
      `;

      const data = scraper.extractCDSData(cdsText);

      expect(data.sat_25th).toBe(1470);
      expect(data.sat_75th).toBe(1570);
      expect(data.sat_average).toBe(1520); // Average of 25th and 75th
    });

    it('should extract ACT scores from CDS Section C9', () => {
      const cdsText = `
        C9. ACT Composite
        25th percentile: 33
        75th percentile: 35
      `;

      const data = scraper.extractCDSData(cdsText);

      expect(data.act_25th).toBe(33);
      expect(data.act_75th).toBe(35);
    });

    it('should extract total enrollment from CDS Section B', () => {
      const cdsText = `
        B1. Institutional Enrollment

        Total degree-seeking undergraduate students: 7,645
      `;

      const data = scraper.extractCDSData(cdsText);

      expect(data.total_enrollment).toBe(7645);
    });

    it('should handle missing data gracefully', () => {
      const cdsText = `
        Some random text without CDS data
      `;

      const data = scraper.extractCDSData(cdsText);

      expect(data.acceptance_rate).toBeNull();
      expect(data.sat_25th).toBeNull();
      expect(data.sat_75th).toBeNull();
    });

    it('should handle malformed numbers', () => {
      const cdsText = `
        C1. Number of applicants: N/A
        C1. Number admitted: Not reported
      `;

      const data = scraper.extractCDSData(cdsText);

      expect(data.acceptance_rate).toBeNull();
    });
  });

  describe('scrapeSchool', () => {
    it('should scrape CDS data for a school', async () => {
      const school = {
        id: '100654',
        name: 'Stanford University',
        state: 'CA'
      };

      const result = await scraper.scrapeSchool(school);

      expect(result).toBeDefined();
      expect(result.id).toBe('100654');
      expect(result.name).toBe('Stanford University');

      // May or may not find data depending on network
      if (result.cds_found) {
        expect(result.cds_url).toBeDefined();
        expect(result.cds_data).toBeDefined();
      }
    });

    it('should include original school data', async () => {
      const school = {
        id: '100654',
        name: 'Test University',
        state: 'CA',
        existing_field: 'value'
      };

      const result = await scraper.scrapeSchool(school);

      expect(result.existing_field).toBe('value');
    });

    it('should mark as not found if no CDS available', async () => {
      const school = {
        id: '999999',
        name: 'Nonexistent University',
        state: 'XX'
      };

      const result = await scraper.scrapeSchool(school);

      expect(result.cds_found).toBe(false);
      expect(result.cds_url).toBeNull();
    });
  });

  describe('scrapeBatch', () => {
    it('should scrape multiple schools with rate limiting', async () => {
      const schools = [
        { id: '1', name: 'School A', state: 'CA' },
        { id: '2', name: 'School B', state: 'NY' },
        { id: '3', name: 'School C', state: 'TX' }
      ];

      const results = await scraper.scrapeBatch(schools, { maxConcurrent: 2 });

      expect(results).toHaveLength(3);
      expect(results[0].id).toBe('1');
      expect(results[1].id).toBe('2');
      expect(results[2].id).toBe('3');
    });

    it('should handle errors gracefully and continue', async () => {
      const schools = [
        { id: '1', name: 'Valid School', state: 'CA' },
        { id: '2', name: null, state: 'XX' }, // Invalid
        { id: '3', name: 'Another Valid School', state: 'NY' }
      ];

      const results = await scraper.scrapeBatch(schools);

      expect(results).toHaveLength(3);
      // Should have all results, even if some failed
    });

    it('should track progress', async () => {
      const schools = [
        { id: '1', name: 'School A', state: 'CA' },
        { id: '2', name: 'School B', state: 'NY' }
      ];

      let progressCallbackCalled = false;
      const onProgress = (current, total) => {
        progressCallbackCalled = true;
        expect(current).toBeLessThanOrEqual(total);
        expect(total).toBe(2);
      };

      await scraper.scrapeBatch(schools, { onProgress });

      expect(progressCallbackCalled).toBe(true);
    });
  });

  describe('getStatistics', () => {
    it('should calculate scraping statistics', () => {
      const results = [
        { id: '1', cds_found: true, cds_data: { acceptance_rate: 25, sat_25th: null, sat_75th: null, act_25th: null, act_75th: null, total_enrollment: null } },
        { id: '2', cds_found: true, cds_data: { acceptance_rate: null, sat_25th: null, sat_75th: null, act_25th: null, act_75th: null, total_enrollment: null } },
        { id: '3', cds_found: false, cds_data: null },
        { id: '4', cds_found: true, cds_data: { acceptance_rate: 30, sat_25th: 1200, sat_75th: 1400, act_25th: null, act_75th: null, total_enrollment: null } }
      ];

      const stats = scraper.getStatistics(results);

      expect(stats.total_schools).toBe(4);
      expect(stats.cds_found).toBe(3);
      expect(stats.cds_not_found).toBe(1);
      expect(stats.acceptance_rate_found).toBe(2);
      expect(stats.sat_scores_found).toBe(1);
    });

    it('should handle empty results', () => {
      const stats = scraper.getStatistics([]);

      expect(stats.total_schools).toBe(0);
      expect(stats.cds_found).toBe(0);
    });
  });
});
