/**
 * ============================================================================
 * SmartDataAggregator - Test Suite (TDD)
 * ============================================================================
 *
 * Test-Driven Development approach:
 * 1. Write tests FIRST (RED phase)
 * 2. Implement to pass tests (GREEN phase)
 * 3. Refactor for quality (REFACTOR phase)
 *
 * @module SmartDataAggregator.test
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { SmartDataAggregator } from '../SmartDataAggregator';
import type { School } from '../../../components/school/types/School.types';

// ============================================================================
// TEST DATA FIXTURES
// ============================================================================

const createMockSchool = (overrides: Partial<School> = {}): School => ({
  id: 'test-id',
  name: 'Test University',
  location: 'Test City, CA',
  state: 'CA',
  type: 'Public',
  website: 'https://test.edu',
  ...overrides
} as School);

const REAL_DATA_SCHOOL: School = createMockSchool({
  name: 'Real Data University',
  sat_25th: 1200,
  sat_75th: 1400,
  gpa_25: 3.5,
  gpa_75: 3.9,
  acceptance_rate: 0.30,
  strengths: ['Engineering', 'Computer Science'],
  tuition_in_state: 15000,
  tuition_out_of_state: 35000,
  avg_net_price: 18000
});

const INFERRED_DATA_SCHOOL: School = createMockSchool({
  name: 'Inferred Data University',
  sat_25th_inferred: 1100,
  sat_75th_inferred: 1300,
  gpa_25_inferred: 3.3,
  gpa_75_inferred: 3.7,
  inference_confidence: 68,
  acceptance_rate: 0.45
});

const NO_DATA_SCHOOL: School = createMockSchool({
  name: 'No Data University',
  // No academic data, no programs, minimal info
});

const SEMINARY_SCHOOL: School = createMockSchool({
  name: 'Holy Apostles College and Seminary',
  religious_affiliation: 'Catholic'
});

const MIT_SCHOOL: School = createMockSchool({
  name: 'Massachusetts Institute of Technology',
  sat_25th: 1500,
  sat_75th: 1570,
  gpa_25: 3.9,
  gpa_75: 4.0,
  acceptance_rate: 0.04,
  strengths: ['Engineering', 'Computer Science', 'Physics']
});

// ============================================================================
// DESCRIBE: getAcademicData()
// ============================================================================

describe('SmartDataAggregator.getAcademicData', () => {

  describe('Priority 1: Real Data', () => {
    it('should return real data with 95% confidence when all fields available', () => {
      const result = SmartDataAggregator.getAcademicData(REAL_DATA_SCHOOL);

      expect(result.sat25).toBe(1200);
      expect(result.sat75).toBe(1400);
      expect(result.gpa25).toBe(3.5);
      expect(result.gpa75).toBe(3.9);
      expect(result.acceptanceRate).toBe(0.30);
      expect(result.confidence).toBe(95);
      expect(result.source).toBe('real');
      expect(result.sourceDetails).toContain('Official');
    });

    it('should handle sat25 field name variant', () => {
      const school = createMockSchool({ sat25: 1250, sat75: 1450 });
      const result = SmartDataAggregator.getAcademicData(school);

      expect(result.sat25).toBe(1250);
      expect(result.source).toBe('real');
    });

    it('should handle satLower field name variant', () => {
      const school = createMockSchool({ satLower: 1150 } as any);
      const result = SmartDataAggregator.getAcademicData(school);

      expect(result.sat25).toBe(1150);
      expect(result.source).toBe('real');
    });

    it('should handle gpa25 vs gpa_25 field variants', () => {
      const school1 = createMockSchool({ gpa25: 3.6 });
      const school2 = createMockSchool({ gpa_25: 3.6 });

      expect(SmartDataAggregator.getAcademicData(school1).gpa25).toBe(3.6);
      expect(SmartDataAggregator.getAcademicData(school2).gpa25).toBe(3.6);
    });

    it('should handle acceptanceRate percentage vs decimal', () => {
      const schoolDecimal = createMockSchool({ acceptance_rate: 0.30 });
      const schoolPercent = createMockSchool({ acceptanceRate: 30 });

      const result1 = SmartDataAggregator.getAcademicData(schoolDecimal);
      const result2 = SmartDataAggregator.getAcademicData(schoolPercent);

      expect(result1.acceptanceRate).toBeDefined();
      expect(result2.acceptanceRate).toBeDefined();
    });
  });

  describe('Priority 2: Inferred Data', () => {
    it('should return inferred data with confidence from inference_confidence field', () => {
      const result = SmartDataAggregator.getAcademicData(INFERRED_DATA_SCHOOL);

      expect(result.sat25).toBe(1100);
      expect(result.sat75).toBe(1300);
      expect(result.gpa25).toBe(3.3);
      expect(result.gpa75).toBe(3.7);
      expect(result.confidence).toBe(68);
      expect(result.source).toBe('inferred');
      expect(result.sourceDetails).toContain('similar schools');
    });

    it('should default to 70% confidence if inference_confidence missing', () => {
      const school = createMockSchool({
        sat_25th_inferred: 1050,
        // Missing inference_confidence field
      });
      const result = SmartDataAggregator.getAcademicData(school);

      expect(result.confidence).toBe(70);
      expect(result.source).toBe('inferred');
    });

    it('should prefer real data over inferred data', () => {
      const school = createMockSchool({
        sat_25th: 1300, // Real
        sat_25th_inferred: 1100, // Inferred
      });
      const result = SmartDataAggregator.getAcademicData(school);

      expect(result.sat25).toBe(1300); // Should use real
      expect(result.source).toBe('real');
    });
  });

  describe('Priority 3: National Benchmarks', () => {
    it('should use seminary benchmark for seminary schools', () => {
      const result = SmartDataAggregator.getAcademicData(SEMINARY_SCHOOL);

      expect(result.sat25).toBe(1000); // Seminary benchmark
      expect(result.sat75).toBe(1200);
      expect(result.gpa25).toBe(2.8);
      expect(result.gpa75).toBe(3.5);
      expect(result.confidence).toBe(35);
      expect(result.source).toBe('benchmark');
      expect(result.sourceDetails).toContain('seminary');
    });

    it('should use default benchmark for unknown schools', () => {
      const result = SmartDataAggregator.getAcademicData(NO_DATA_SCHOOL);

      expect(result.sat25).toBeDefined();
      expect(result.sat25).toBeGreaterThan(0);
      expect(result.confidence).toBeLessThanOrEqual(35);
      expect(result.source).toBe('benchmark');
    });
  });

  describe('Edge Cases', () => {
    it('should handle null school gracefully', () => {
      const result = SmartDataAggregator.getAcademicData(null as any);

      expect(result.confidence).toBeDefined();
      expect(result.source).toBe('benchmark');
    });

    it('should handle empty school object', () => {
      const result = SmartDataAggregator.getAcademicData({} as School);

      expect(result.sat25).toBeDefined();
      expect(result.source).toBe('benchmark');
    });

    it('should handle partial data (only SAT, no GPA)', () => {
      const school = createMockSchool({ sat_25th: 1200, sat_75th: 1400 });
      const result = SmartDataAggregator.getAcademicData(school);

      expect(result.sat25).toBe(1200);
      expect(result.gpa25).toBeNull();
      expect(result.source).toBe('real'); // Has some real data
    });
  });
});

// ============================================================================
// DESCRIBE: getProgramData()
// ============================================================================

describe('SmartDataAggregator.getProgramData', () => {

  describe('Priority 1: Real Data (strengths field)', () => {
    it('should return real strengths with 95% confidence', () => {
      const result = SmartDataAggregator.getProgramData(REAL_DATA_SCHOOL);

      expect(result.programs).toEqual(['Engineering', 'Computer Science']);
      expect(result.confidence).toBe(95);
      expect(result.source).toBe('real');
      expect(result.inferenceMethod).toBeUndefined();
    });

    it('should handle empty strengths array', () => {
      const school = createMockSchool({ strengths: [] });
      const result = SmartDataAggregator.getProgramData(school);

      // Should fallback to inference since array is empty
      expect(result.source).toBe('inferred');
      expect(result.programs.length).toBeGreaterThan(0);
    });

    it('should handle programs JSONB field as fallback', () => {
      const school = createMockSchool({
        programs: { computer: 0.15, engineering: 0.25, business: 0.20 }
      } as any);
      const result = SmartDataAggregator.getProgramData(school);

      expect(result.confidence).toBeGreaterThan(80);
      expect(result.source).toBe('real');
      expect(result.programs.length).toBeGreaterThan(0);
    });
  });

  describe('Priority 2: Name-Based Inference', () => {
    it('should infer programs for MIT with high confidence', () => {
      const school = createMockSchool({ name: 'Massachusetts Institute of Technology' });
      const result = SmartDataAggregator.getProgramData(school);

      expect(result.programs).toContain('Engineering');
      expect(result.programs).toContain('Computer Science');
      expect(result.confidence).toBeGreaterThan(80); // High confidence for MIT
      expect(result.source).toBe('inferred');
      expect(result.inferenceMethod).toBe('name-pattern');
    });

    it('should infer Theology programs for seminary schools', () => {
      const result = SmartDataAggregator.getProgramData(SEMINARY_SCHOOL);

      expect(result.programs).toContain('Theology');
      expect(result.confidence).toBeGreaterThan(70);
      expect(result.source).toBe('inferred');
    });

    it('should infer programs for "Institute of Technology" pattern', () => {
      const school = createMockSchool({ name: 'Georgia Institute of Technology' });
      const result = SmartDataAggregator.getProgramData(school);

      expect(result.programs).toContain('Engineering');
      expect(result.source).toBe('inferred');
    });

    it('should infer programs for "Conservatory" pattern (music schools)', () => {
      const school = createMockSchool({ name: 'New England Conservatory' });
      const result = SmartDataAggregator.getProgramData(school);

      expect(result.programs).toContain('Music');
      expect(result.source).toBe('inferred');
    });

    it('should infer programs for art schools', () => {
      const school = createMockSchool({ name: 'School of the Art Institute of Chicago' });
      const result = SmartDataAggregator.getProgramData(school);

      expect(result.programs.some(p => p.toLowerCase().includes('art'))).toBe(true);
      expect(result.source).toBe('inferred');
    });
  });

  describe('Priority 3: Generic Fallback', () => {
    it('should provide generic programs for unknown schools with low confidence', () => {
      const result = SmartDataAggregator.getProgramData(NO_DATA_SCHOOL);

      expect(result.programs.length).toBeGreaterThan(0);
      expect(result.programs).toContain('Liberal Arts');
      expect(result.confidence).toBeLessThan(50);
      expect(result.source).toBe('inferred');
    });
  });

  describe('Edge Cases', () => {
    it('should handle null school', () => {
      const result = SmartDataAggregator.getProgramData(null as any);

      expect(result.programs.length).toBeGreaterThan(0);
      expect(result.source).toBe('inferred');
    });

    it('should handle school with no name', () => {
      const school = createMockSchool({ name: '' });
      const result = SmartDataAggregator.getProgramData(school);

      expect(result.programs).toContain('Liberal Arts');
      expect(result.confidence).toBeLessThan(50);
    });

    it('should always return non-empty programs array (never undefined)', () => {
      const schools = [REAL_DATA_SCHOOL, NO_DATA_SCHOOL, SEMINARY_SCHOOL];

      schools.forEach(school => {
        const result = SmartDataAggregator.getProgramData(school);
        expect(result.programs).toBeDefined();
        expect(Array.isArray(result.programs)).toBe(true);
        expect(result.programs.length).toBeGreaterThan(0);
      });
    });
  });
});

// ============================================================================
// DESCRIBE: getFinancialData()
// ============================================================================

describe('SmartDataAggregator.getFinancialData', () => {

  it('should return income-bracket pricing with highest confidence', () => {
    const school = createMockSchool({
      average_net_price_by_income: {
        '0-30000': 5000,
        '30001-48000': 8000,
        '48001-75000': 12000,
        '75001-110000': 18000,
        '110001-plus': 25000
      }
    } as any);

    const result = SmartDataAggregator.getFinancialData(school, 60000, 'CA');

    expect(result.netPrice).toBe(12000); // 48-75k bracket
    expect(result.confidence).toBe(95);
    expect(result.source).toBe('real');
  });

  it('should fallback to avg_net_price if no bracket data', () => {
    const result = SmartDataAggregator.getFinancialData(REAL_DATA_SCHOOL, 60000, 'CA');

    expect(result.netPrice).toBe(18000); // avg_net_price
    expect(result.confidence).toBeGreaterThan(70);
  });

  it('should handle in-state vs out-of-state tuition', () => {
    const result = SmartDataAggregator.getFinancialData(REAL_DATA_SCHOOL, undefined, 'CA');

    expect(result.tuitionInState).toBe(15000);
    expect(result.tuitionOutState).toBe(35000);
    expect(result.isResidencyAware).toBe(true);
  });

  it('should return 0 netPrice for schools with no financial data', () => {
    const result = SmartDataAggregator.getFinancialData(NO_DATA_SCHOOL);

    expect(result.netPrice).toBeGreaterThanOrEqual(0);
    expect(result.confidence).toBeDefined();
  });
});

// ============================================================================
// DESCRIBE: getOutcomesData()
// ============================================================================

describe('SmartDataAggregator.getOutcomesData', () => {

  it('should return real outcomes data with high confidence', () => {
    const school = createMockSchool({
      four_year_graduation_rate: 0.85,
      retention_rate: 0.95,
      median_earnings_10_yrs: 75000
    });

    const result = SmartDataAggregator.getOutcomesData(school);

    expect(result.graduationRate).toBe(0.85);
    expect(result.retentionRate).toBe(0.95);
    expect(result.medianEarnings).toBe(75000);
    expect(result.confidence).toBeGreaterThan(70);
    expect(result.source).toBe('real');
  });

  it('should try median_earnings fields in priority order (10yr > 8yr > 6yr)', () => {
    const school = createMockSchool({
      median_earnings_6_yrs: 50000,
      median_earnings_10_yrs: 80000
    });

    const result = SmartDataAggregator.getOutcomesData(school);

    expect(result.medianEarnings).toBe(80000); // Should prefer 10-year
  });

  it('should return null for missing outcomes data', () => {
    const result = SmartDataAggregator.getOutcomesData(NO_DATA_SCHOOL);

    expect(result.graduationRate).toBeNull();
    expect(result.retentionRate).toBeNull();
    expect(result.medianEarnings).toBeNull();
    expect(result.confidence).toBeLessThan(50);
  });
});

// ============================================================================
// DESCRIBE: getOverallConfidence()
// ============================================================================

describe('SmartDataAggregator.getOverallConfidence', () => {

  it('should calculate weighted average confidence across all dimensions', () => {
    const confidence = SmartDataAggregator.getOverallConfidence(REAL_DATA_SCHOOL);

    expect(confidence).toBeGreaterThan(70); // Has good data
    expect(confidence).toBeLessThanOrEqual(100);
  });

  it('should return lower confidence for schools with no data', () => {
    const confidence = SmartDataAggregator.getOverallConfidence(NO_DATA_SCHOOL);

    expect(confidence).toBeLessThan(50); // Poor data quality
    expect(confidence).toBeGreaterThan(0);
  });

  it('should apply custom dimension weights', () => {
    const confidence = SmartDataAggregator.getOverallConfidence(
      MIT_SCHOOL,
      ['academic', 'program']
    );

    expect(confidence).toBeGreaterThan(85); // MIT has excellent academic + program data
  });

  it('should handle empty dimensions array', () => {
    const confidence = SmartDataAggregator.getOverallConfidence(REAL_DATA_SCHOOL, []);

    expect(confidence).toBe(0); // No dimensions = 0 confidence
  });
});

// ============================================================================
// INTEGRATION TESTS
// ============================================================================

describe('SmartDataAggregator - Integration', () => {

  it('should ensure 100% school coverage (no school returns undefined)', () => {
    const testSchools = [
      REAL_DATA_SCHOOL,
      INFERRED_DATA_SCHOOL,
      NO_DATA_SCHOOL,
      SEMINARY_SCHOOL,
      MIT_SCHOOL
    ];

    testSchools.forEach(school => {
      const academic = SmartDataAggregator.getAcademicData(school);
      const programs = SmartDataAggregator.getProgramData(school);
      const financial = SmartDataAggregator.getFinancialData(school);
      const outcomes = SmartDataAggregator.getOutcomesData(school);

      // All should return data (never undefined)
      expect(academic).toBeDefined();
      expect(programs).toBeDefined();
      expect(financial).toBeDefined();
      expect(outcomes).toBeDefined();

      // All should have confidence scores
      expect(academic.confidence).toBeGreaterThan(0);
      expect(programs.confidence).toBeGreaterThan(0);
      expect(financial.confidence).toBeGreaterThan(0);
      expect(outcomes.confidence).toBeGreaterThanOrEqual(0);

      // Programs should always be non-empty
      expect(programs.programs.length).toBeGreaterThan(0);
    });
  });

  it('should maintain data source transparency across all methods', () => {
    const academic = SmartDataAggregator.getAcademicData(REAL_DATA_SCHOOL);
    const programs = SmartDataAggregator.getProgramData(REAL_DATA_SCHOOL);

    expect(academic.source).toBeDefined();
    expect(academic.sourceDetails).toBeDefined();
    expect(programs.source).toBeDefined();

    expect(['real', 'inferred', 'benchmark', 'default']).toContain(academic.source);
    expect(['real', 'inferred', 'benchmark', 'default']).toContain(programs.source);
  });
});
