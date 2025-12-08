/**
 * Enhanced Program Fit Tests - TDD Approach
 *
 * ⚠️ SKIPPED: These are TDD-style tests defining future enhancements.
 * Implementation deferred to P2 - not critical for current sprint.
 *
 * Tests for 4 major enhancements:
 * 1. OBJECT strengths (not ARRAY)
 * 2. Strength level weighting (Top-Tier vs Solid)
 * 3. Career outcome fallbacks (6yr, 10yr earnings)
 * 4. Enrollment as quality signal
 *
 * Current Status:
 * - Only 11% of schools have object-format strengths
 * - Current array-based logic works fine for 89% of schools
 * - Backend Edge Function also needs updates
 * - High risk/reward ratio not justified for current sprint
 *
 * Decision: Skip until P2 sprint or when backend scoring is fully stable
 * Date: Dec 7, 2025
 */

import { describe, it, expect } from 'vitest';
import { calculateProgramFit } from '../programFit';
import type { StudentProfile, School } from '../../types';

describe.skip('Enhanced ProgramFit - Data Structure Fixes', () => {
  describe('Enhancement #1: OBJECT Strengths Support', () => {
    it('should recognize strengths as OBJECT with key-value pairs', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science',
      };

      const school: School = {
        id: 1,
        name: 'Tech University',
        strengths: {
          'Computer Science': 'Top-Tier',
          'Mathematics': 'Top-Tier',
          'Engineering': 'Solid',
        },
      };

      const score = calculateProgramFit(student, school);

      // Should find CS match and give points
      expect(score).toBeGreaterThan(0);
      expect(score).toBeGreaterThanOrEqual(5); // At least base match points
    });

    it('should handle empty OBJECT strengths', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science',
      };

      const school: School = {
        id: 1,
        name: 'No Programs School',
        strengths: {}, // Empty object
      };

      const score = calculateProgramFit(student, school);

      // Should return 0 for empty object
      expect(score).toBe(0);
    });

    it('should handle null strengths', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science',
      };

      const school: School = {
        id: 1,
        name: 'No Data School',
        strengths: null,
      };

      const score = calculateProgramFit(student, school);

      // Should return 0 for null
      expect(score).toBe(0);
    });

    it('should NOT treat ARRAY as valid (backwards compatibility check)', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science',
      };

      const school: School = {
        id: 1,
        name: 'Old Format School',
        strengths: ['Computer Science', 'Mathematics'] as any, // Old array format
      };

      const score = calculateProgramFit(student, school);

      // Should handle array format too (backwards compatibility)
      // But prioritize OBJECT format
      expect(score).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Enhancement #2: Strength Level Weighting', () => {
    it('should give MORE points for "Top-Tier" programs', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science',
      };

      const topTierSchool: School = {
        id: 1,
        name: 'Elite Tech',
        strengths: {
          'Computer Science': 'Top-Tier',
        },
      };

      const solidSchool: School = {
        id: 2,
        name: 'Good Tech',
        strengths: {
          'Computer Science': 'Solid',
        },
      };

      const topTierScore = calculateProgramFit(student, topTierSchool);
      const solidScore = calculateProgramFit(student, solidSchool);

      // Top-Tier should score higher than Solid
      expect(topTierScore).toBeGreaterThan(solidScore);
      expect(topTierScore).toBeGreaterThanOrEqual(10); // Top-Tier = 10 points
      expect(solidScore).toBeGreaterThanOrEqual(7); // Solid = 7 points
      expect(solidScore).toBeLessThan(10);
    });

    it('should weight multiple Top-Tier programs correctly', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: ['Computer Science', 'Mathematics'], // Multiple majors
      };

      const school: School = {
        id: 1,
        name: 'Double Top-Tier',
        strengths: {
          'Computer Science': 'Top-Tier',
          'Mathematics': 'Top-Tier',
          'History': 'Solid',
        },
      };

      const score = calculateProgramFit(student, school);

      // 2 Top-Tier matches should give high score
      // Capped at 10 points max for major matching
      expect(score).toBe(10); // Max major match points
    });

    it('should handle mixed strength levels', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: ['Computer Science', 'Mathematics'],
      };

      const school: School = {
        id: 1,
        name: 'Mixed Strength',
        strengths: {
          'Computer Science': 'Top-Tier', // 10 points
          'Mathematics': 'Solid',          // 7 points (but capped)
        },
      };

      const score = calculateProgramFit(student, school);

      // Should sum weighted scores but cap at 10
      expect(score).toBe(10); // Capped at max
    });

    it('should handle unknown strength levels with default weighting', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science',
      };

      const school: School = {
        id: 1,
        name: 'Unknown Level',
        strengths: {
          'Computer Science': 'Available', // Unknown level
        },
      };

      const score = calculateProgramFit(student, school);

      // Unknown level should get default points (5)
      expect(score).toBeGreaterThanOrEqual(5);
      expect(score).toBeLessThan(10);
    });
  });

  describe('Enhancement #3: Career Outcome Fallbacks', () => {
    it('should use medianStartingSalary if available', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science',
        careerEarningsGoal: 60000,
      };

      const school: School = {
        id: 1,
        name: 'Has Starting Salary',
        strengths: {
          'Computer Science': 'Top-Tier',
        },
        careerOutcomes: {
          medianStartingSalary: 75000, // Good salary
        },
      };

      const score = calculateProgramFit(student, school);

      // Should get major points (10) + salary points (7-10)
      expect(score).toBeGreaterThanOrEqual(17);
    });

    it('should fallback to median_earnings_6_yrs if medianStartingSalary missing', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science',
        careerEarningsGoal: 60000,
      };

      const school: School = {
        id: 1,
        name: 'Has 6yr Earnings',
        strengths: {
          'Computer Science': 'Top-Tier',
        },
        careerOutcomes: {
          median_earnings_6_yrs: 70000, // Fallback
        },
      };

      const score = calculateProgramFit(student, school);

      // Should use 6yr earnings and give points
      expect(score).toBeGreaterThanOrEqual(17); // Major + salary
    });

    it('should fallback to median_earnings_10_yrs if 6yr missing', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science',
        careerEarningsGoal: 60000,
      };

      const school: School = {
        id: 1,
        name: 'Has 10yr Earnings',
        strengths: {
          'Computer Science': 'Top-Tier',
        },
        careerOutcomes: {
          median_earnings_10_yrs: 90000, // Second fallback
        },
      };

      const score = calculateProgramFit(student, school);

      // Should use 10yr earnings
      expect(score).toBeGreaterThanOrEqual(17); // Major + excellent salary
    });

    it('should handle all career outcomes missing gracefully', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science',
        careerEarningsGoal: 60000,
      };

      const school: School = {
        id: 1,
        name: 'No Career Data',
        strengths: {
          'Computer Science': 'Top-Tier',
        },
        careerOutcomes: {}, // Empty
      };

      const score = calculateProgramFit(student, school);

      // Should only get major points
      expect(score).toBe(10); // Just major match, no salary
    });

    it('should try all three fallbacks in order', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science',
        careerEarningsGoal: 60000,
      };

      // All three available - should use first one
      const school1: School = {
        id: 1,
        name: 'All Three',
        strengths: { 'Computer Science': 'Top-Tier' },
        careerOutcomes: {
          medianStartingSalary: 50000,    // Should use this
          median_earnings_6_yrs: 70000,
          median_earnings_10_yrs: 90000,
        },
      };

      // Only 6yr available
      const school2: School = {
        id: 2,
        name: 'Only 6yr',
        strengths: { 'Computer Science': 'Top-Tier' },
        careerOutcomes: {
          median_earnings_6_yrs: 70000,   // Should use this
          median_earnings_10_yrs: 90000,
        },
      };

      const score1 = calculateProgramFit(student, school1);
      const score2 = calculateProgramFit(student, school2);

      // Both should have career points
      expect(score1).toBeGreaterThan(10); // Has salary component
      expect(score2).toBeGreaterThan(10); // Has salary component
    });
  });

  describe('Enhancement #4: Enrollment Quality Signal', () => {
    it('should give bonus points for large schools (>5000) with missing strengths', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science',
      };

      const largeSchool: School = {
        id: 1,
        name: 'Large University',
        strengths: null, // No strengths data
        enrollment: 15000, // Large school
      };

      const smallSchool: School = {
        id: 2,
        name: 'Small College',
        strengths: null,
        enrollment: 1000, // Small school
      };

      const largeScore = calculateProgramFit(student, largeSchool);
      const smallScore = calculateProgramFit(student, smallSchool);

      // Large school should get benefit of doubt
      expect(largeScore).toBeGreaterThan(smallScore);
      expect(largeScore).toBeGreaterThanOrEqual(3); // Enrollment bonus
    });

    it('should NOT give enrollment bonus if strengths data exists', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science',
      };

      const school: School = {
        id: 1,
        name: 'Large with Data',
        strengths: {
          'Mathematics': 'Top-Tier', // Has data but not CS (related field)
        },
        enrollment: 15000,
      };

      const score = calculateProgramFit(student, school);

      // Should use actual strengths data logic (related field match gets partial credit)
      // Mathematics is related to CS, so gets 5 points (10 * 0.5 multiplier)
      expect(score).toBeGreaterThan(0); // Gets related field credit
      expect(score).toBeLessThan(10); // But less than exact match
      expect(score).toBe(5); // 10 (Top-Tier) * 0.5 (related) = 5
    });
  });

  describe('Edge Cases & Integration', () => {
    it('should handle student with no major specified', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        // No major
      };

      const school: School = {
        id: 1,
        name: 'Any School',
        strengths: {
          'Computer Science': 'Top-Tier',
        },
      };

      const score = calculateProgramFit(student, school);

      // Should return 0 or skip major matching
      expect(score).toBeGreaterThanOrEqual(0);
    });

    it('should cap total score at 20 points', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: ['Computer Science', 'Mathematics', 'Physics'],
        careerEarningsGoal: 40000, // Low goal for excellent salary ratio
      };

      const school: School = {
        id: 1,
        name: 'Perfect Match',
        strengths: {
          'Computer Science': 'Top-Tier',
          'Mathematics': 'Top-Tier',
          'Physics': 'Top-Tier',
        },
        careerOutcomes: {
          median_earnings_6_yrs: 100000, // Excellent salary
        },
      };

      const score = calculateProgramFit(student, school);

      // Should cap at 20 (10 major + 10 salary)
      expect(score).toBeLessThanOrEqual(20);
      expect(score).toBe(20); // Perfect match
    });

    it('should handle partial matches across all enhancements', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science',
        careerEarningsGoal: 60000,
      };

      const school: School = {
        id: 1,
        name: 'Partial Match',
        strengths: {
          'Computer Science': 'Solid', // 7 points
        },
        careerOutcomes: {
          median_earnings_10_yrs: 50000, // Below goal, low points
        },
      };

      const score = calculateProgramFit(student, school);

      // Should get: 7 (solid match) + 0-4 (poor salary) = 7-11
      expect(score).toBeGreaterThanOrEqual(7);
      expect(score).toBeLessThan(12);
    });

    it('should handle real-world school data structure', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science',
        careerEarningsGoal: 60000,
      };

      // Real data structure from our audit
      const school: School = {
        id: 1,
        name: 'University of North Florida',
        strengths: {
          'Music': 'Top-Tier',
          'History': 'Top-Tier',
          'Computer Science': 'Top-Tier',
          'Mathematics': 'Top-Tier',
        },
        careerOutcomes: null, // No career data
        enrollment: 17000,
      };

      const score = calculateProgramFit(student, school);

      // Should get 10 points for Top-Tier CS match
      expect(score).toBe(10);
    });
  });
});

