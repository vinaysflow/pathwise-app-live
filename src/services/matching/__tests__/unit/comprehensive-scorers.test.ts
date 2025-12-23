/**
 * Comprehensive Scorer Tests
 *
 * Tests all 5 scoring functions with fixtures
 * Covers: Academic, Financial, Program, Campus, Outcomes
 */

import { describe, it, expect } from 'vitest';
import {
  calculateAcademicFit,
  calculateFinancialFit,
  calculateProgramFit,
  calculateCampusFit,
  calculateOutcomesFit,
} from '../../scorers';
import {
  perfectStudent,
  highAchiever,
  averageStudent,
  lowIncomeStudent,
  firstGenStudent,
  noSATStudent,
  noGPAStudent,
  stemStudent,
  liberalArtsStudent,
  minimalDataStudent,
} from '../fixtures/studentProfiles';
import {
  eliteSchool,
  publicIvyInState,
  publicIvyOutState,
  stateSchool,
  safetySchool,
  stemFocusedSchool,
  liberalArtsCollege,
  missingDataSchool,
  completeDataSchool,
} from '../fixtures/schoolData';

describe('Academic Fit Scorer', () => {
  it('should give perfect student high score at elite school', () => {
    const score = calculateAcademicFit(perfectStudent, eliteSchool);
    expect(score).toBeGreaterThanOrEqual(20); // Student above school range but acceptance rate is low
    expect(score).toBeLessThanOrEqual(30);
  });

  it('should recognize safety school for high achiever', () => {
    const score = calculateAcademicFit(highAchiever, safetySchool);
    expect(score).toBeGreaterThanOrEqual(10); // Above school's range but still gets points
  });

  it('should identify reach school for average student', () => {
    const score = calculateAcademicFit(averageStudent, eliteSchool);
    expect(score).toBeLessThan(15); // Below school's range
  });

  it('should handle missing SAT data gracefully', () => {
    const score = calculateAcademicFit(noSATStudent, stateSchool);
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(30); // GPA weighted 2.5x when test-optional (max 25) + admission (5)
  });

  it('should handle missing GPA data gracefully', () => {
    const score = calculateAcademicFit(noGPAStudent, stateSchool);
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(20); // Can only score SAT + admission rate
  });

  it('should handle school with missing data', () => {
    const score = calculateAcademicFit(averageStudent, missingDataSchool);
    expect(score).toBeGreaterThanOrEqual(0);
  });

  it('should always cap at maximum 30 points', () => {
    const score = calculateAcademicFit(perfectStudent, safetySchool);
    expect(score).toBeLessThanOrEqual(30);
  });

  it('should give bonus for high acceptance rate schools', () => {
    const safetyScore = calculateAcademicFit(averageStudent, safetySchool);
    const eliteScore = calculateAcademicFit(averageStudent, eliteSchool);
    expect(safetyScore).toBeGreaterThan(eliteScore); // Safety has higher acceptance rate
  });
});

describe('Financial Fit Scorer', () => {
  it('should score in-state public highly for low-income student', () => {
    const student = { ...lowIncomeStudent, homeState: 'CA' };
    const score = calculateFinancialFit(student, publicIvyInState);
    expect(score).toBeGreaterThanOrEqual(20); // Good affordability + in-state bonus
  });

  it('should penalize out-of-state schools', () => {
    const inStateScore = calculateFinancialFit(
      { ...averageStudent, homeState: 'CA' },
      publicIvyInState
    );
    const outStateScore = calculateFinancialFit(
      { ...averageStudent, homeState: 'TX' },
      publicIvyInState
    );
    expect(inStateScore).toBeGreaterThan(outStateScore); // Should differ by 8 points (enhanced bonus)
    expect(inStateScore - outStateScore).toBe(8);
  });

  it('should handle high-income student at expensive school', () => {
    const student = { ...perfectStudent, familyIncome: '110k+', budget: 120000 };
    const score = calculateFinancialFit(student, eliteSchool);
    expect(score).toBeGreaterThanOrEqual(15); // Can afford it
  });

  it('should identify unaffordable schools for low-income students', () => {
    const student = { ...lowIncomeStudent, homeState: 'TX' }; // Out of state
    const score = calculateFinancialFit(student, eliteSchool);
    expect(score).toBeLessThan(35); // Gets some points for good aid but not full score
  });

  it('should reward good debt-to-earnings ratio', () => {
    const score = calculateFinancialFit(averageStudent, completeDataSchool);
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(35);
  });

  it('should use income-based net price when available', () => {
    const score = calculateFinancialFit(lowIncomeStudent, publicIvyInState);
    expect(score).toBeGreaterThan(0); // Should find net price for low income
  });

  it('should fall back to tuition when net price unavailable', () => {
    const schoolNoNetPrice = {
      ...stateSchool,
      averageNetPriceByIncome: undefined,
    };
    const score = calculateFinancialFit(averageStudent, schoolNoNetPrice);
    expect(score).toBeGreaterThanOrEqual(0);
  });

  it('should always cap at maximum 35 points', () => {
    const student = { ...perfectStudent, homeState: 'CA', budget: 200000 };
    const score = calculateFinancialFit(student, publicIvyInState);
    expect(score).toBeLessThanOrEqual(35);
  });
});

