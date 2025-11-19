/**
 * ============================================================================
 * Data Merger - Unit Tests (TDD)
 * ============================================================================
 *
 * Tests written FIRST, implementation comes after
 * Merges data from multiple College Scorecard CSV files
 */

const { describe, it, expect, beforeEach } = require('@jest/globals');

// Will implement after tests
const DataMerger = require('../mergers/dataMerger.cjs');

describe('DataMerger', () => {
  let merger;

  beforeEach(() => {
    merger = new DataMerger();
  });

  describe('Constructor', () => {
    it('should create merger instance', () => {
      expect(merger).toBeDefined();
    });
  });

  describe('mergeSchools', () => {
    it('should merge two school objects by UNITID', () => {
      const primary = {
        id: '100654',
        name: 'Test University',
        state: 'CA',
        acceptance_rate: 25,
        sat_average: null,
        median_earnings_10yr: null
      };

      const secondary = {
        id: '100654',
        name: 'Test University',
        state: 'CA',
        acceptance_rate: null,
        sat_average: 1200,
        median_earnings_10yr: 50000
      };

      const merged = merger.mergeSchools(primary, secondary);

      expect(merged).toMatchObject({
        id: '100654',
        name: 'Test University',
        state: 'CA',
        acceptance_rate: 25,        // From primary
        sat_average: 1200,            // From secondary (primary was null)
        median_earnings_10yr: 50000   // From secondary (primary was null)
      });
    });

    it('should prioritize primary data when both have values', () => {
      const primary = {
        id: '100654',
        name: 'Primary Name',
        acceptance_rate: 25
      };

      const secondary = {
        id: '100654',
        name: 'Secondary Name',
        acceptance_rate: 30
      };

      const merged = merger.mergeSchools(primary, secondary);

      expect(merged.name).toBe('Primary Name');
      expect(merged.acceptance_rate).toBe(25);
    });

    it('should handle null values correctly', () => {
      const primary = {
        id: '100654',
        name: 'Test',
        sat_average: null,
        acceptance_rate: 25
      };

      const secondary = {
        id: '100654',
        name: 'Test',
        sat_average: 1200,
        acceptance_rate: null
      };

      const merged = merger.mergeSchools(primary, secondary);

      expect(merged.sat_average).toBe(1200);
      expect(merged.acceptance_rate).toBe(25);
    });

    it('should handle undefined values correctly', () => {
      const primary = {
        id: '100654',
        name: 'Test',
        sat_average: 1300
      };

      const secondary = {
        id: '100654',
        name: 'Test',
        sat_average: 1200,
        median_earnings_10yr: 50000
      };

      const merged = merger.mergeSchools(primary, secondary);

      expect(merged.sat_average).toBe(1300);
      expect(merged.median_earnings_10yr).toBe(50000);
    });

    it('should preserve all fields from both objects', () => {
      const primary = {
        id: '100654',
        name: 'Test',
        field_a: 'value_a'
      };

      const secondary = {
        id: '100654',
        name: 'Test',
        field_b: 'value_b'
      };

      const merged = merger.mergeSchools(primary, secondary);

      expect(merged.field_a).toBe('value_a');
      expect(merged.field_b).toBe('value_b');
    });
  });

  describe('mergeDatasets', () => {
    it('should merge array of schools by UNITID', () => {
      const primary = [
        { id: '100654', name: 'School A', sat_average: null },
        { id: '100663', name: 'School B', sat_average: 1300 }
      ];

      const secondary = [
        { id: '100654', name: 'School A', sat_average: 1200 },
        { id: '100663', name: 'School B', sat_average: null },
        { id: '100690', name: 'School C', sat_average: 1100 }
      ];

      const merged = merger.mergeDatasets(primary, secondary);

      expect(merged).toHaveLength(3);

      // School A - merged
      expect(merged.find(s => s.id === '100654').sat_average).toBe(1200);

      // School B - kept primary
      expect(merged.find(s => s.id === '100663').sat_average).toBe(1300);

      // School C - from secondary only
      expect(merged.find(s => s.id === '100690').sat_average).toBe(1100);
    });

    it('should include schools only in primary', () => {
      const primary = [
        { id: '100654', name: 'School A' },
        { id: '100663', name: 'School B' }
      ];

      const secondary = [
        { id: '100654', name: 'School A' }
      ];

      const merged = merger.mergeDatasets(primary, secondary);

      expect(merged).toHaveLength(2);
      expect(merged.find(s => s.id === '100663')).toBeDefined();
    });

    it('should include schools only in secondary', () => {
      const primary = [
        { id: '100654', name: 'School A' }
      ];

      const secondary = [
        { id: '100654', name: 'School A' },
        { id: '100663', name: 'School B' }
      ];

      const merged = merger.mergeDatasets(primary, secondary);

      expect(merged).toHaveLength(2);
      expect(merged.find(s => s.id === '100663')).toBeDefined();
    });

    it('should handle empty primary array', () => {
      const primary = [];
      const secondary = [
        { id: '100654', name: 'School A' }
      ];

      const merged = merger.mergeDatasets(primary, secondary);

      expect(merged).toHaveLength(1);
      expect(merged[0].id).toBe('100654');
    });

    it('should handle empty secondary array', () => {
      const primary = [
        { id: '100654', name: 'School A' }
      ];
      const secondary = [];

      const merged = merger.mergeDatasets(primary, secondary);

      expect(merged).toHaveLength(1);
      expect(merged[0].id).toBe('100654');
    });
  });

  describe('calculateDataImprovement', () => {
    it('should calculate improvement statistics', () => {
      const before = [
        { id: '1', sat_average: null, acceptance_rate: 25 },
        { id: '2', sat_average: null, acceptance_rate: null }
      ];

      const after = [
        { id: '1', sat_average: 1200, acceptance_rate: 25 },
        { id: '2', sat_average: 1300, acceptance_rate: 30 }
      ];

      const stats = merger.calculateDataImprovement(before, after, [
        'sat_average',
        'acceptance_rate'
      ]);

      expect(stats.sat_average).toMatchObject({
        before_count: 0,
        after_count: 2,
        improvement: 2,
        before_pct: 0,
        after_pct: 100
      });

      expect(stats.acceptance_rate).toMatchObject({
        before_count: 1,
        after_count: 2,
        improvement: 1,
        before_pct: 50,
        after_pct: 100
      });
    });

    it('should handle no improvement case', () => {
      const before = [
        { id: '1', sat_average: 1200 }
      ];

      const after = [
        { id: '1', sat_average: 1200 }
      ];

      const stats = merger.calculateDataImprovement(before, after, ['sat_average']);

      expect(stats.sat_average.improvement).toBe(0);
    });
  });

  describe('getFieldCompleteness', () => {
    it('should calculate field completeness percentage', () => {
      const schools = [
        { id: '1', sat_average: 1200 },
        { id: '2', sat_average: null },
        { id: '3', sat_average: 1300 }
      ];

      const completeness = merger.getFieldCompleteness(schools, 'sat_average');

      expect(completeness).toMatchObject({
        count: 2,
        total: 3,
        percentage: 66.7
      });
    });

    it('should handle 100% completeness', () => {
      const schools = [
        { id: '1', name: 'A' },
        { id: '2', name: 'B' }
      ];

      const completeness = merger.getFieldCompleteness(schools, 'name');

      expect(completeness.percentage).toBe(100);
    });

    it('should handle 0% completeness', () => {
      const schools = [
        { id: '1', sat_average: null },
        { id: '2', sat_average: null }
      ];

      const completeness = merger.getFieldCompleteness(schools, 'sat_average');

      expect(completeness.percentage).toBe(0);
    });
  });

  describe('Integration Test', () => {
    it('should merge realistic College Scorecard data', () => {
      const merged2023 = [
        {
          id: '100654',
          name: 'Alabama A & M University',
          state: 'AL',
          acceptance_rate: 66.2,
          sat_average: 947,
          median_earnings_10yr: null,  // Missing in MERGED file
          tuition_in_state: 10024
        }
      ];

      const mostRecentCohorts = [
        {
          id: '100654',
          name: 'Alabama A & M University',
          state: 'AL',
          acceptance_rate: null,
          sat_average: null,
          median_earnings_10yr: 32000,  // Present in Most-Recent-Cohorts
          tuition_in_state: null
        }
      ];

      const merged = merger.mergeDatasets(merged2023, mostRecentCohorts);

      expect(merged).toHaveLength(1);
      expect(merged[0]).toMatchObject({
        id: '100654',
        name: 'Alabama A & M University',
        state: 'AL',
        acceptance_rate: 66.2,         // From MERGED (has data)
        sat_average: 947,                // From MERGED (has data)
        median_earnings_10yr: 32000,     // From Most-Recent-Cohorts (only source)
        tuition_in_state: 10024          // From MERGED (has data)
      });
    });
  });
});
