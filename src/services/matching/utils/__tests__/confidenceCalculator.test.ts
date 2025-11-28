/**
 * ============================================================================
 * ConfidenceCalculator - Test Suite (TDD)
 * ============================================================================
 *
 * Test-Driven Development: Tests written FIRST
 *
 * @module confidenceCalculator.test
 */

import { describe, it, expect } from 'vitest';
import { ConfidenceCalculator } from '../confidenceCalculator';
import type { School } from '../../../../components/school/types/School.types';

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

const EXCELLENT_SCHOOL: School = createMockSchool({
  name: 'Excellent Data University',
  sat_25th: 1300,
  sat_75th: 1450,
  gpa_25: 3.7,
  gpa_75: 3.9,
  acceptance_rate: 0.25,
  strengths: ['Engineering', 'Computer Science'],
  tuition_in_state: 12000,
  tuition_out_of_state: 35000,
  avg_net_price: 15000,
  average_net_price_by_income: { '48001-75000': 12000 } as any,
  four_year_graduation_rate: 0.85,
  retention_rate: 0.95,
  median_earnings_10_yrs: 80000,
  lastUpdated: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString() // 1 year ago
});

const INFERRED_SCHOOL: School = createMockSchool({
  name: 'Inferred Data University',
  sat_25th_inferred: 1100,
  inference_confidence: 68,
  strengths: ['Liberal Arts']
});

const POOR_SCHOOL: School = createMockSchool({
  name: 'Poor Data University'
  // Minimal data
});

// ============================================================================
// DESCRIBE: forAcademicData()
// ============================================================================

describe('ConfidenceCalculator.forAcademicData', () => {

  it('should return high confidence (90+) for schools with complete real data', () => {
    const confidence = ConfidenceCalculator.forAcademicData(EXCELLENT_SCHOOL);

    expect(confidence).toBeGreaterThanOrEqual(90);
    expect(confidence).toBeLessThanOrEqual(100);
  });

  it('should award 40 points for real SAT data', () => {
    const withSAT = createMockSchool({ sat_25th: 1200 });
    const withoutSAT = createMockSchool({});

    const confidenceWith = ConfidenceCalculator.forAcademicData(withSAT);
    const confidenceWithout = ConfidenceCalculator.forAcademicData(withoutSAT);

    expect(confidenceWith - confidenceWithout).toBeGreaterThanOrEqual(35); // ~40 points
  });

  it('should award 30 points for real GPA data', () => {
    const withGPA = createMockSchool({ gpa_25: 3.5 });
    const withoutGPA = createMockSchool({});

    const confidenceWith = ConfidenceCalculator.forAcademicData(withGPA);
    const confidenceWithout = ConfidenceCalculator.forAcademicData(withoutGPA);

    expect(confidenceWith - confidenceWithout).toBeGreaterThanOrEqual(25); // ~30 points
  });

  it('should award 20 points for acceptance rate', () => {
    const withAcceptance = createMockSchool({ acceptance_rate: 0.30 });
    const withoutAcceptance = createMockSchool({});

    const confidenceWith = ConfidenceCalculator.forAcademicData(withAcceptance);
    const confidenceWithout = ConfidenceCalculator.forAcademicData(withoutAcceptance);

    expect(confidenceWith - confidenceWithout).toBeGreaterThanOrEqual(18); // ~20 points
  });

  it('should give partial credit (25 pts) for inferred SAT data', () => {
    const inferred = createMockSchool({ sat_25th_inferred: 1100 });
    const confidence = ConfidenceCalculator.forAcademicData(inferred);

    expect(confidence).toBeGreaterThanOrEqual(20);
    expect(confidence).toBeLessThan(40); // Less than real data
  });

  it('should award bonus points (10) for recent data (<2 years)', () => {
    const recent = createMockSchool({
      sat_25th: 1200,
      lastUpdated: new Date().toISOString() // Today
    });
    const old = createMockSchool({
      sat_25th: 1200,
      lastUpdated: new Date(Date.now() - 3 * 365 * 24 * 60 * 60 * 1000).toISOString() // 3 years ago
    });

    const recentConfidence = ConfidenceCalculator.forAcademicData(recent);
    const oldConfidence = ConfidenceCalculator.forAcademicData(old);

    expect(recentConfidence).toBeGreaterThan(oldConfidence);
  });

  it('should return low confidence (<30) for schools with no data', () => {
    const confidence = ConfidenceCalculator.forAcademicData(POOR_SCHOOL);

    expect(confidence).toBeLessThan(30);
    expect(confidence).toBeGreaterThanOrEqual(0);
  });

  it('should cap confidence at 100', () => {
    const overloaded = createMockSchool({
      sat_25th: 1400,
      gpa_25: 3.8,
      acceptance_rate: 0.10,
      lastUpdated: new Date().toISOString()
    });

    const confidence = ConfidenceCalculator.forAcademicData(overloaded);

    expect(confidence).toBeLessThanOrEqual(100);
  });
});

// ============================================================================
// DESCRIBE: forProgramData()
// ============================================================================

