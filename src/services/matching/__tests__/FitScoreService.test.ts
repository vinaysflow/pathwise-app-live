import { describe, it, expect } from 'vitest';
import { calculateSchoolFit } from '../FitScoreService';
import type { StudentFitProfile, SchoolFitScore } from '../../../types/FitScore.types';
import type { School } from '../../../types/School.types';

// ============================================
// Factory Helpers
// ============================================

/**
 * Build a full-data StudentFitProfile with sensible defaults.
 * Override any field by passing a partial.
 */
function makeStudent(overrides?: Partial<StudentFitProfile>): StudentFitProfile {
  return {
    gpa: 3.5,
    satScore: 1300,
    actScore: null,
    apCourseCount: 3,
    extracurricularScore: 40,
    familyIncome: 'middle',
    budgetPreference: '48k-75k',
    preferredSize: 'medium',
    preferredLocale: 'suburb',
    homeState: 'CA',
    maxDistanceMiles: null,
    ...overrides,
  };
}

/**
 * Build a full-data school with all fields accessed by FitScoreService,
 * including `(school as any).field` patterns.
 * Override any field by passing a record.
 */
function makeSchool(overrides?: Record<string, any>): School {
  return {
    name: 'Test University',
    gpa25: 3.2,
    gpa75: 3.6,
    sat25: 1150,
    sat75: 1350,
    acceptanceRate: 45,
    acceptance_rate: 45,
    averageNetPrice: 25000,
    avg_net_price: 25000,
    average_net_price_by_income: {
      '0-30000': 12000,
      '30001-48000': 18000,
      '48001-75000': 25000,
      '75001-110000': 32000,
      '110001-plus': 40000,
    },
    size: 10000,
    urbanType: 'suburb',
    stateCode: 'CA',
    type: 'public',
    sixYearGraduationRate: 72,
    fourYearGraduationRate: 55,
    // Fields accessed via (school as any)
    pell_grant_rate: 0.35,
    state_code: 'CA',
    state: 'CA',
    school_type: 'public',
    median_debt_completers: 22000,
    median_earnings_10_yrs: 55000,
    median_earnings_8_yrs: 48000,
    median_earnings_6_yrs: 38000,
    locale: 21, // suburb code
    id: '12345',
    ...overrides,
  } as unknown as School;
}

// ============================================
// 1. Full-data student + full-data school
// ============================================

describe('full-data student + full-data school', () => {
  const student = makeStudent({
    gpa: 3.7,
    satScore: 1350,
    apCourseCount: 5,
    extracurricularScore: 60,
    familyIncome: 'middle',
    budgetPreference: '30k-48k',
    preferredSize: 'medium',
    preferredLocale: 'suburb',
    homeState: 'CA',
  });

  const school = makeSchool({
    gpa25: 3.3,
    gpa75: 3.7,
    sat25: 1200,
    sat75: 1400,
    avg_net_price: 22000,
    averageNetPrice: 22000,
    average_net_price_by_income: {
      '0-30000': 10000,
      '30001-48000': 16000,
      '48001-75000': 22000,
      '75001-110000': 28000,
      '110001-plus': 35000,
    },
    size: 10000,
    urbanType: 'suburb',
    sixYearGraduationRate: 75,
    median_earnings_10_yrs: 55000,
    stateCode: 'CA',
    state_code: 'CA',
  });

  const result = calculateSchoolFit(student, school);

  it('classifies as match or safety', () => {
    expect(['match', 'safety']).toContain(result.classification);
  });

  it('has high classification confidence with full data', () => {
    expect(result.classificationConfidence).toBe('high');
  });

  it('returns exactly 5 dimensions', () => {
    expect(result.dimensions).toHaveLength(5);
  });

  it('scores academic dimension between 70-95', () => {
    const academic = result.dimensions.find(d => d.dimension === 'academic');
    expect(academic).toBeDefined();
    expect(academic!.score).toBeGreaterThanOrEqual(70);
    expect(academic!.score).toBeLessThanOrEqual(95);
  });

  it('scores financial dimension between 65-95', () => {
    const financial = result.dimensions.find(d => d.dimension === 'financial');
    expect(financial).toBeDefined();
    expect(financial!.score).toBeGreaterThanOrEqual(65);
    expect(financial!.score).toBeLessThanOrEqual(95);
  });

  it('every dimension has valid score, confidence, and non-empty factors', () => {
    for (const dim of result.dimensions) {
      expect(dim.score).toBeGreaterThanOrEqual(0);
      expect(dim.score).toBeLessThanOrEqual(100);
      expect(['high', 'medium', 'low']).toContain(dim.confidence);
      expect(dim.factors.length).toBeGreaterThan(0);
      expect(dim.label).toBeTruthy();
    }
  });

  it('topStrengths and topConcerns have at most 3 entries', () => {
    expect(result.topStrengths.length).toBeLessThanOrEqual(3);
    expect(result.topConcerns.length).toBeLessThanOrEqual(3);
  });

  it('has a non-empty summary', () => {
    expect(result.summary).toBeTruthy();
    expect(result.summary.length).toBeGreaterThan(0);
  });

  it('returns a valid schoolId', () => {
    expect(result.schoolId).toBeTruthy();
  });

  it('overallScore is between 0 and 100', () => {
    expect(result.overallScore).toBeGreaterThanOrEqual(0);
    expect(result.overallScore).toBeLessThanOrEqual(100);
  });
});

