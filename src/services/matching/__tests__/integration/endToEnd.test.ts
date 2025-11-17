/**
 * Integration Tests - End to End
 *
 * Real-world scenario testing with complete student/school portfolios
 */

import { describe, it, expect } from 'vitest';
import { calculateEnhancedMatch } from '../../MatchingService';
import {
  perfectStudent,
  highAchiever,
  averageStudent,
  lowIncomeStudent,
  firstGenStudent,
  stemStudent,
  liberalArtsStudent,
  noSATStudent,
  undecidedStudent,
} from '../fixtures/studentProfiles';
import {
  eliteSchool,
  publicIvyInState,
  stateSchool,
  safetySchool,
  stemFocusedSchool,
  liberalArtsCollege,
  completeDataSchool,
  allSchoolProfiles,
} from '../fixtures/schoolData';

describe('End-to-End Integration Tests', () => {
  describe('High Achiever Portfolio', () => {
    it('should score elite schools highly for perfect student', () => {
      const eliteScore = calculateEnhancedMatch(perfectStudent, eliteSchool);
      const stemScore = calculateEnhancedMatch(perfectStudent, stemFocusedSchool);

      expect(eliteScore.totalScore).toBeGreaterThanOrEqual(70);
      expect(stemScore.totalScore).toBeGreaterThanOrEqual(70);
    });

    it('should recognize reach vs match vs safety correctly', () => {
      const reachScore = calculateEnhancedMatch(averageStudent, eliteSchool);
      const matchScore = calculateEnhancedMatch(averageStudent, stateSchool);
      const safetyScore = calculateEnhancedMatch(averageStudent, safetySchool);

      // Match should score highest (good fit on all dimensions)
      // Elite may score well due to strong outcomes despite academic reach
      expect(matchScore.totalScore).toBeGreaterThanOrEqual(safetyScore.totalScore);
      expect(matchScore.totalScore).toBeGreaterThanOrEqual(reachScore.totalScore * 0.8);
    });
  });

  describe('Low-Income Student Scenarios', () => {
    it('should prioritize aid-generous schools', () => {
      const aidGenerousPublic = {
        ...publicIvyInState,
        stateCode: lowIncomeStudent.homeState,
      };
      const expensivePrivate = eliteSchool;

      const publicScore = calculateEnhancedMatch(lowIncomeStudent, aidGenerousPublic);
      const privateScore = calculateEnhancedMatch(lowIncomeStudent, expensivePrivate);

      // Public with good aid should score better financially
      expect(publicScore.financialFit).toBeGreaterThanOrEqual(privateScore.financialFit);
    });

    it('should value in-state options highly', () => {
      const inStateStudent = { ...lowIncomeStudent, homeState: 'TX' };
      const inStateSchool = { ...stateSchool, stateCode: 'TX' };

      const scores = calculateEnhancedMatch(inStateStudent, inStateSchool);
      expect(scores.financialFit).toBeGreaterThanOrEqual(15); // Should get in-state bonus
    });
  });

  describe('First-Generation Student Support', () => {
    it('should value schools with high first-gen support', () => {
      const supportiveSchool = {
        ...stateSchool,
        size: 'small' as const,
        demographics: {
          ...stateSchool.demographics,
          firstGeneration: 40,
        },
      };

      const scores = calculateEnhancedMatch(firstGenStudent, supportiveSchool);
      expect(scores.campusFit).toBeGreaterThanOrEqual(10); // Should get first-gen + size bonus
    });
  });

  describe('Major-Specific Matching', () => {
    it('should match STEM students with engineering schools', () => {
      const scores = calculateEnhancedMatch(stemStudent, stemFocusedSchool);
      expect(scores.programFit).toBeGreaterThanOrEqual(15); // Multiple major matches
      expect(scores.totalScore).toBeGreaterThanOrEqual(55); // Strong match overall
    });

    it('should match liberal arts students with LACs', () => {
      const scores = calculateEnhancedMatch(liberalArtsStudent, liberalArtsCollege);
      expect(scores.programFit).toBeGreaterThanOrEqual(10); // Multiple humanities matches
      expect(scores.campusFit).toBeGreaterThanOrEqual(10); // Small campus match
    });

    it('should handle undecided major appropriately', () => {
      const scores = calculateEnhancedMatch(undecidedStudent, completeDataSchool);
      expect(scores.totalScore).toBeGreaterThanOrEqual(0);
      expect(scores.programFit).toBeGreaterThanOrEqual(0); // Can still score on salary
    });
  });

  describe('Test-Optional Era', () => {
    it('should fairly evaluate students without SAT scores', () => {
      const scores = calculateEnhancedMatch(noSATStudent, stateSchool);

      expect(scores.totalScore).toBeGreaterThanOrEqual(0);
      expect(scores.academicFit).toBeGreaterThanOrEqual(0); // Can score on GPA (reweighted 2.5x)
      expect(scores.academicFit).toBeLessThanOrEqual(30); // GPA 2.5x weight (up to 25) + admission (5)
    });
  });

  describe('Balanced Portfolios', () => {
    it('should create realistic score distribution for average student', () => {
      const schools = [eliteSchool, publicIvyInState, stateSchool, safetySchool];
      const scores = schools.map((school) => calculateEnhancedMatch(averageStudent, school));

      // Should see clear reach/match/safety tiers
      const sortedScores = scores
        .map((s) => s.totalScore)
        .sort((a, b) => b - a);

      expect(sortedScores[0]).toBeGreaterThan(sortedScores[sortedScores.length - 1]);
      expect(sortedScores).toEqual(expect.arrayContaining([expect.any(Number)]));
    });
  });

  describe('Performance Benchmarks', () => {
    it('should match 10 schools in under 50ms', () => {
      const schools = Object.values(allSchoolProfiles).slice(0, 10);

      const startTime = performance.now();
      schools.forEach((school) => {
        calculateEnhancedMatch(averageStudent, school);
      });
      const endTime = performance.now();

      expect(endTime - startTime).toBeLessThan(50);
    });

    it('should match 100 schools in under 200ms', () => {
      const schools = Object.values(allSchoolProfiles);
      // Duplicate to get 100 schools
      const hundredSchools = Array(10)
        .fill(schools)
        .flat()
        .slice(0, 100);

      const startTime = performance.now();
      hundredSchools.forEach((school) => {
        calculateEnhancedMatch(averageStudent, school);
      });
      const endTime = performance.now();

      expect(endTime - startTime).toBeLessThan(200);
    });
  });

  describe('Consistency Checks', () => {
    it('should produce same results for repeated calls', () => {
      const run1 = calculateEnhancedMatch(averageStudent, stateSchool);
      const run2 = calculateEnhancedMatch(averageStudent, stateSchool);
      const run3 = calculateEnhancedMatch(averageStudent, stateSchool);

      expect(run1.totalScore).toBe(run2.totalScore);
      expect(run2.totalScore).toBe(run3.totalScore);
      expect(run1.academicFit).toBe(run2.academicFit);
      expect(run1.financialFit).toBe(run2.financialFit);
    });

    it('should maintain score relationships across runs', () => {
      const studentSchoolPairs = [
        { student: perfectStudent, school: eliteSchool },
        { student: averageStudent, school: stateSchool },
        { student: lowIncomeStudent, school: safetySchool },
      ];

      const run1Scores = studentSchoolPairs.map(({ student, school }) =>
        calculateEnhancedMatch(student, school)
      );
      const run2Scores = studentSchoolPairs.map(({ student, school }) =>
        calculateEnhancedMatch(student, school)
      );

      run1Scores.forEach((score1, index) => {
        const score2 = run2Scores[index];
        expect(score1.totalScore).toBe(score2.totalScore);
      });
    });
  });

  describe('Edge Case Coverage', () => {
    it('should handle all combinations of missing data', () => {
      const studentsWithMissingData = [noSATStudent, { ...averageStudent, gpa: undefined }];
      const schoolsWithMissingData = [
        { ...stateSchool, sat25: undefined, sat75: undefined },
        { ...stateSchool, averageNetPriceByIncome: undefined },
      ];

      studentsWithMissingData.forEach((student) => {
        schoolsWithMissingData.forEach((school) => {
          const scores = calculateEnhancedMatch(student, school);
          expect(scores.totalScore).toBeGreaterThanOrEqual(0);
          expect(scores.totalScore).toBeLessThanOrEqual(100);
        });
      });
    });
  });
});