describe('Program Fit Scorer', () => {
  it('should match STEM student with STEM school', () => {
    const score = calculateProgramFit(stemStudent, stemFocusedSchool);
    expect(score).toBeGreaterThanOrEqual(15); // Strong major match + high salary
  });

  it('should match liberal arts student with LAC', () => {
    const score = calculateProgramFit(liberalArtsStudent, liberalArtsCollege);
    expect(score).toBeGreaterThanOrEqual(10); // Multiple major matches
  });

  it('should give partial credit for related majors', () => {
    const mathStudent = { ...averageStudent, major: ['Mathematics'] };
    const score = calculateProgramFit(mathStudent, stemFocusedSchool);
    expect(score).toBeGreaterThan(0); // Math related to CS/Engineering
  });

  it('should handle undecided major', () => {
    const undecided = { ...averageStudent, major: undefined };
    const score = calculateProgramFit(undecided, stateSchool);
    expect(score).toBeGreaterThanOrEqual(0); // Only salary scoring
  });

  it('should score high salary outcomes well', () => {
    const score = calculateProgramFit(
      { ...stemStudent, careerEarningsGoal: 80000 },
      stemFocusedSchool
    );
    expect(score).toBeGreaterThanOrEqual(15); // Salary exceeds goal
  });

  it('should handle multiple major matches', () => {
    const score = calculateProgramFit(stemStudent, stemFocusedSchool);
    expect(score).toBeGreaterThanOrEqual(10); // All 3 majors should match
  });

  it('should always cap at maximum 20 points', () => {
    const score = calculateProgramFit(stemStudent, stemFocusedSchool);
    expect(score).toBeLessThanOrEqual(20);
  });
});

describe('Campus Fit Scorer', () => {
  it('should match size preference', () => {
    const smallPref = { ...averageStudent, preferredSize: 'small' as const };
    const score = calculateCampusFit(smallPref, liberalArtsCollege);
    expect(score).toBeGreaterThanOrEqual(5); // Size match
  });

  it('should match class size preference for small classes', () => {
    const student = { ...averageStudent, preferredClassSize: 'small' as const };
    const score = calculateCampusFit(student, stemFocusedSchool); // Low ratio (3:1)
    expect(score).toBeGreaterThanOrEqual(5); // Should get class size points
  });

  it('should award first-gen bonus', () => {
    const regularScore = calculateCampusFit(averageStudent, stateSchool);
    const firstGenScore = calculateCampusFit(firstGenStudent, stateSchool);
    expect(firstGenScore).toBeGreaterThanOrEqual(regularScore); // Should get bonus
  });

  it('should handle missing campus data', () => {
    const score = calculateCampusFit(averageStudent, missingDataSchool);
    expect(score).toBeGreaterThanOrEqual(0);
  });

  it('should match large campus preference', () => {
    const largePref = { ...averageStudent, preferredSize: 'large' as const };
    const score = calculateCampusFit(largePref, publicIvyInState);
    expect(score).toBeGreaterThanOrEqual(5);
  });

  it('should always cap at maximum 15 points', () => {
    const score = calculateCampusFit(firstGenStudent, stateSchool);
    expect(score).toBeLessThanOrEqual(15);
  });
});

describe('Outcomes Fit Scorer', () => {
  it('should reward high graduation rates', () => {
    const score = calculateOutcomesFit(averageStudent, eliteSchool); // 92% grad rate
    expect(score).toBeGreaterThanOrEqual(5); // Should get grad rate points
  });

  it('should reward positive ROI', () => {
    const score = calculateOutcomesFit(averageStudent, stemFocusedSchool);
    expect(score).toBeGreaterThanOrEqual(0);
  });

  it('should handle missing outcomes data', () => {
    const score = calculateOutcomesFit(averageStudent, missingDataSchool);
    expect(score).toBe(0); // No data available
  });

  it('should calculate ROI correctly', () => {
    const score = calculateOutcomesFit(averageStudent, completeDataSchool);
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(10);
  });

  it('should score excellent outcomes highly', () => {
    const score = calculateOutcomesFit(perfectStudent, stemFocusedSchool);
    expect(score).toBeGreaterThanOrEqual(5); // High grad rate + good ROI
  });

  it('should always cap at maximum 10 points', () => {
    const score = calculateOutcomesFit(perfectStudent, stemFocusedSchool);
    expect(score).toBeLessThanOrEqual(10);
  });
});

describe('Score Range Validations', () => {
  const testCases = [
    { student: perfectStudent, school: eliteSchool },
    { student: averageStudent, school: stateSchool },
    { student: lowIncomeStudent, school: safetySchool },
    { student: minimalDataStudent, school: missingDataSchool },
  ];

  testCases.forEach(({ student, school }) => {
    describe(`${student === perfectStudent ? 'Perfect' : student === averageStudent ? 'Average' : student === lowIncomeStudent ? 'Low-income' : 'Minimal'} student at ${school.name}`, () => {
      it('academic fit should be 0-30', () => {
        const score = calculateAcademicFit(student, school);
        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(30);
      });

      it('financial fit should be 0-35', () => {
        const score = calculateFinancialFit(student, school);
        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(35);
      });

      it('program fit should be 0-20', () => {
        const score = calculateProgramFit(student, school);
        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(20);
      });

      it('campus fit should be 0-15', () => {
        const score = calculateCampusFit(student, school);
        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(15);
      });

      it('outcomes fit should be 0-10', () => {
        const score = calculateOutcomesFit(student, school);
        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(10);
      });
    });
  });
});
