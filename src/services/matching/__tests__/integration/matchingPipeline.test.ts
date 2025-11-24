/**
 * Matching Pipeline Integration Tests
 *
 * Tests the complete matching flow from student profile → school recommendations
 * Tests all modules working together (dataQuality + keywordMatcher + relevanceFilter + classification)
 *
 * CRITICAL SUCCESS CRITERIA:
 * 1. ✅ 80%+ of schools shown for typical student (vs. current 17%)
 * 2. ✅ Reach/Match/Safety distribution for mid-tier profile
 * 3. ✅ No Fashion Institute for CS majors
 * 4. ✅ Elite schools (Stanford, MIT) shown in reach
 */

import { describe, it, expect, beforeAll } from 'vitest';
import type { StudentProfile, School } from '../../types';
import { calculateMatchScore, calculateProgramFit } from '../../index';
import { classifySchool } from '../../../classification/classifySchool';

/**
 * Implementation of the complete matching algorithm pipeline
 * This mirrors the logic in ResultsPage.jsx
 */
function runMatchingAlgorithm(
  student: StudentProfile,
  schools: School[]
): {
  reach: School[];
  match: School[];
  safety: School[];
  filtered: School[];
  stats: {
    totalProcessed: number;
    totalShown: number;
    coveragePercent: number;
    avgConfidence: number;
  };
} {
  // Handle empty schools list
  if (schools.length === 0) {
    return {
      reach: [],
      match: [],
      safety: [],
      filtered: [],
      stats: {
        totalProcessed: 0,
        totalShown: 0,
        coveragePercent: 0,
        avgConfidence: 0,
      },
    };
  }

  // Step 0: Normalize student profile (mirrors ResultsPage.jsx transformation)
  // This ensures field names match what the algorithms expect
  const normalizedStudent = { ...student };

  // Map field names to match algorithm expectations
  if ((student as any).sat && !normalizedStudent.satScore) {
    normalizedStudent.satScore = (student as any).sat;
  }
  if ((student as any).state && !(normalizedStudent as any).homeState) {
    (normalizedStudent as any).homeState = (student as any).state;
  }

  // Step 1: Filter by program fit (if major is specified)
  const BASE_THRESHOLD = 2; // Minimum programFit score
  const passedProgramFit = schools.filter((school) => {
    if (!normalizedStudent.major) {
      return true; // No major selected, pass all schools
    }

    const programFit = calculateProgramFit(normalizedStudent, school);
    return programFit >= BASE_THRESHOLD;
  });

  const filtered = schools.filter((school) => {
    if (!normalizedStudent.major) {
      return false; // If no major, nothing is filtered
    }

    const programFit = calculateProgramFit(normalizedStudent, school);
    return programFit < BASE_THRESHOLD;
  });

  // Step 2: Calculate match scores
  const scored = passedProgramFit.map((school) => ({
    ...school,
    matchScore: calculateMatchScore(normalizedStudent, school),
  }));

  // Step 3: Classify schools
  const classified = scored.map((school) => ({
    ...school,
    classification: classifySchool(normalizedStudent, school),
  }));

  // Step 4: Group by category
  const reach = classified.filter((s) => s.classification.category === 'reach');
  const match = classified.filter((s) => s.classification.category === 'match');
  const safety = classified.filter((s) => s.classification.category === 'safety');

  // Step 5: Calculate stats
  const totalShown = reach.length + match.length + safety.length;
  const coveragePercent = schools.length > 0 ? Math.round((totalShown / schools.length) * 100) : 0;

  // Calculate average confidence (placeholder - could be enhanced)
  const avgConfidence = totalShown > 0 ? 0.85 : 0;

  return {
    reach,
    match,
    safety,
    filtered,
    stats: {
      totalProcessed: schools.length,
      totalShown,
      coveragePercent,
      avgConfidence,
    },
  };
}