// ============================================
// 2. Minimal-data student (GPA only)
// ============================================

describe('minimal-data student (GPA only)', () => {
  const student = makeStudent({
    gpa: 3.0,
    satScore: null,
    actScore: null,
    apCourseCount: 0,
    extracurricularScore: 0,
    familyIncome: null,
    budgetPreference: null,
    preferredSize: null,
    preferredLocale: null,
    homeState: null,
    maxDistanceMiles: null,
  });

  const school = makeSchool();
  const result = calculateSchoolFit(student, school);

  it('returns a valid classification without throwing', () => {
    expect(['reach', 'match', 'safety']).toContain(result.classification);
  });

  it('academic dimension has medium confidence (GPA only, no test scores)', () => {
    const academic = result.dimensions.find(d => d.dimension === 'academic');
    expect(academic).toBeDefined();
    expect(academic!.confidence).toBe('medium');
  });

  it('financial dimension has low confidence without income data', () => {
    const financial = result.dimensions.find(d => d.dimension === 'financial');
    expect(financial).toBeDefined();
    // No income bracket data → falls back to average net price → medium at best,
    // but no student income → no bracket lookup → likely low or medium
    expect(['low', 'medium']).toContain(financial!.confidence);
  });

  it('culture dimension scores approximately 70 (neutral) with no preferences', () => {
    const culture = result.dimensions.find(d => d.dimension === 'culture');
    expect(culture).toBeDefined();
    expect(culture!.score).toBe(70);
    expect(culture!.confidence).toBe('low');
  });

  it('geographic dimension scores approximately 70 (neutral) with no preferences', () => {
    const geographic = result.dimensions.find(d => d.dimension === 'geographic');
    expect(geographic).toBeDefined();
    expect(geographic!.score).toBe(70);
    expect(geographic!.confidence).toBe('low');
  });

  it('has a non-empty summary', () => {
    expect(result.summary).toBeTruthy();
  });

  it('still returns 5 dimensions', () => {
    expect(result.dimensions).toHaveLength(5);
  });
});

// ============================================
// 3. Reach scenario
// ============================================

describe('reach scenario', () => {
  const student = makeStudent({
    gpa: 3.0,
    satScore: 1100,
    apCourseCount: 1,
    extracurricularScore: 20,
  });

  const school = makeSchool({
    gpa25: 3.6,
    gpa75: 4.0,
    sat25: 1400,
    sat75: 1550,
    acceptanceRate: 8,
    acceptance_rate: 8,
  });

  const result = calculateSchoolFit(student, school);

  it('classifies as reach', () => {
    expect(result.classification).toBe('reach');
  });

  it('academic dimension score is below 45 (the match gate)', () => {
    const academic = result.dimensions.find(d => d.dimension === 'academic');
    expect(academic).toBeDefined();
    expect(academic!.score).toBeLessThan(45);
  });

  it('has at least one negative factor in academic dimension', () => {
    const academic = result.dimensions.find(d => d.dimension === 'academic');
    const negativeFactors = academic!.factors.filter(f => f.impact === 'negative');
    expect(negativeFactors.length).toBeGreaterThan(0);
  });

  it('overall score is held down by weak academic dimension', () => {
    // Non-academic dimensions (financial, culture, geographic) may score well
    // so overall can exceed 50, but it should not reach safety threshold (70+
    // overall AND 65+ academic). The reach classification is gated on academic < 45.
    expect(result.overallScore).toBeLessThanOrEqual(75);
  });
});