describe('ConfidenceCalculator.forProgramData', () => {

  it('should return 95 confidence for real strengths field', () => {
    const school = createMockSchool({ strengths: ['Engineering'] });
    const confidence = ConfidenceCalculator.forProgramData(school, ['Engineering']);

    expect(confidence).toBe(95);
  });

  it('should return 90 confidence for programs JSONB field', () => {
    const school = createMockSchool({
      programs: { engineering: 0.25, computer: 0.15 } as any
    });
    const confidence = ConfidenceCalculator.forProgramData(school, ['Engineering']);

    expect(confidence).toBe(90);
  });

  it('should return high confidence (80-90) for well-known schools', () => {
    const mit = createMockSchool({ name: 'Massachusetts Institute of Technology' });
    const confidence = ConfidenceCalculator.forProgramData(mit, ['Engineering', 'Computer Science']);

    expect(confidence).toBeGreaterThanOrEqual(80);
  });

  it('should return medium confidence (60-80) for pattern-matched schools', () => {
    const tech = createMockSchool({ name: 'Georgia Institute of Technology' });
    const confidence = ConfidenceCalculator.forProgramData(tech, ['Engineering']);

    expect(confidence).toBeGreaterThan(60);
    expect(confidence).toBeLessThan(90);
  });

  it('should return low confidence (<50) for generic inference', () => {
    const generic = createMockSchool({ name: 'Unknown State University' });
    const confidence = ConfidenceCalculator.forProgramData(generic, ['Liberal Arts']);

    expect(confidence).toBeLessThan(50);
  });
});

// ============================================================================
// DESCRIBE: forFinancialData()
// ============================================================================

describe('ConfidenceCalculator.forFinancialData', () => {

  it('should return high confidence (95) for income-bracket pricing', () => {
    const school = createMockSchool({
      average_net_price_by_income: { '48001-75000': 12000 } as any
    });

    const confidence = ConfidenceCalculator.forFinancialData(school);

    expect(confidence).toBe(95);
  });

  it('should return 85 confidence for avg_net_price', () => {
    const school = createMockSchool({ avg_net_price: 18000 });
    const confidence = ConfidenceCalculator.forFinancialData(school);

    expect(confidence).toBe(85);
  });

  it('should return 70 confidence for tuition data only', () => {
    const school = createMockSchool({
      tuition_in_state: 12000,
      tuition_out_of_state: 35000
    });

    const confidence = ConfidenceCalculator.forFinancialData(school);

    expect(confidence).toBe(70);
  });

  it('should return low confidence for minimal financial data', () => {
    const confidence = ConfidenceCalculator.forFinancialData(POOR_SCHOOL);

    expect(confidence).toBeLessThan(70);
  });

  it('should award bonus points for room & board data', () => {
    const withRoomBoard = createMockSchool({
      tuition_in_state: 12000,
      room_and_board: 10000
    } as any);
    const withoutRoomBoard = createMockSchool({
      tuition_in_state: 12000
    });

    const confidenceWith = ConfidenceCalculator.forFinancialData(withRoomBoard);
    const confidenceWithout = ConfidenceCalculator.forFinancialData(withoutRoomBoard);

    expect(confidenceWith).toBeGreaterThan(confidenceWithout);
  });
});

// ============================================================================
// DESCRIBE: getOverallConfidence()
// ============================================================================

describe('ConfidenceCalculator.getOverallConfidence', () => {

  it('should return high confidence (80+) for excellent schools', () => {
    const confidence = ConfidenceCalculator.getOverallConfidence(EXCELLENT_SCHOOL, {
      academic: 0.4,
      program: 0.3,
      financial: 0.2,
      outcomes: 0.1
    });

    expect(confidence).toBeGreaterThan(80);
  });

  it('should return low confidence (<40) for poor data schools', () => {
    const confidence = ConfidenceCalculator.getOverallConfidence(POOR_SCHOOL, {
      academic: 0.4,
      program: 0.3,
      financial: 0.2,
      outcomes: 0.1
    });

    expect(confidence).toBeLessThan(40);
  });

  it('should apply custom dimension weights correctly', () => {
    // School with great academic, poor program data
    const academicFocus = createMockSchool({
      sat_25th: 1400,
      gpa_25: 3.8
      // No programs
    });

    const heavyAcademic = ConfidenceCalculator.getOverallConfidence(academicFocus, {
      academic: 0.9,
      program: 0.1
    });

    const heavyProgram = ConfidenceCalculator.getOverallConfidence(academicFocus, {
      academic: 0.1,
      program: 0.9
    });

    expect(heavyAcademic).toBeGreaterThan(heavyProgram);
  });

  it('should handle default weights if not provided', () => {
    const confidence = ConfidenceCalculator.getOverallConfidence(EXCELLENT_SCHOOL);

    expect(confidence).toBeGreaterThan(0);
    expect(confidence).toBeLessThanOrEqual(100);
  });
});

// ============================================================================
// DESCRIBE: getConfidenceBadge()
// ============================================================================

describe('ConfidenceCalculator.getConfidenceBadge', () => {

  it('should return "high" badge for confidence >= 80', () => {
    const badge = ConfidenceCalculator.getConfidenceBadge(85);

    expect(badge.level).toBe('high');
    expect(badge.color).toBe('green');
    expect(badge.text).toContain('High');
  });

  it('should return "medium" badge for confidence 50-79', () => {
    const badge = ConfidenceCalculator.getConfidenceBadge(65);

    expect(badge.level).toBe('medium');
    expect(badge.color).toBe('yellow');
    expect(badge.text).toContain('Medium');
  });

  it('should return "low" badge for confidence 30-49', () => {
    const badge = ConfidenceCalculator.getConfidenceBadge(40);

    expect(badge.level).toBe('low');
    expect(badge.color).toBe('orange');
    expect(badge.text).toContain('Limited');
  });

  it('should return "very-low" badge for confidence < 30', () => {
    const badge = ConfidenceCalculator.getConfidenceBadge(20);

    expect(badge.level).toBe('very-low');
    expect(badge.color).toBe('red');
    expect(badge.text).toContain('Very Limited');
  });

  it('should provide helpful tooltips for all badge levels', () => {
    const badges = [85, 65, 40, 20].map(c => ConfidenceCalculator.getConfidenceBadge(c));

    badges.forEach(badge => {
      expect(badge.tooltip).toBeDefined();
      expect(badge.tooltip.length).toBeGreaterThan(10);
    });
  });
});
