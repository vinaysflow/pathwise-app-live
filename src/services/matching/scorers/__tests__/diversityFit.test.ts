/**
 * Diversity Fit Scorer Tests - Level 3 NEW Component
 *
 * TDD: Tests written FIRST, implementation follows
 *
 * This scorer uses:
 * - Level 1: getDiversityPercentage()
 * - Level 2: scoreDiversityFit()
 *
 * NEW feature using enriched demographics data from College Scorecard
 */

import { calculateDiversityFit } from '../diversityFit';
import type { StudentProfile, School } from '../../types/MatchingAlgorithm.types';

describe('calculateDiversityFit', () => {
  describe('when student has no diversity preferences', () => {
    it('should return neutral score (5 points)', () => {
      const student: StudentProfile = {
        // No diversity preferences specified
      } as StudentProfile;

      const school: School = {
        demographics: {
          race_ethnicity: {
            hispanic: 0.25,
            black: 0.15,
            asian: 0.30,
            white: 0.25
          }
        }
      } as School;

      const score = calculateDiversityFit(student, school);
      expect(score).toBe(5); // Neutral default
    });
  });

  describe('Hispanic student seeking high representation', () => {
    const hispanicStudent: StudentProfile = {
      demographics: 'Hispanic',
      // Implicitly wants to see representation
    } as StudentProfile;

    it('should score highly for schools with strong Hispanic representation (20%+)', () => {
      const school: School = {
        demographics: {
          race_ethnicity: {
            hispanic: 0.40, // 40% Hispanic
            black: 0.15,
            asian: 0.20,
            white: 0.20
          }
        }
      } as School;

      const score = calculateDiversityFit(hispanicStudent, school);
      expect(score).toBeGreaterThan(8);
      expect(score).toBeLessThanOrEqual(10);
    });

    it('should score moderately for schools with good representation (10-20%)', () => {
      const school: School = {
        demographics: {
          race_ethnicity: {
            hispanic: 0.15, // 15% Hispanic
            black: 0.10,
            asian: 0.25,
            white: 0.45
          }
        }
      } as School;

      const score = calculateDiversityFit(hispanicStudent, school);
      expect(score).toBeGreaterThan(6);
      expect(score).toBeLessThan(9);
    });

    it('should score lower for schools with low representation (<5%)', () => {
      const school: School = {
        demographics: {
          race_ethnicity: {
            hispanic: 0.03, // 3% Hispanic
            black: 0.05,
            asian: 0.15,
            white: 0.75
          }
        }
      } as School;

      const score = calculateDiversityFit(hispanicStudent, school);
      expect(score).toBeLessThan(4);
    });
  });

  describe('Black/African American student', () => {
    const blackStudent: StudentProfile = {
      demographics: 'Black',
    } as StudentProfile;

    it('should score highly for HBCUs or schools with strong Black representation', () => {
      const hbcu: School = {
        demographics: {
          race_ethnicity: {
            hispanic: 0.02,
            black: 0.85, // 85% Black (HBCU)
            asian: 0.01,
            white: 0.10
          }
        }
      } as School;

      const score = calculateDiversityFit(blackStudent, hbcu);
      expect(score).toBe(10); // Max score
    });

    it('should score moderately for diverse schools with decent representation', () => {
      const diverse: School = {
        demographics: {
          race_ethnicity: {
            hispanic: 0.20,
            black: 0.15, // 15% Black
            asian: 0.25,
            white: 0.35
          }
        }
      } as School;

      const score = calculateDiversityFit(blackStudent, diverse);
      expect(score).toBeGreaterThan(6);
      expect(score).toBeLessThan(9);
    });
  });

  describe('Asian student', () => {
    const asianStudent: StudentProfile = {
      demographics: 'Asian',
    } as StudentProfile;

    it('should score highly for schools with strong Asian representation', () => {
      const highAsian: School = {
        demographics: {
          race_ethnicity: {
            hispanic: 0.10,
            black: 0.05,
            asian: 0.45, // 45% Asian
            white: 0.35
          }
        }
      } as School;

      const score = calculateDiversityFit(asianStudent, highAsian);
      expect(score).toBe(10);
    });
  });

  describe('first-generation student', () => {
    const firstGenStudent: StudentProfile = {
      firstGeneration: true,
    } as StudentProfile;

    it('should boost score for schools with strong first-gen support (25%+)', () => {
      const firstGenFriendly: School = {
        first_generation_share: 0.35, // 35% first-gen
        demographics: {
          race_ethnicity: {
            hispanic: 0.25,
            black: 0.15,
            asian: 0.20,
            white: 0.35
          }
        }
      } as School;

      const score = calculateDiversityFit(firstGenStudent, firstGenFriendly);

      // Base neutral (5) + first-gen boost
      expect(score).toBeGreaterThan(7);
      expect(score).toBeLessThanOrEqual(10);
    });

    it('should give moderate score for schools with some first-gen students (15-25%)', () => {
      const someFirstGen: School = {
        first_generation_share: 0.20, // 20% first-gen
        demographics: {
          race_ethnicity: {
            hispanic: 0.15,
            black: 0.10,
            asian: 0.25,
            white: 0.45
          }
        }
      } as School;

      const score = calculateDiversityFit(firstGenStudent, someFirstGen);
      expect(score).toBeGreaterThan(6);
      expect(score).toBeLessThan(9);
    });

    it('should give lower score for schools with few first-gen students (<10%)', () => {
      const fewFirstGen: School = {
        first_generation_share: 0.08, // 8% first-gen
        demographics: {
          race_ethnicity: {
            hispanic: 0.10,
            black: 0.05,
            asian: 0.15,
            white: 0.65
          }
        }
      } as School;

      const score = calculateDiversityFit(firstGenStudent, fewFirstGen);
      expect(score).toBeLessThan(7);
    });
  });

  describe('combined diversity factors', () => {
    it('should score Hispanic first-gen student at Hispanic-serving institution highly', () => {
      const student: StudentProfile = {
        demographics: 'Hispanic',
        firstGeneration: true,
      } as StudentProfile;

      const hsi: School = {
        demographics: {
          race_ethnicity: {
            hispanic: 0.60, // 60% Hispanic (HSI)
            black: 0.05,
            asian: 0.10,
            white: 0.20
          }
        },
        first_generation_share: 0.45 // 45% first-gen
      } as School;

      const score = calculateDiversityFit(student, hsi);
      expect(score).toBe(10); // Perfect fit!
    });

    it('should combine ethnicity and first-gen scores appropriately', () => {
      const student: StudentProfile = {
        demographics: 'Black',
        firstGeneration: true,
      } as StudentProfile;

      const diverse: School = {
        demographics: {
          race_ethnicity: {
            hispanic: 0.20,
            black: 0.18, // Good representation
            asian: 0.22,
            white: 0.35
          }
        },
        first_generation_share: 0.30 // Strong first-gen support
      } as School;

      const score = calculateDiversityFit(student, diverse);
      expect(score).toBeGreaterThan(8);
      expect(score).toBeLessThanOrEqual(10);
    });
  });

  describe('edge cases', () => {
    it('should handle missing demographics data gracefully', () => {
      const student: StudentProfile = {
        demographics: 'Hispanic',
      } as StudentProfile;

      const noDemographics: School = {
        // No demographics field
      } as School;

      const score = calculateDiversityFit(student, noDemographics);
      expect(score).toBe(5); // Default to neutral
    });

    it('should handle null demographics', () => {
      const student: StudentProfile = {
        demographics: 'Asian',
      } as StudentProfile;

      const nullDemographics: School = {
        demographics: null
      } as School;

      const score = calculateDiversityFit(student, nullDemographics);
      expect(score).toBe(5);
    });

    it('should handle missing race_ethnicity field', () => {
      const student: StudentProfile = {
        demographics: 'Black',
      } as StudentProfile;

      const noRaceData: School = {
        demographics: {} // Empty object
      } as School;

      const score = calculateDiversityFit(student, noRaceData);
      expect(score).toBe(5);
    });

    it('should handle student with no demographic info', () => {
      const student: StudentProfile = {
        // No demographics or firstGeneration
      } as StudentProfile;

      const school: School = {
        demographics: {
          race_ethnicity: {
            hispanic: 0.25,
            black: 0.15,
            asian: 0.30,
            white: 0.25
          }
        }
      } as School;

      const score = calculateDiversityFit(student, school);
      expect(score).toBe(5); // Neutral
    });

    it('should never return negative score', () => {
      const student: StudentProfile = {
        demographics: 'Hispanic',
        firstGeneration: true,
      } as StudentProfile;

      const poorFit: School = {
        demographics: {
          race_ethnicity: {
            hispanic: 0.01, // 1% Hispanic
            black: 0.01,
            asian: 0.05,
            white: 0.90
          }
        },
        first_generation_share: 0.03 // 3% first-gen
      } as School;

      const score = calculateDiversityFit(student, poorFit);
      expect(score).toBeGreaterThanOrEqual(0);
    });

    it('should never exceed max score of 10', () => {
      const student: StudentProfile = {
        demographics: 'Hispanic',
        firstGeneration: true,
      } as StudentProfile;

      const perfect: School = {
        demographics: {
          race_ethnicity: {
            hispanic: 1.0, // 100% Hispanic (impossible but testing)
            black: 0,
            asian: 0,
            white: 0
          }
        },
        first_generation_share: 1.0 // 100% first-gen
      } as School;

      const score = calculateDiversityFit(student, perfect);
      expect(score).toBeLessThanOrEqual(10);
    });
  });

  describe('different demographic labels', () => {
    it('should handle "African American" as well as "Black"', () => {
      const student1: StudentProfile = {
        demographics: 'Black',
      } as StudentProfile;

      const student2: StudentProfile = {
        demographics: 'African American',
      } as StudentProfile;

      const school: School = {
        demographics: {
          race_ethnicity: {
            black: 0.25
          }
        }
      } as School;

      const score1 = calculateDiversityFit(student1, school);
      const score2 = calculateDiversityFit(student2, school);

      expect(score1).toBe(score2); // Should be same
    });

    it('should handle case-insensitive demographics', () => {
      const student: StudentProfile = {
        demographics: 'HISPANIC',
      } as StudentProfile;

      const school: School = {
        demographics: {
          race_ethnicity: {
            hispanic: 0.30
          }
        }
      } as School;

      const score = calculateDiversityFit(student, school);
      expect(score).toBeGreaterThan(5); // Should still match
    });
  });
});
