/**
 * ============================================================================
 * College Scorecard API Fetcher - Unit Tests
 * ============================================================================
 *
 * TDD approach: Write tests first, then implement
 *
 * Tests for fetching school data from College Scorecard API
 * API Docs: https://collegescorecard.ed.gov/data/documentation/
 */

const { describe, it, expect, beforeEach, afterEach } = require('@jest/globals');

// We'll implement this after tests pass
const CollegeScorecardFetcher = require('../fetchers/collegeScorecardFetcher.cjs');

describe('CollegeScorecardFetcher', () => {
  let fetcher;

  beforeEach(() => {
    fetcher = new CollegeScorecardFetcher({
      apiKey: 'test-api-key',
      baseUrl: 'https://api.data.gov/ed/collegescorecard/v1'
    });
  });

  describe('Constructor', () => {
    it('should create fetcher with valid config', () => {
      expect(fetcher).toBeDefined();
      expect(fetcher.apiKey).toBe('test-api-key');
    });

    it('should throw error if no API key provided', () => {
      expect(() => new CollegeScorecardFetcher({})).toThrow('API key is required');
    });
  });

  describe('fetchSchools', () => {
    it('should fetch schools with default parameters', async () => {
      // Mock fetch response
      const mockSchools = [
        {
          id: 12345,
          'school.name': 'Stanford University',
          'school.city': 'Stanford',
          'school.state': 'CA',
          'school.zip': '94305',
          'latest.admissions.admission_rate.overall': 0.047,
          'latest.cost.tuition.in_state': 55000,
          'latest.cost.tuition.out_of_state': 55000
        }
      ];

      fetcher._makeRequest = jest.fn().mockResolvedValue({
        metadata: { total: 1, page: 0, per_page: 100 },
        results: mockSchools
      });

      const result = await fetcher.fetchSchools();

      expect(result.schools).toHaveLength(1);
      expect(result.schools[0].name).toBe('Stanford University');
      expect(result.total).toBe(1);
    });

    it('should handle pagination correctly', async () => {
      fetcher._makeRequest = jest.fn()
        .mockResolvedValueOnce({
          metadata: { total: 150, page: 0, per_page: 100 },
          results: Array(100).fill({})
        })
        .mockResolvedValueOnce({
          metadata: { total: 150, page: 1, per_page: 100 },
          results: Array(50).fill({})
        });

      const result = await fetcher.fetchSchools({ limit: 150 });

      expect(fetcher._makeRequest).toHaveBeenCalledTimes(2);
      expect(result.schools).toHaveLength(150);
    });

    it('should filter by state', async () => {
      await fetcher.fetchSchools({ state: 'CA' });

      expect(fetcher._makeRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          'school.state': 'CA'
        })
      );
    });

    it('should filter by school type', async () => {
      await fetcher.fetchSchools({ schoolType: 'public' });

      expect(fetcher._makeRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          'school.ownership': 1  // 1 = public
        })
      );
    });

    it('should handle API errors gracefully', async () => {
      fetcher._makeRequest = jest.fn().mockRejectedValue(
        new Error('API rate limit exceeded')
      );

      await expect(fetcher.fetchSchools()).rejects.toThrow('API rate limit exceeded');
    });

    it('should retry on network errors', async () => {
      let callCount = 0;
      fetcher._makeRequest = jest.fn().mockImplementation(() => {
        callCount++;
        if (callCount < 3) {
          return Promise.reject(new Error('Network error'));
        }
        return Promise.resolve({
          metadata: { total: 1, page: 0, per_page: 100 },
          results: [{}]
        });
      });

      const result = await fetcher.fetchSchools({ retries: 3 });

      expect(fetcher._makeRequest).toHaveBeenCalledTimes(3);
      expect(result.schools).toHaveLength(1);
    });
  });

  describe('fetchSchoolById', () => {
    it('should fetch single school by ID', async () => {
      const mockSchool = {
        id: 243744,
        'school.name': 'MIT',
        'school.state': 'MA'
      };

      fetcher._makeRequest = jest.fn().mockResolvedValue({
        results: [mockSchool]
      });

      const school = await fetcher.fetchSchoolById(243744);

      expect(school.name).toBe('MIT');
      expect(school.state).toBe('MA');
    });

    it('should return null if school not found', async () => {
      fetcher._makeRequest = jest.fn().mockResolvedValue({
        results: []
      });

      const school = await fetcher.fetchSchoolById(999999);

      expect(school).toBeNull();
    });
  });

  describe('_transformSchool', () => {
    it('should transform raw API data to our schema', () => {
      const rawSchool = {
        id: 12345,
        'school.name': 'Stanford University',
        'school.city': 'Stanford',
        'school.state': 'CA',
        'school.zip': '94305',
        'latest.admissions.admission_rate.overall': 0.047,
        'latest.admissions.sat_scores.average.overall': 1500,
        'latest.cost.tuition.in_state': 55000,
        'latest.cost.tuition.out_of_state': 55000,
        'latest.cost.roomboard.oncampus': 18000,
        'latest.completion.rate_suppressed.four_year': 0.95,
        'latest.earnings.10_yrs_after_entry.median': 95000,
        'latest.student.size': 7000,
        'school.ownership': 2  // Private
      };

      const transformed = fetcher._transformSchool(rawSchool);

      expect(transformed).toMatchObject({
        id: '12345',
        name: 'Stanford University',
        city: 'Stanford',
        state: 'CA',
        zip: '94305',
        acceptance_rate: 4.7,
        sat_average: 1500,
        tuition_in_state: 55000,
        tuition_out_state: 55000,
        room_board: 18000,
        graduation_rate_4yr: 95,
        median_earnings_10yr: 95000,
        total_enrollment: 7000,
        school_type: 'private'
      });
    });

    it('should handle missing data gracefully', () => {
      const rawSchool = {
        id: 12345,
        'school.name': 'Test School',
        'school.state': 'CA'
      };

      const transformed = fetcher._transformSchool(rawSchool);

      expect(transformed.name).toBe('Test School');
      expect(transformed.state).toBe('CA');
      expect(transformed.acceptance_rate).toBeNull();
      expect(transformed.sat_average).toBeNull();
    });

    it('should convert percentages correctly', () => {
      const rawSchool = {
        id: 123,
        'school.name': 'Test',
        'latest.admissions.admission_rate.overall': 0.25  // 25%
      };

      const transformed = fetcher._transformSchool(rawSchool);

      expect(transformed.acceptance_rate).toBe(25);
    });
  });

  describe('_buildQueryParams', () => {
    it('should build query params with default fields', () => {
      const params = fetcher._buildQueryParams({});

      expect(params).toContain('school.name');
      expect(params).toContain('school.state');
      expect(params).toContain('latest.admissions.admission_rate.overall');
    });

    it('should add state filter', () => {
      const params = fetcher._buildQueryParams({ state: 'CA' });

      expect(params['school.state']).toBe('CA');
    });

    it('should add school type filter', () => {
      const params = fetcher._buildQueryParams({ schoolType: 'public' });

      expect(params['school.ownership']).toBe(1);
    });

    it('should set pagination params', () => {
      const params = fetcher._buildQueryParams({ page: 2, perPage: 50 });

      expect(params.page).toBe(2);
      expect(params.per_page).toBe(50);
    });
  });

  describe('Rate Limiting', () => {
    it('should respect rate limits', async () => {
      const start = Date.now();

      fetcher._makeRequest = jest.fn().mockResolvedValue({
        metadata: { total: 1, page: 0, per_page: 100 },
        results: [{}]
      });

      // Make 3 rapid requests
      await fetcher.fetchSchools();
      await fetcher.fetchSchools();
      await fetcher.fetchSchools();

      const duration = Date.now() - start;

      // Should take at least 200ms (100ms delay between requests)
      expect(duration).toBeGreaterThanOrEqual(200);
    });
  });

  describe('Data Quality', () => {
    it('should calculate data quality score', () => {
      const completeSchool = {
        name: 'Test',
        state: 'CA',
        acceptance_rate: 25,
        sat_average: 1200,
        tuition_in_state: 10000,
        tuition_out_state: 25000,
        graduation_rate_4yr: 80,
        median_earnings_10yr: 60000
      };

      const score = fetcher._calculateQualityScore(completeSchool);

      expect(score).toBeGreaterThan(80);
    });

    it('should penalize incomplete data', () => {
      const incompleteSchool = {
        name: 'Test',
        state: 'CA'
        // Missing most fields
      };

      const score = fetcher._calculateQualityScore(incompleteSchool);

      expect(score).toBeLessThan(40);
    });
  });
});