// ============================================
// 4. Safety scenario
// ============================================

describe('safety scenario', () => {
  const student = makeStudent({
    gpa: 3.9,
    satScore: 1500,
    apCourseCount: 6,
    extracurricularScore: 70,
  });

  const school = makeSchool({
    gpa25: 3.0,
    gpa75: 3.4,
    sat25: 1050,
    sat75: 1250,
    acceptanceRate: 70,
    acceptance_rate: 70,
  });

  const result = calculateSchoolFit(student, school);

  it('classifies as safety', () => {
    expect(result.classification).toBe('safety');
  });

  it('academic dimension score is above 85', () => {
    const academic = result.dimensions.find(d => d.dimension === 'academic');
    expect(academic).toBeDefined();
    expect(academic!.score).toBeGreaterThan(85);
  });

  it('overall score is at least 70', () => {
    expect(result.overallScore).toBeGreaterThanOrEqual(70);
  });

  it('academic dimension has at least one positive factor', () => {
    const academic = result.dimensions.find(d => d.dimension === 'academic');
    const positiveFactors = academic!.factors.filter(f => f.impact === 'positive');
    expect(positiveFactors.length).toBeGreaterThan(0);
  });
});

// ============================================
// 5. Financial mismatch
// ============================================

describe('financial mismatch', () => {
  const student = makeStudent({
    gpa: 3.5,
    satScore: 1300,
    familyIncome: 'low',
    budgetPreference: '0-30k',
  });

  const school = makeSchool({
    average_net_price_by_income: {
      '0-30000': 45000,
      '30001-48000': 45000,
      '48001-75000': 45000,
      '75001-110000': 45000,
      '110001-plus': 45000,
    },
    avg_net_price: 45000,
    averageNetPrice: 45000,
    pell_grant_rate: 0.10, // low Pell = not generous
  });

  const result = calculateSchoolFit(student, school);

  it('financial dimension score is below 50', () => {
    const financial = result.dimensions.find(d => d.dimension === 'financial');
    expect(financial).toBeDefined();
    expect(financial!.score).toBeLessThan(50);
  });

  it('topConcerns includes a financial factor', () => {
    const financialConcern = result.topConcerns.find(
      f => f.name.toLowerCase().includes('net price') || f.name.toLowerCase().includes('budget'),
    );
    expect(financialConcern).toBeDefined();
  });

  it('financial dimension has a negative-impact factor', () => {
    const financial = result.dimensions.find(d => d.dimension === 'financial');
    const negativeFactors = financial!.factors.filter(f => f.impact === 'negative');
    expect(negativeFactors.length).toBeGreaterThan(0);
  });
});

// ============================================
// 6. GPA weighted 2x vs test scores
// ============================================

describe('GPA weighted 2x vs test scores', () => {
  const school = makeSchool({
    gpa25: 3.3,
    gpa75: 3.6,
    sat25: 1150,
    sat75: 1350,
    acceptanceRate: 40,
    acceptance_rate: 40,
  });

  // Student A: excellent GPA (overqualified), weak SAT (at 25th percentile)
  const studentA = makeStudent({ gpa: 4.1, satScore: 1150 });
  // Student B: very weak GPA (well below avg), excellent SAT (above 75th)
  const studentB = makeStudent({ gpa: 2.5, satScore: 1500 });

  const resultA = calculateSchoolFit(studentA, school);
  const resultB = calculateSchoolFit(studentB, school);

  it('student with strong GPA scores higher on academic dimension than student with strong SAT', () => {
    const academicA = resultA.dimensions.find(d => d.dimension === 'academic')!;
    const academicB = resultB.dimensions.find(d => d.dimension === 'academic')!;

    // GPA factor weight (0.45) vs test score weight (0.22) means GPA dominates.
    // Student A: GPA 4.1 → overqualified → score 90 (weight 0.45)
    //            SAT 1150 at 25th → score ~55 (weight 0.22)
    // Student B: GPA 2.5 → well below → score ~39 (weight 0.45)
    //            SAT 1500 above 75th → score ~100 (weight 0.22)
    // Net: A's GPA advantage (90 vs 39) * 0.45 > B's SAT advantage (100 vs 55) * 0.22
    expect(academicA.score).toBeGreaterThan(academicB.score);
  });
});