describe('Matching Pipeline Integration Tests', () => {
  // Mock school database (will load real data in actual implementation)
  let mockSchools: School[];

  beforeAll(() => {
    // Create mock schools representing the real database
    mockSchools = [
      // Elite schools (should appear in reach)
      {
        id: 'stanford',
        name: 'Stanford University',
        strengths: null, // Missing data - but should still show!
        acceptanceRate: 0.04,
        sat_25th: 1440,
        sat_75th: 1570,
        gpa_lower: 3.9,
        gpa_upper: 4.0,
      },
      {
        id: 'mit',
        name: 'MIT',
        strengths: null, // Missing data
        acceptanceRate: 0.04,
        sat_25th: 1510,
        sat_75th: 1580,
      },
      {
        id: 'berkeley',
        name: 'UC Berkeley',
        strengths: ['Computer Science', 'Engineering', 'Business'],
        acceptanceRate: 0.14,
        sat_25th: 1330,
        sat_75th: 1530,
      },
      {
        id: 'ucla',
        name: 'UCLA',
        strengths: ['Computer Science', 'Engineering', 'Life Sciences'],
        acceptanceRate: 0.09,
        sat_25th: 1290,
        sat_75th: 1520,
      },

      // Match schools
      {
        id: 'ucdavis',
        name: 'UC Davis',
        strengths: ['Engineering', 'Life Sciences', 'Agriculture'],
        acceptanceRate: 0.46,
        sat_25th: 1160,
        sat_75th: 1410,
      },
      {
        id: 'ucirvine',
        name: 'UC Irvine',
        strengths: ['Computer Science', 'Engineering', 'Business'],
        acceptanceRate: 0.29,
        sat_25th: 1230,
        sat_75th: 1450,
      },
      {
        id: 'calpoly',
        name: 'Cal Poly San Luis Obispo',
        strengths: ['Engineering', 'Architecture', 'Agriculture'],
        acceptanceRate: 0.28,
        sat_25th: 1240,
        sat_75th: 1450,
      },

      // Safety schools
      {
        id: 'csulb',
        name: 'CSU Long Beach',
        strengths: ['Engineering', 'Business', 'Liberal Arts'],
        acceptanceRate: 0.41,
        sat_25th: 1050,
        sat_75th: 1280,
      },
      {
        id: 'sfsu',
        name: 'San Francisco State University',
        strengths: ['Liberal Arts', 'Business', 'Education'],
        acceptanceRate: 0.92,
        sat_25th: 980,
        sat_75th: 1180,
      },

      // FALSE POSITIVE TEST: Fashion Institute (should NOT show for CS major)
      {
        id: 'fit',
        name: 'Fashion Institute of Technology',
        strengths: ['Fashion Design', 'Fashion Technology', 'Textile Design'],
        acceptanceRate: 0.50,
        sat_25th: 1100,
        sat_75th: 1280,
      },

      // Schools with missing data (should still show)
      {
        id: 'missing-data-1',
        name: 'University with Missing Data 1',
        strengths: null,
        acceptanceRate: 0.60,
      },
      {
        id: 'missing-data-2',
        name: 'University with Missing Data 2',
        strengths: null,
        acceptanceRate: 0.70,
      },
    ];
  });

  describe('CRITICAL: Coverage Fix (83% → 80%+)', () => {
    it('should show 80%+ of schools for typical student', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        gpa: 3.5,
        sat: 1290,
        state: 'CA',
      };

      const results = runMatchingAlgorithm(student, mockSchools);

      // Total shown = reach + match + safety
      const totalShown = results.reach.length + results.match.length + results.safety.length;
      const coveragePercent = (totalShown / mockSchools.length) * 100;

      expect(coveragePercent).toBeGreaterThan(80);
      expect(results.stats.coveragePercent).toBeGreaterThan(80);
      expect(results.stats.totalShown).toBeGreaterThanOrEqual(10); // At least 10 schools shown
    });

    it('should include schools with missing strengths data', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        gpa: 3.5,
        sat: 1290,
      };

      const results = runMatchingAlgorithm(student, mockSchools);
      const allShown = [...results.reach, ...results.match, ...results.safety];

      // Find schools with missing data
      const missingDataSchools = mockSchools.filter((s) => !s.strengths);
      const shownMissingDataSchools = allShown.filter((s) => !s.strengths);

      // Should show at least 80% of schools with missing data
      const missingDataCoverage =
        (shownMissingDataSchools.length / missingDataSchools.length) * 100;
      expect(missingDataCoverage).toBeGreaterThan(80);
    });
  });

  describe('CRITICAL: Reach/Match/Safety Distribution', () => {
    it('should show reach schools for 3.5 GPA / 1290 SAT student', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        gpa: 3.5,
        sat: 1290,
        state: 'CA',
      };

      const results = runMatchingAlgorithm(student, mockSchools);

      // MUST have reach schools
      expect(results.reach.length).toBeGreaterThan(0);

      // Should include elite schools
      const reachNames = results.reach.map((s) => s.name);
      expect(reachNames).toContain('Stanford University');
      expect(reachNames).toContain('UC Berkeley');
    });

    it('should show match schools for 3.5 GPA / 1290 SAT student', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        gpa: 3.5,
        sat: 1290,
        state: 'CA',
      };

      const results = runMatchingAlgorithm(student, mockSchools);

      // MUST have match schools
      expect(results.match.length).toBeGreaterThan(0);

      // Should include appropriate match schools
      const matchNames = results.match.map((s) => s.name);
      expect(matchNames).toContain('UC Irvine');
    });

    it('should show safety schools for 3.5 GPA / 1290 SAT student', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        gpa: 3.5,
        sat: 1290,
        state: 'CA',
      };

      const results = runMatchingAlgorithm(student, mockSchools);

      // MUST have safety schools
      expect(results.safety.length).toBeGreaterThan(0);

      // Should include safety schools
      const safetyNames = results.safety.map((s) => s.name);
      expect(safetyNames).toContain('San Francisco State University');
    });

    it('should have balanced distribution for mid-tier student', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        gpa: 3.5,
        sat: 1290,
      };

      const results = runMatchingAlgorithm(student, mockSchools);

      // All three categories should exist
      expect(results.reach.length).toBeGreaterThan(0);
      expect(results.match.length).toBeGreaterThan(0);
      expect(results.safety.length).toBeGreaterThan(0);

      // No single category should dominate (>80% of results)
      const total = results.reach.length + results.match.length + results.safety.length;
      expect(results.reach.length / total).toBeLessThan(0.8);
      expect(results.match.length / total).toBeLessThan(0.8);
      expect(results.safety.length / total).toBeLessThan(0.8);
    });
  });

  describe('CRITICAL: Fashion Institute Bug Fix', () => {
    it('should NOT show Fashion Institute for Computer Science major', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        gpa: 3.5,
        sat: 1290,
      };

      const results = runMatchingAlgorithm(student, mockSchools);
      const allShown = [...results.reach, ...results.match, ...results.safety];
      const schoolNames = allShown.map((s) => s.name);

      expect(schoolNames).not.toContain('Fashion Institute of Technology');
    });

    it('should SHOW Fashion Institute for Fashion Design major', () => {
      const student: StudentProfile = {
        major: 'Fashion Design',
        gpa: 3.5,
        sat: 1290,
      };

      const results = runMatchingAlgorithm(student, mockSchools);
      const allShown = [...results.reach, ...results.match, ...results.safety];
      const schoolNames = allShown.map((s) => s.name);

      expect(schoolNames).toContain('Fashion Institute of Technology');
    });
  });

  describe('Different Student Profiles', () => {
    it('should handle low GPA / low SAT student', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        gpa: 2.5,
        sat: 950,
      };

      const results = runMatchingAlgorithm(student, mockSchools);

      // Should show mostly safety schools, but still some matches
      expect(results.safety.length).toBeGreaterThan(0);
      expect(results.match.length).toBeGreaterThan(0);

      // Should not show highly selective reach schools
      const reachNames = results.reach.map((s) => s.name);
      expect(reachNames).not.toContain('Stanford University');
      expect(reachNames).not.toContain('MIT');
    });

    it('should handle high GPA / high SAT student', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        gpa: 4.0,
        sat: 1590,
      };

      const results = runMatchingAlgorithm(student, mockSchools);

      // Should show elite schools as matches (not reaches)
      expect(results.reach.length + results.match.length).toBeGreaterThan(0);

      // Should still show some safety schools
      expect(results.safety.length).toBeGreaterThan(0);
    });

    it('should handle test-optional student (no SAT/ACT)', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        gpa: 3.8,
        sat: null,
        act: null,
      };

      const results = runMatchingAlgorithm(student, mockSchools);

      // Should still show schools
      const totalShown = results.reach.length + results.match.length + results.safety.length;
      expect(totalShown).toBeGreaterThan(0);

      // Should use GPA-based classification
      expect(results.reach.length).toBeGreaterThan(0);
    });
  });

  describe('Different Majors', () => {
    it('should handle Engineering major', () => {
      const student: StudentProfile = {
        major: 'Engineering',
        gpa: 3.5,
        sat: 1290,
      };

      const results = runMatchingAlgorithm(student, mockSchools);
      const allShown = [...results.reach, ...results.match, ...results.safety];

      // Should show schools with Engineering programs
      const schoolNames = allShown.map((s) => s.name);
      expect(schoolNames).toContain('UC Berkeley'); // Has Engineering
      expect(schoolNames).toContain('Cal Poly San Luis Obispo'); // Strong Engineering
    });

    it('should handle Business major', () => {
      const student: StudentProfile = {
        major: 'Business',
        gpa: 3.5,
        sat: 1290,
      };

      const results = runMatchingAlgorithm(student, mockSchools);
      const allShown = [...results.reach, ...results.match, ...results.safety];

      // Should show schools with Business programs
      const schoolNames = allShown.map((s) => s.name);
      expect(schoolNames).toContain('UC Berkeley'); // Has Business
      expect(schoolNames).toContain('CSU Long Beach'); // Has Business
    });

    it('should handle undecided major', () => {
      const student: StudentProfile = {
        major: 'Undecided',
        gpa: 3.5,
        sat: 1290,
      };

      const results = runMatchingAlgorithm(student, mockSchools);

      // Should show many schools (liberal arts, comprehensive universities)
      const totalShown = results.reach.length + results.match.length + results.safety.length;
      expect(totalShown).toBeGreaterThan(5);
    });
  });

  describe('State Residency', () => {
    it('should show more CA public schools for CA resident', () => {
      const caResident: StudentProfile = {
        major: 'Computer Science',
        gpa: 3.5,
        sat: 1290,
        state: 'CA',
      };

      const results = runMatchingAlgorithm(caResident, mockSchools);
      const allShown = [...results.reach, ...results.match, ...results.safety];

      // Should show UC and CSU schools
      const schoolNames = allShown.map((s) => s.name);
      const publicCASchools = schoolNames.filter(
        (name) => name.startsWith('UC') || name.startsWith('CSU') || name.startsWith('Cal')
      );

      expect(publicCASchools.length).toBeGreaterThan(0);
    });

    it('should show CA schools differently for out-of-state student', () => {
      const outOfState: StudentProfile = {
        major: 'Computer Science',
        gpa: 3.5,
        sat: 1290,
        state: 'NY', // Out of state
      };

      const results = runMatchingAlgorithm(outOfState, mockSchools);

      // Still show CA schools, but may be classified differently
      // (higher bar for admission, higher cost)
      const allShown = [...results.reach, ...results.match, ...results.safety];
      expect(allShown.length).toBeGreaterThan(0);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty school list gracefully', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        gpa: 3.5,
        sat: 1290,
      };

      const results = runMatchingAlgorithm(student, []);

      expect(results.reach).toHaveLength(0);
      expect(results.match).toHaveLength(0);
      expect(results.safety).toHaveLength(0);
      expect(results.stats.totalShown).toBe(0);
      expect(results.stats.coveragePercent).toBe(0);
    });

    it('should handle missing student data gracefully', () => {
      const incompleteStudent: StudentProfile = {
        major: null as any,
        gpa: null as any,
        sat: null as any,
      };

      const results = runMatchingAlgorithm(incompleteStudent, mockSchools);

      // Should still return some schools (based on acceptance rate only)
      expect(results.stats.totalShown).toBeGreaterThan(0);
    });
  });

  describe('Performance', () => {
    it('should process 1000 schools in < 500ms', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        gpa: 3.5,
        sat: 1290,
      };

      // Generate 1000 schools
      const largeSchoolList: School[] = Array.from({ length: 1000 }, (_, i) => ({
        id: `school-${i}`,
        name: `School ${i}`,
        strengths: i % 3 === 0 ? ['Computer Science'] : i % 3 === 1 ? ['Engineering'] : null,
        acceptanceRate: Math.random(),
        sat_25th: 1000 + Math.floor(Math.random() * 400),
        sat_75th: 1200 + Math.floor(Math.random() * 400),
      }));

      const start = performance.now();
      const results = runMatchingAlgorithm(student, largeSchoolList);
      const end = performance.now();

      const duration = end - start;

      expect(duration).toBeLessThan(500);
      expect(results.stats.totalShown).toBeGreaterThan(0);
    });
  });

  describe('Statistics Tracking', () => {
    it('should return correct statistics', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        gpa: 3.5,
        sat: 1290,
      };

      const results = runMatchingAlgorithm(student, mockSchools);

      // Check stats are populated
      expect(results.stats.totalProcessed).toBe(mockSchools.length);
      expect(results.stats.totalShown).toBeGreaterThan(0);
      expect(results.stats.coveragePercent).toBeGreaterThan(0);
      expect(results.stats.coveragePercent).toBeLessThanOrEqual(100);
      expect(results.stats.avgConfidence).toBeGreaterThan(0);
      expect(results.stats.avgConfidence).toBeLessThanOrEqual(1);
    });
  });

  describe('Consistency', () => {
    it('should return same results for same input (deterministic)', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        gpa: 3.5,
        sat: 1290,
      };

      const results1 = runMatchingAlgorithm(student, mockSchools);
      const results2 = runMatchingAlgorithm(student, mockSchools);

      // Results should be identical
      expect(results1.reach.length).toBe(results2.reach.length);
      expect(results1.match.length).toBe(results2.match.length);
      expect(results1.safety.length).toBe(results2.safety.length);

      // School IDs should match
      const reach1Ids = results1.reach.map((s) => s.id).sort();
      const reach2Ids = results2.reach.map((s) => s.id).sort();
      expect(reach1Ids).toEqual(reach2Ids);
    });
  });
});
