/**
 * Enhanced Program Fit Tests - Level 3 Composite Scorer
 *
 * TDD: Tests written FIRST, implementation follows
 *
 * This scorer uses:
 * - Level 1: getMajorPercentage(), getMajorKey()
 * - Level 2: scoreProgramStrength(), scoreGraduationQuality()
 */

import { describe, it, expect, vi } from 'vitest';
import { calculateEnhancedProgramFit } from '../enhancedProgramFit';
import type { StudentProfile, School } from '../../types/MatchingAlgorithm.types';

vi.mock('../../../roi/ProgramROIService', () => ({
  getProgramROI: vi.fn().mockResolvedValue(null),
  calculateProgramROIScore: vi.fn().mockReturnValue(0),
}));

describe('calculateEnhancedProgramFit', () => {
  describe('CS student matching', () => {
    const csStudent: StudentProfile = {
      major: 'Computer Science',
    } as StudentProfile;

    it('should score CS powerhouse highly (MIT, CMU)', async () => {
      const mitStyle: School = {
        programs: { computer: 0.30 }, // 30% CS students
        retention_rate: 0.98,
        four_year_graduation_rate: 0.95,
      } as School;

      const score = await calculateEnhancedProgramFit(csStudent, mitStyle);

      // 10 points (strong program) * 0.965 quality = 9.65
      expect(score).toBeGreaterThan(14);
      expect(score).toBeLessThanOrEqual(20);
    });

    it('should score strong CS program well', async () => {
      const strongCS: School = {
        programs: { computer: 0.15 }, // 15% CS
        retention_rate: 0.90,
        four_year_graduation_rate: 0.80,
      } as School;

      const score = await calculateEnhancedProgramFit(csStudent, strongCS);

      // 7 points * 0.85 quality ≈ 5.95
      expect(score).toBeGreaterThan(8);
      expect(score).toBeLessThan(12);
    });

    it('should score moderate CS program moderately', async () => {
      const moderateCS: School = {
        programs: { computer: 0.07 }, // 7% CS
        retention_rate: 0.85,
        four_year_graduation_rate: 0.70,
      } as School;

      const score = await calculateEnhancedProgramFit(csStudent, moderateCS);

      // 4 points * 0.775 quality ≈ 3.1
      expect(score).toBeGreaterThan(4);
      expect(score).toBeLessThan(8);
    });

    it('should score weak CS program low', async () => {
      const weakCS: School = {
        programs: { computer: 0.02 }, // 2% CS
        retention_rate: 0.70,
        four_year_graduation_rate: 0.50,
      } as School;

      const score = await calculateEnhancedProgramFit(csStudent, weakCS);

      // 1 point * 0.60 quality ≈ 0.6
      expect(score).toBeGreaterThan(0);
      expect(score).toBeLessThan(5);
    });

    it('should give 0 if school does not offer CS', async () => {
      const noCS: School = {
        programs: { engineering: 0.25, business_marketing: 0.30 },
        retention_rate: 0.90,
        four_year_graduation_rate: 0.85,
      } as School;

      const score = await calculateEnhancedProgramFit(csStudent, noCS);
      expect(score).toBe(0);
    });
  });

  describe('Engineering student matching', () => {
    const engStudent: StudentProfile = {
      major: 'Engineering',
    } as StudentProfile;

    it('should score engineering powerhouse highly', async () => {
      const strongEng: School = {
        programs: { engineering: 0.40 }, // 40% engineering
        retention_rate: 0.95,
        four_year_graduation_rate: 0.90,
      } as School;

      const score = await calculateEnhancedProgramFit(engStudent, strongEng);
      expect(score).toBeGreaterThan(13);
    });

    it('should score liberal arts school low for engineering', async () => {
      const liberalArts: School = {
        programs: { english: 0.15, history: 0.12, psychology: 0.18 },
        retention_rate: 0.88,
        four_year_graduation_rate: 0.82,
      } as School;

      const score = await calculateEnhancedProgramFit(engStudent, liberalArts);
      expect(score).toBe(0); // No engineering program
    });
  });

  describe('Business student matching', () => {
    const bizStudent: StudentProfile = {
      major: 'Business',
    } as StudentProfile;

    it('should map Business to business_marketing key', async () => {
      const businessSchool: School = {
        programs: { business_marketing: 0.35 }, // 35% business
        retention_rate: 0.90,
        four_year_graduation_rate: 0.85,
      } as School;

      const score = await calculateEnhancedProgramFit(bizStudent, businessSchool);
      expect(score).toBeGreaterThan(12); // Strong program
    });
  });

  describe('quality multiplier effect', () => {
    const student: StudentProfile = {
      major: 'Computer Science',
    } as StudentProfile;

    const baseSchool: School = {
      programs: { computer: 0.20 }, // Same program strength
    } as School;

    it('should boost score for high-quality school', async () => {
      const highQuality: School = {
        ...baseSchool,
        retention_rate: 0.98,
        four_year_graduation_rate: 0.95,
      } as School;

      const score = await calculateEnhancedProgramFit(student, highQuality);
      expect(score).toBeGreaterThan(14); // 10 * ~0.965 * 1.5
    });

    it('should reduce score for low-quality school', async () => {
      const lowQuality: School = {
        ...baseSchool,
        retention_rate: 0.60,
        four_year_graduation_rate: 0.40,
      } as School;

      const score = await calculateEnhancedProgramFit(student, lowQuality);
      expect(score).toBeLessThan(12); // 10 * 0.50
    });
  });

  describe('edge cases', () => {
    const student: StudentProfile = {
      major: 'Computer Science',
    } as StudentProfile;

    it('should handle missing programs data', async () => {
      const noPrograms: School = {
        retention_rate: 0.85,
        four_year_graduation_rate: 0.75,
      } as School;

      const score = await calculateEnhancedProgramFit(student, noPrograms);
      expect(score).toBe(0);
    });

    it('should handle missing retention/grad rate (use defaults)', async () => {
      const missingQuality: School = {
        programs: { computer: 0.25 },
      } as School;

      const score = await calculateEnhancedProgramFit(student, missingQuality);
      expect(score).toBeGreaterThan(0);
      expect(score).toBeLessThanOrEqual(20);
    });

    it('should handle missing major from student', async () => {
      const noMajor: StudentProfile = {} as StudentProfile;
      const school: School = {
        programs: { computer: 0.30 },
        retention_rate: 0.90,
        four_year_graduation_rate: 0.85,
      } as School;

      const score = await calculateEnhancedProgramFit(noMajor, school);
      expect(score).toBe(0);
    });

    it('should never return negative score', async () => {
      const badData: School = {
        programs: { computer: -0.5 }, // Invalid data
        retention_rate: -1,
        four_year_graduation_rate: -1,
      } as School;

      const score = await calculateEnhancedProgramFit(student, badData);
      expect(score).toBeGreaterThanOrEqual(0);
    });

    it('should never exceed max score of 20', async () => {
      const perfectSchool: School = {
        programs: { computer: 5.0 }, // Impossible 500%
        retention_rate: 2.0, // Impossible 200%
        four_year_graduation_rate: 2.0,
      } as School;

      const score = await calculateEnhancedProgramFit(student, perfectSchool);
      expect(score).toBeLessThanOrEqual(20);
    });
  });

  describe('multiple major variations', () => {
    it('should handle "Business Administration" → business_marketing', async () => {
      const student: StudentProfile = {
        major: 'Business Administration',
      } as StudentProfile;

      const school: School = {
        programs: { business_marketing: 0.30 },
        retention_rate: 0.88,
        four_year_graduation_rate: 0.80,
      } as School;

      const score = await calculateEnhancedProgramFit(student, school);
      expect(score).toBeGreaterThan(12);
    });

    it('should handle "Biology" → biological', async () => {
      const student: StudentProfile = {
        major: 'Biology',
      } as StudentProfile;

      const school: School = {
        programs: { biological: 0.18 },
        retention_rate: 0.92,
        four_year_graduation_rate: 0.88,
      } as School;

      const score = await calculateEnhancedProgramFit(student, school);
      expect(score).toBeGreaterThan(9);
    });
  });
});