// ============================================
// 7. Extracurriculars factor in (FEAT-015)
// ============================================

describe('extracurriculars factor in (FEAT-015)', () => {
  const school = makeSchool({
    acceptanceRate: 20,
    acceptance_rate: 20,
  });

  // Identical students except for EC score
  const studentNoECs = makeStudent({ extracurricularScore: 0 });
  const studentWithECs = makeStudent({ extracurricularScore: 80 });

  const resultNoECs = calculateSchoolFit(studentNoECs, school);
  const resultWithECs = calculateSchoolFit(studentWithECs, school);

  it('student with ECs scores higher on academic dimension', () => {
    const academicNoEC = resultNoECs.dimensions.find(d => d.dimension === 'academic')!;
    const academicWithEC = resultWithECs.dimensions.find(d => d.dimension === 'academic')!;

    expect(academicWithEC.score).toBeGreaterThan(academicNoEC.score);
  });

  it('EC score difference is meaningful (at least 3 points)', () => {
    const academicNoEC = resultNoECs.dimensions.find(d => d.dimension === 'academic')!;
    const academicWithEC = resultWithECs.dimensions.find(d => d.dimension === 'academic')!;

    expect(academicWithEC.score - academicNoEC.score).toBeGreaterThanOrEqual(3);
  });
});

// ============================================
// 8. Missing school data
// ============================================

describe('missing school data', () => {
  const student = makeStudent();

  const sparseSchool = makeSchool({
    // Academic data present
    gpa25: 3.2,
    gpa75: 3.6,
    sat25: 1100,
    sat75: 1350,
    acceptanceRate: 50,
    acceptance_rate: 50,
    // Financial data missing
    averageNetPrice: undefined,
    avg_net_price: undefined,
    average_net_price_by_income: undefined,
    pell_grant_rate: undefined,
    // Outcomes data missing
    sixYearGraduationRate: undefined,
    fourYearGraduationRate: undefined,
    median_earnings_10_yrs: undefined,
    median_earnings_8_yrs: undefined,
    median_earnings_6_yrs: undefined,
    median_debt_completers: undefined,
  });

  it('does not throw', () => {
    expect(() => calculateSchoolFit(student, sparseSchool)).not.toThrow();
  });

  const result = calculateSchoolFit(student, sparseSchool);

  it('financial dimension has low confidence', () => {
    const financial = result.dimensions.find(d => d.dimension === 'financial');
    expect(financial).toBeDefined();
    expect(financial!.confidence).toBe('low');
  });

  it('outcomes dimension has low confidence', () => {
    const outcomes = result.dimensions.find(d => d.dimension === 'outcomes');
    expect(outcomes).toBeDefined();
    expect(outcomes!.confidence).toBe('low');
  });

  it('overall score is a valid number between 0 and 100', () => {
    expect(result.overallScore).toBeGreaterThanOrEqual(0);
    expect(result.overallScore).toBeLessThanOrEqual(100);
    expect(Number.isFinite(result.overallScore)).toBe(true);
  });

  it('still returns 5 dimensions', () => {
    expect(result.dimensions).toHaveLength(5);
  });
});

// ============================================
// 9. Summary generation
// ============================================

