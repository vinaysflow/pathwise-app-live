/**
 * Data Quality Assessment Tests
 *
 * Tests for Module 1: Data Quality Handler
 * Validates proper assessment of school data completeness
 */

import { describe, it, expect } from 'vitest';
import type { School } from '../types';
import { assessDataQuality, type DataQuality } from './dataQuality';

describe('DataQuality - Module 1', () => {
  describe('Complete Data Detection', () => {
    it('should identify school with complete data', () => {
      const school: School = {
        id: 'test-1',
        name: 'Complete University',
        strengths: ['Computer Science', 'Engineering'],
        careerOutcomes: {
          medianStartingSalary: 75000,
        },
        acceptanceRate: 0.45,
        sat25: 1200,
        sat75: 1400,
        gpa25: 3.5,
        gpa75: 4.0,
      } as any;

      const result = assessDataQuality(school);

      expect(result.hasStrengths).toBe(true);
      expect(result.hasCareerData).toBe(true);
      expect(result.hasAdmissionData).toBe(true);
      expect(result.hasSATData).toBe(true);
      expect(result.hasGPAData).toBe(true);
      expect(result.confidence).toBe('high');
      expect(result.missingFields).toHaveLength(0);
    });
  });

  describe('Partial Data Detection', () => {
    it('should identify missing strengths data', () => {
      const school: School = {
        id: 'test-2',
        name: 'Partial Data University',
        strengths: null,
        careerOutcomes: {
          medianStartingSalary: 75000,
        },
        acceptanceRate: 0.45,
        sat25: 1200,
        sat75: 1400,
      };

      const result = assessDataQuality(school);

      expect(result.hasStrengths).toBe(false);
      expect(result.hasCareerData).toBe(true);
      expect(result.confidence).toBe('medium');
      expect(result.missingFields).toContain('strengths');
    });

    it('should identify missing career data', () => {
      const school: School = {
        id: 'test-3',
        name: 'No Career Data University',
        strengths: ['Computer Science'],
        careerOutcomes: null,
        acceptanceRate: 0.45,
      };

      const result = assessDataQuality(school);

      expect(result.hasStrengths).toBe(true);
      expect(result.hasCareerData).toBe(false);
      expect(result.confidence).toBe('medium');
      expect(result.missingFields).toContain('careerData');
    });

    it('should identify missing SAT data', () => {
      const school: School = {
        id: 'test-4',
        name: 'No SAT University',
        strengths: ['Computer Science'],
        acceptanceRate: 0.45,
        sat25: null,
        sat75: null,
      };

      const result = assessDataQuality(school);

      expect(result.hasSATData).toBe(false);
      expect(result.missingFields).toContain('SAT');
    });

    it('should identify missing GPA data', () => {
      const school: School = {
        id: 'test-5',
        name: 'No GPA University',
        strengths: ['Computer Science'],
        acceptanceRate: 0.45,
        gpa25: null,
        gpa75: null,
      } as any;

      const result = assessDataQuality(school);

      expect(result.hasGPAData).toBe(false);
      expect(result.missingFields).toContain('GPA');
    });
  });

  describe('Minimal Data Detection', () => {
    it('should identify school with only name and acceptance rate', () => {
      const school: School = {
        id: 'test-6',
        name: 'Minimal Data University',
        strengths: null,
        careerOutcomes: null,
        acceptanceRate: 0.45,
        sat25: null,
        sat75: null,
        gpa25: null,
        gpa75: null,
      } as any;

      const result = assessDataQuality(school);

      expect(result.hasStrengths).toBe(false);
      expect(result.hasCareerData).toBe(false);
      expect(result.hasAdmissionData).toBe(true); // Has acceptance rate
      expect(result.hasSATData).toBe(false);
      expect(result.hasGPAData).toBe(false);
      expect(result.confidence).toBe('low');
      expect(result.missingFields.length).toBeGreaterThan(2);
    });

    it('should handle completely missing data gracefully', () => {
      const school: School = {
        id: 'test-7',
        name: 'No Data University',
        strengths: null,
        careerOutcomes: null,
        acceptanceRate: null,
        sat25: null,
        sat75: null,
        gpa25: null,
        gpa75: null,
      };

      const result = assessDataQuality(school);

      expect(result.hasStrengths).toBe(false);
      expect(result.hasCareerData).toBe(false);
      expect(result.hasAdmissionData).toBe(false);
      expect(result.hasSATData).toBe(false);
      expect(result.hasGPAData).toBe(false);
      expect(result.confidence).toBe('low');
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty strengths array as missing', () => {
      const school: School = {
        id: 'test-8',
        name: 'Empty Strengths University',
        strengths: [],
        acceptanceRate: 0.45,
      };

      const result = assessDataQuality(school);

      expect(result.hasStrengths).toBe(false);
      expect(result.missingFields).toContain('strengths');
    });

    it('should handle zero values correctly', () => {
      const school: School = {
        id: 'test-9',
        name: 'Zero Values University',
        strengths: ['Computer Science'],
        careerOutcomes: {
          medianStartingSalary: 0, // Invalid but present
        },
        acceptanceRate: 0, // Very selective, but valid
      };

      const result = assessDataQuality(school);

      // 0 acceptance rate is valid (Harvard ~4% = 0.04, but 0 could be data error)
      // 0 salary is likely invalid
      expect(result.hasCareerData).toBe(false); // 0 salary should be treated as missing
      expect(result.hasAdmissionData).toBe(false); // 0 acceptance rate is suspicious
    });

    it('should handle undefined vs null consistently', () => {
      const schoolNull: School = {
        id: 'test-10a',
        name: 'Null Values',
        strengths: null,
        acceptanceRate: 0.45,
      };

      const schoolUndefined: School = {
        id: 'test-10b',
        name: 'Undefined Values',
        strengths: undefined as any,
        acceptanceRate: 0.45,
      };

      const resultNull = assessDataQuality(schoolNull);
      const resultUndefined = assessDataQuality(schoolUndefined);

      // Both should be treated identically
      expect(resultNull.hasStrengths).toBe(resultUndefined.hasStrengths);
      expect(resultNull.confidence).toBe(resultUndefined.confidence);
    });
  });

  describe('Confidence Level Logic', () => {
    it('should assign HIGH confidence when all critical data present', () => {
      const school: School = {
        id: 'test-11',
        name: 'High Confidence University',
        strengths: ['Computer Science'],
        careerOutcomes: { medianStartingSalary: 75000 },
        acceptanceRate: 0.45,
        sat25: 1200,
        sat75: 1400,
        gpa25: 3.5,
        gpa75: 4.0,
      };

      const result = assessDataQuality(school);
      expect(result.confidence).toBe('high');
    });

    it('should assign MEDIUM confidence when some data missing', () => {
      const school: School = {
        id: 'test-12',
        name: 'Medium Confidence University',
        strengths: ['Computer Science'],
        acceptanceRate: 0.45,
        // Missing: career data, SAT, GPA
      };

      const result = assessDataQuality(school);
      expect(result.confidence).toBe('medium');
    });

    it('should assign LOW confidence when most data missing', () => {
      const school: School = {
        id: 'test-13',
        name: 'Low Confidence University',
        acceptanceRate: 0.45,
        // Missing: everything else
      };

      const result = assessDataQuality(school);
      expect(result.confidence).toBe('low');
    });
  });

  describe('Real-World Scenarios', () => {
    it('should correctly assess Stanford data quality', () => {
      const stanford: School = {
        id: 'stanford',
        name: 'Stanford University',
        strengths: null, // Known issue: missing strengths
        careerOutcomes: { medianStartingSalary: 95000 },
        acceptanceRate: 0.04,
        sat25: 1440,
        sat75: 1570,
        gpa25: 3.9,
        gpa75: 4.0,
      };

      const result = assessDataQuality(stanford);

      expect(result.hasStrengths).toBe(false);
      expect(result.hasAdmissionData).toBe(true);
      expect(result.hasSATData).toBe(true);
      expect(result.hasGPAData).toBe(true);
      expect(result.confidence).toBe('medium'); // Missing strengths lowers confidence
    });

    it('should correctly assess community college data', () => {
      const communityCollege: School = {
        id: 'cc-1',
        name: 'Example Community College',
        strengths: ['Liberal Arts', 'Nursing'],
        acceptanceRate: 1.0, // Open admission
        sat25: null, // Often test-optional
        sat75: null,
        gpa25: null,
        gpa75: null,
      };

      const result = assessDataQuality(communityCollege);

      expect(result.hasStrengths).toBe(true);
      expect(result.hasAdmissionData).toBe(true);
      expect(result.confidence).toBe('medium');
    });
  });
});