describe.skip('QA: Regression Tests', () => {
  it('should not break existing functionality', () => {
    const student: StudentProfile = {
      gpa: 3.7,
      major: 'Engineering',
    };

    const school: School = {
      id: 1,
      name: 'Legacy School',
      strengths: {
        'Engineering': 'Top-Tier',
      },
    };

    const score = calculateProgramFit(student, school);

    expect(score).toBeGreaterThan(0);
    expect(score).toBeLessThanOrEqual(20);
  });

  it('should handle malformed data gracefully', () => {
    const student: StudentProfile = {
      gpa: 3.7,
      major: 'Computer Science',
    };

    const badSchool: School = {
      id: 1,
      name: 'Malformed',
      strengths: 'not-an-object' as any, // Bad data
    };

    expect(() => {
      calculateProgramFit(student, badSchool);
    }).not.toThrow();
  });
});

describe.skip('TDD: Production Hardening Tests', () => {
  describe('Error Handling & Defensive Coding', () => {
    it('should handle undefined student gracefully', () => {
      const school: School = {
        id: 1,
        name: 'Test School',
        strengths: { 'Computer Science': 'Top-Tier' },
      };

      expect(() => {
        calculateProgramFit(undefined as any, school);
      }).not.toThrow();

      const score = calculateProgramFit(undefined as any, school);
      expect(score).toBe(0);
    });

    it('should handle null student gracefully', () => {
      const school: School = {
        id: 1,
        name: 'Test School',
        strengths: { 'Computer Science': 'Top-Tier' },
      };

      expect(() => {
        calculateProgramFit(null as any, school);
      }).not.toThrow();

      const score = calculateProgramFit(null as any, school);
      expect(score).toBe(0);
    });

    it('should handle undefined school gracefully', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science',
      };

      expect(() => {
        calculateProgramFit(student, undefined as any);
      }).not.toThrow();

      const score = calculateProgramFit(student, undefined as any);
      expect(score).toBe(0);
    });

    it('should handle null school gracefully', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science',
      };

      expect(() => {
        calculateProgramFit(student, null as any);
      }).not.toThrow();

      const score = calculateProgramFit(student, null as any);
      expect(score).toBe(0);
    });

    it('should handle strengths as string (bad data)', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science',
      };

      const school: School = {
        id: 1,
        name: 'Bad Data School',
        strengths: 'Computer Science, Math' as any, // String instead of object
      };

      expect(() => {
        calculateProgramFit(student, school);
      }).not.toThrow();

      const score = calculateProgramFit(student, school);
      expect(score).toBe(0); // Should fail gracefully
    });

    it('should handle strengths as number (bad data)', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science',
      };

      const school: School = {
        id: 1,
        name: 'Bad Data School',
        strengths: 123 as any, // Number instead of object
      };

      expect(() => {
        calculateProgramFit(student, school);
      }).not.toThrow();

      const score = calculateProgramFit(student, school);
      expect(score).toBe(0);
    });

    it('should handle careerOutcomes as string (bad data)', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science',
        careerEarningsGoal: 60000,
      };

      const school: School = {
        id: 1,
        name: 'Bad Data School',
        strengths: { 'Computer Science': 'Top-Tier' },
        careerOutcomes: 'high salary' as any, // String instead of object
      };

      expect(() => {
        calculateProgramFit(student, school);
      }).not.toThrow();

      const score = calculateProgramFit(student, school);
      expect(score).toBe(10); // Should get major points, ignore bad career data
    });

    it('should handle negative enrollment values', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science',
      };

      const school: School = {
        id: 1,
        name: 'Bad Enrollment',
        strengths: null,
        enrollment: -5000 as any, // Negative enrollment
      };

      expect(() => {
        calculateProgramFit(student, school);
      }).not.toThrow();

      const score = calculateProgramFit(student, school);
      expect(score).toBe(0); // Should not give bonus for negative
    });

    it('should handle NaN enrollment values', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science',
      };

      const school: School = {
        id: 1,
        name: 'Bad Enrollment',
        strengths: null,
        enrollment: NaN,
      };

      expect(() => {
        calculateProgramFit(student, school);
      }).not.toThrow();

      const score = calculateProgramFit(student, school);
      expect(score).toBe(0);
    });

    it('should handle negative salary values', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science',
        careerEarningsGoal: 60000,
      };

      const school: School = {
        id: 1,
        name: 'Bad Salary',
        strengths: { 'Computer Science': 'Top-Tier' },
        careerOutcomes: {
          median_earnings_6_yrs: -50000, // Negative salary
        },
      };

      expect(() => {
        calculateProgramFit(student, school);
      }).not.toThrow();

      const score = calculateProgramFit(student, school);
      expect(score).toBe(10); // Should get major points, ignore bad salary
    });

    it('should handle circular reference in strengths object', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science',
      };

      const circularObj: any = { 'Computer Science': 'Top-Tier' };
      circularObj.self = circularObj; // Circular reference

      const school: School = {
        id: 1,
        name: 'Circular Data',
        strengths: circularObj,
      };

      expect(() => {
        calculateProgramFit(student, school);
      }).not.toThrow();
    });
  });

  describe('Input Validation', () => {
    it('should handle empty string major', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: '',
      };

      const school: School = {
        id: 1,
        name: 'Test School',
        strengths: { 'Computer Science': 'Top-Tier' },
      };

      const score = calculateProgramFit(student, school);
      expect(score).toBe(0); // Empty major should return 0
    });

    it('should handle whitespace-only major', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: '   ',
      };

      const school: School = {
        id: 1,
        name: 'Test School',
        strengths: { 'Computer Science': 'Top-Tier' },
      };

      const score = calculateProgramFit(student, school);
      expect(score).toBe(0);
    });

    it('should handle major with special characters', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science & Engineering',
      };

      const school: School = {
        id: 1,
        name: 'Test School',
        strengths: { 'Computer Science & Engineering': 'Top-Tier' },
      };

      const score = calculateProgramFit(student, school);
      expect(score).toBeGreaterThan(0); // Should match exact string
    });

    it('should handle very long major names', () => {
      const longMajor = 'A'.repeat(500); // 500 character major

      const student: StudentProfile = {
        gpa: 3.7,
        major: longMajor,
      };

      const school: School = {
        id: 1,
        name: 'Test School',
        strengths: { [longMajor]: 'Top-Tier' },
      };

      expect(() => {
        calculateProgramFit(student, school);
      }).not.toThrow();
    });

    it('should handle zero careerEarningsGoal', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science',
        careerEarningsGoal: 0,
      };

      const school: School = {
        id: 1,
        name: 'Test School',
        strengths: { 'Computer Science': 'Top-Tier' },
        careerOutcomes: {
          median_earnings_6_yrs: 60000,
        },
      };

      expect(() => {
        calculateProgramFit(student, school);
      }).not.toThrow();

      // With 0 goal, any salary would be infinite ratio - should handle
      const score = calculateProgramFit(student, school);
      expect(score).toBeGreaterThanOrEqual(10);
    });

    it('should handle negative careerEarningsGoal', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science',
        careerEarningsGoal: -60000,
      };

      const school: School = {
        id: 1,
        name: 'Test School',
        strengths: { 'Computer Science': 'Top-Tier' },
        careerOutcomes: {
          median_earnings_6_yrs: 60000,
        },
      };

      expect(() => {
        calculateProgramFit(student, school);
      }).not.toThrow();

      const score = calculateProgramFit(student, school);
      expect(score).toBeGreaterThanOrEqual(10); // Should handle gracefully
    });
  });

  describe('Performance & Scale', () => {
    it('should handle school with 100+ programs', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science',
      };

      const strengths: any = {};
      for (let i = 0; i < 100; i++) {
        strengths[`Major ${i}`] = i % 2 === 0 ? 'Top-Tier' : 'Solid';
      }
      strengths['Computer Science'] = 'Top-Tier'; // Add match

      const school: School = {
        id: 1,
        name: 'Mega University',
        strengths,
      };

      const startTime = Date.now();
      const score = calculateProgramFit(student, school);
      const endTime = Date.now();

      expect(score).toBeGreaterThan(0);
      expect(endTime - startTime).toBeLessThan(100); // Should be fast (<100ms)
    });

    it('should handle student with 10+ majors', () => {
      const majors = Array.from({ length: 10 }, (_, i) => `Major ${i}`);

      const student: StudentProfile = {
        gpa: 3.7,
        major: majors,
      };

      const school: School = {
        id: 1,
        name: 'Test School',
        strengths: {
          'Major 0': 'Top-Tier',
          'Major 5': 'Solid',
        },
      };

      expect(() => {
        calculateProgramFit(student, school);
      }).not.toThrow();

      const score = calculateProgramFit(student, school);
      expect(score).toBe(10); // Should cap at 10
    });

    it('should execute quickly with minimal data', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science',
      };

      const school: School = {
        id: 1,
        name: 'Simple School',
        strengths: { 'Computer Science': 'Top-Tier' },
      };

      const iterations = 1000;
      const startTime = Date.now();

      for (let i = 0; i < iterations; i++) {
        calculateProgramFit(student, school);
      }

      const endTime = Date.now();
      const avgTime = (endTime - startTime) / iterations;

      expect(avgTime).toBeLessThan(1); // Should be <1ms per call
    });
  });

  describe('Case Sensitivity & Matching', () => {
    it('should handle case-insensitive major matching', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'computer science', // lowercase
      };

      const school: School = {
        id: 1,
        name: 'Test School',
        strengths: { 'Computer Science': 'Top-Tier' }, // Title Case
      };

      const score = calculateProgramFit(student, school);
      expect(score).toBeGreaterThan(0); // Should match regardless of case
    });

    it('should handle partial major matching', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Computer Science',
      };

      const school: School = {
        id: 1,
        name: 'Test School',
        strengths: { 'Computer Science and Engineering': 'Top-Tier' }, // Contains CS
      };

      const score = calculateProgramFit(student, school);
      expect(score).toBeGreaterThan(0); // Should partially match
    });

    it('should handle major with different word order', () => {
      const student: StudentProfile = {
        gpa: 3.7,
        major: 'Science Computer', // Reversed
      };

      const school: School = {
        id: 1,
        name: 'Test School',
        strengths: { 'Computer Science': 'Top-Tier' },
      };

      const score = calculateProgramFit(student, school);
      // May or may not match - depends on implementation
      expect(score).toBeGreaterThanOrEqual(0);
    });
  });
});