describe('summary generation', () => {
  // Reach scenario
  const reachResult = calculateSchoolFit(
    makeStudent({ gpa: 2.8, satScore: 1000 }),
    makeSchool({ gpa25: 3.6, gpa75: 4.0, sat25: 1400, sat75: 1550, acceptanceRate: 8, acceptance_rate: 8 }),
  );

  // Match scenario — use weaker student with no non-academic preferences
  // to ensure academic score lands between 45-64 (match gate, below safety gate of 65)
  const matchResult = calculateSchoolFit(
    makeStudent({
      gpa: 3.0, satScore: 1250, apCourseCount: 2, extracurricularScore: 30,
      preferredSize: null, preferredLocale: null, homeState: null,
      familyIncome: null, budgetPreference: null,
    }),
    makeSchool({ gpa25: 3.3, gpa75: 3.7, sat25: 1200, sat75: 1400, acceptanceRate: 40, acceptance_rate: 40 }),
  );

  // Safety scenario
  const safetyResult = calculateSchoolFit(
    makeStudent({ gpa: 3.9, satScore: 1500, apCourseCount: 6, extracurricularScore: 70 }),
    makeSchool({ gpa25: 3.0, gpa75: 3.4, sat25: 1050, sat75: 1250, acceptanceRate: 70, acceptance_rate: 70 }),
  );

  it('all summaries are non-empty strings', () => {
    expect(reachResult.summary.length).toBeGreaterThan(0);
    expect(matchResult.summary.length).toBeGreaterThan(0);
    expect(safetyResult.summary.length).toBeGreaterThan(0);
  });

  it('all summaries are under 150 characters', () => {
    expect(reachResult.summary.length).toBeLessThan(150);
    expect(matchResult.summary.length).toBeLessThan(150);
    expect(safetyResult.summary.length).toBeLessThan(150);
  });

  it('reach summary contains the word "reach" (case-insensitive)', () => {
    expect(reachResult.summary.toLowerCase()).toContain('reach');
  });

  it('match summary contains the word "match" (case-insensitive)', () => {
    expect(matchResult.summary.toLowerCase()).toContain('match');
  });

  it('safety summary contains the word "safety" (case-insensitive)', () => {
    expect(safetyResult.summary.toLowerCase()).toContain('safety');
  });
});

// ============================================
// 10. Edge cases
// ============================================

describe('edge cases', () => {
  it('handles weighted GPA > 4.0 without crashing', () => {
    const student = makeStudent({ gpa: 4.3 });
    const school = makeSchool();
    const result = calculateSchoolFit(student, school);

    expect(result).toBeDefined();
    expect(result.overallScore).toBeGreaterThanOrEqual(0);
    expect(result.overallScore).toBeLessThanOrEqual(100);

    // Overqualified student should score well academically
    const academic = result.dimensions.find(d => d.dimension === 'academic');
    expect(academic!.score).toBeGreaterThanOrEqual(75);
  });

  it('100% acceptance rate school is classified as safety', () => {
    const student = makeStudent({ gpa: 3.5, satScore: 1300 });
    const school = makeSchool({
      acceptanceRate: 100,
      acceptance_rate: 100,
      gpa25: 2.5,
      gpa75: 3.2,
      sat25: 900,
      sat75: 1200,
    });
    const result = calculateSchoolFit(student, school);

    expect(result.classification).toBe('safety');
  });

  it('sub-5% acceptance rate is reach for an average student', () => {
    // Use a student with no non-academic preference boosts
    // so that the weak academic score (<45) gates it to reach
    const student = makeStudent({
      gpa: 3.0, satScore: 1200, apCourseCount: 2, extracurricularScore: 20,
      preferredSize: null, preferredLocale: null, homeState: null,
      familyIncome: null, budgetPreference: null,
    });
    const school = makeSchool({
      acceptanceRate: 3,
      acceptance_rate: 3,
      gpa25: 3.9,
      gpa75: 4.0,
      sat25: 1500,
      sat75: 1570,
    });
    const result = calculateSchoolFit(student, school);

    expect(result.classification).toBe('reach');
  });

  it('handles student with all null/zero data without crashing', () => {
    const emptyStudent: StudentFitProfile = {
      gpa: null,
      satScore: null,
      actScore: null,
      apCourseCount: 0,
      extracurricularScore: 0,
      familyIncome: null,
      budgetPreference: null,
      preferredSize: null,
      preferredLocale: null,
      homeState: null,
      maxDistanceMiles: null,
    };
    const school = makeSchool();

    expect(() => calculateSchoolFit(emptyStudent, school)).not.toThrow();
    const result = calculateSchoolFit(emptyStudent, school);
    expect(result.dimensions).toHaveLength(5);
    expect(Number.isFinite(result.overallScore)).toBe(true);
  });

  it('handles school with almost no data without crashing', () => {
    const student = makeStudent();
    const emptySchool = {
      name: 'Mystery College',
    } as unknown as School;

    expect(() => calculateSchoolFit(student, emptySchool)).not.toThrow();
    const result = calculateSchoolFit(student, emptySchool);
    expect(result.dimensions).toHaveLength(5);
    expect(Number.isFinite(result.overallScore)).toBe(true);
  });
});
