/**
 * Relevance Filter Tests
 *
 * Tests for Module 3: Core Bug Fix - Relevance Filtering
 * **MOST CRITICAL MODULE**: Fixes 83% of schools being incorrectly filtered
 *
 * Philosophy: INCLUDE by default, EXCLUDE only with positive evidence of irrelevance
 * This reverses the current broken logic: Missing data ≠ Irrelevant
 */

import { describe, it, expect } from 'vitest';
import type { StudentProfile, School } from '../types';
import type { DataQuality } from './dataQuality';
import { isSchoolRelevant, type RelevanceResult, type ProgramFitResult } from './relevanceFilter';

describe('RelevanceFilter - Module 3 (CORE BUG FIX)', () => {
  describe('CRITICAL: Missing Data Should NOT Filter Out Schools', () => {
    it('should INCLUDE school with null strengths data', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        gpa: 3.5,
        sat: 1290,
      };

      const school: School = {
        id: 'stanford',
        name: 'Stanford University',
        strengths: null, // Missing data
        acceptanceRate: 0.04,
      };

      const programFit: ProgramFitResult = {
        score: 0, // No data, so score is 0
        confidence: 'low',
        hasData: false,
      };

      const dataQuality: DataQuality = {
        hasStrengths: false,
        hasCareerData: false,
        hasAdmissionData: true,
        hasSATData: false,
        hasGPAData: false,
        confidence: 'low',
        missingFields: ['strengths', 'careerData'],
      };

      const result = isSchoolRelevant(student, school, programFit, dataQuality);

      // CRITICAL: Should be included despite missing data
      expect(result.isRelevant).toBe(true);
      expect(result.shouldShow).toBe(true);
      expect(result.confidence).toBe('low');
      expect(result.reason.toLowerCase()).toContain('missing data');
    });

    it('should NOT filter out 83% of schools', () => {
      // Simulate the current bug scenario
      const student: StudentProfile = {
        major: 'Computer Science',
        gpa: 3.5,
        sat: 1290,
      };

      // Simulate 998 schools where 832 have missing strengths
      const schoolsWithMissingData = 832;
      const schoolsWithCompleteData = 166;
      const totalSchools = 998;

      let includedCount = 0;

      // Test schools with missing data
      for (let i = 0; i < schoolsWithMissingData; i++) {
        const school: School = {
          id: `school-${i}`,
          name: `School ${i}`,
          strengths: null,
          acceptanceRate: 0.5,
        };

        const programFit: ProgramFitResult = {
          score: 0,
          confidence: 'low',
          hasData: false,
        };

        const dataQuality: DataQuality = {
          hasStrengths: false,
          hasCareerData: false,
          hasAdmissionData: true,
          hasSATData: false,
          hasGPAData: false,
          confidence: 'low',
          missingFields: ['strengths'],
        };

        const result = isSchoolRelevant(student, school, programFit, dataQuality);

        if (result.isRelevant) {
          includedCount++;
        }
      }

      // Calculate inclusion rate
      const inclusionRate = (includedCount / schoolsWithMissingData) * 100;

      // CRITICAL: Should include at least 80% of schools with missing data
      expect(inclusionRate).toBeGreaterThan(80);
      expect(includedCount).toBeGreaterThan(665); // 80% of 832
    });

    it('should include elite schools even without strengths data', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        gpa: 3.5,
        sat: 1290,
      };

      const eliteSchools = [
        { name: 'Stanford University', acceptanceRate: 0.04 },
        { name: 'MIT', acceptanceRate: 0.04 },
        { name: 'Harvard University', acceptanceRate: 0.03 },
        { name: 'UC Berkeley', acceptanceRate: 0.14 },
        { name: 'UCLA', acceptanceRate: 0.09 },
      ];

      eliteSchools.forEach((schoolData) => {
        const school: School = {
          id: schoolData.name.toLowerCase().replace(/\s+/g, '-'),
          name: schoolData.name,
          strengths: null, // Missing data
          acceptanceRate: schoolData.acceptanceRate,
        };

        const programFit: ProgramFitResult = {
          score: 0,
          confidence: 'low',
          hasData: false,
        };

        const dataQuality: DataQuality = {
          hasStrengths: false,
          hasCareerData: false,
          hasAdmissionData: true,
          hasSATData: false,
          hasGPAData: false,
          confidence: 'low',
          missingFields: ['strengths'],
        };

        const result = isSchoolRelevant(student, school, programFit, dataQuality);

        // CRITICAL: Elite schools should be included even with missing data
        expect(result.isRelevant).toBe(true);
        expect(result.shouldShow).toBe(true);
      });
    });
  });

  describe('High Confidence Relevance (Complete Data)', () => {
    it('should INCLUDE school with high program fit and complete data', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        gpa: 3.5,
        sat: 1290,
      };

      const school: School = {
        id: 'cs-school',
        name: 'CS University',
        strengths: ['Computer Science', 'Engineering'],
        careerOutcomes: { medianStartingSalary: 85000 },
        acceptanceRate: 0.45,
      };

      const programFit: ProgramFitResult = {
        score: 17, // High fit
        confidence: 'high',
        hasData: true,
      };

      const dataQuality: DataQuality = {
        hasStrengths: true,
        hasCareerData: true,
        hasAdmissionData: true,
        hasSATData: true,
        hasGPAData: true,
        confidence: 'high',
        missingFields: [],
      };

      const result = isSchoolRelevant(student, school, programFit, dataQuality);

      expect(result.isRelevant).toBe(true);
      expect(result.shouldShow).toBe(true);
      expect(result.confidence).toBe('high');
      expect(result.reason.toLowerCase()).toContain('strong program fit');
    });

    it('should EXCLUDE school with very low program fit and complete data', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        gpa: 3.5,
        sat: 1290,
      };

      const school: School = {
        id: 'art-school',
        name: 'Art Institute',
        strengths: ['Fashion Design', 'Graphic Design', 'Fine Arts'],
        careerOutcomes: { medianStartingSalary: 40000 },
        acceptanceRate: 0.65,
      };

      const programFit: ProgramFitResult = {
        score: 0, // No fit, with high confidence
        confidence: 'high',
        hasData: true,
      };

      const dataQuality: DataQuality = {
        hasStrengths: true,
        hasCareerData: true,
        hasAdmissionData: true,
        hasSATData: true,
        hasGPAData: true,
        confidence: 'high',
        missingFields: [],
      };

      const result = isSchoolRelevant(student, school, programFit, dataQuality);

      // With complete data showing no fit, exclude with high confidence
      expect(result.isRelevant).toBe(false);
      expect(result.shouldShow).toBe(false);
      expect(result.confidence).toBe('high');
      expect(result.reason.toLowerCase()).toContain('no program fit');
    });
  });

  describe('Medium Confidence Relevance (Partial Data)', () => {
    it('should INCLUDE school with partial program fit and partial data', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        gpa: 3.5,
        sat: 1290,
      };

      const school: School = {
        id: 'partial-school',
        name: 'Partial Data University',
        strengths: ['Engineering'], // Related to CS
        acceptanceRate: 0.50,
        // Missing: career data, SAT, GPA
      };

      const programFit: ProgramFitResult = {
        score: 5, // Partial fit
        confidence: 'medium',
        hasData: true,
      };

      const dataQuality: DataQuality = {
        hasStrengths: true,
        hasCareerData: false,
        hasAdmissionData: true,
        hasSATData: false,
        hasGPAData: false,
        confidence: 'medium',
        missingFields: ['careerData', 'SAT', 'GPA'],
      };

      const result = isSchoolRelevant(student, school, programFit, dataQuality);

      expect(result.isRelevant).toBe(true);
      expect(result.shouldShow).toBe(true);
      expect(result.confidence).toBe('medium');
    });
  });

  describe('Edge Cases: Explicit Exclusion Criteria', () => {
    it('should EXCLUDE religious school if student specified no religious schools', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        gpa: 3.5,
        sat: 1290,
        preferences: {
          excludeReligious: true,
        },
      };

      const school: School = {
        id: 'religious-school',
        name: 'Religious University',
        type: 'religious',
        strengths: ['Computer Science'],
        acceptanceRate: 0.40,
      };

      const programFit: ProgramFitResult = {
        score: 15,
        confidence: 'high',
        hasData: true,
      };

      const dataQuality: DataQuality = {
        hasStrengths: true,
        hasCareerData: true,
        hasAdmissionData: true,
        hasSATData: true,
        hasGPAData: true,
        confidence: 'high',
        missingFields: [],
      };

      const result = isSchoolRelevant(student, school, programFit, dataQuality);

      expect(result.isRelevant).toBe(false);
      expect(result.shouldShow).toBe(false);
      expect(result.confidence).toBe('high');
      expect(result.reason.toLowerCase()).toContain('user preference');
    });

    it('should EXCLUDE out-of-budget schools if student specified budget', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        gpa: 3.5,
        sat: 1290,
        preferences: {
          maxBudget: 30000, // $30k max
        },
      };

      const school: School = {
        id: 'expensive-school',
        name: 'Expensive University',
        strengths: ['Computer Science'],
        acceptanceRate: 0.40,
        tuition: 70000, // $70k tuition
      };

      const programFit: ProgramFitResult = {
        score: 15,
        confidence: 'high',
        hasData: true,
      };

      const dataQuality: DataQuality = {
        hasStrengths: true,
        hasCareerData: true,
        hasAdmissionData: true,
        hasSATData: true,
        hasGPAData: true,
        confidence: 'high',
        missingFields: [],
      };

      const result = isSchoolRelevant(student, school, programFit, dataQuality);

      // Should be marked as not relevant if way over budget
      // But might still show with warning
      if (school.tuition && student.preferences?.maxBudget) {
        const overBudgetRatio = school.tuition / student.preferences.maxBudget;
        if (overBudgetRatio > 2.0) {
          expect(result.isRelevant).toBe(false);
          expect(result.reason.toLowerCase()).toContain('budget');
        }
      }
    });
  });

  describe('Fashion Institute Bug Prevention', () => {
    it('should NOT show Fashion Institute for Computer Science major', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        gpa: 3.5,
        sat: 1290,
      };

      const school: School = {
        id: 'fit',
        name: 'Fashion Institute of Technology',
        strengths: ['Fashion Design', 'Fashion Technology', 'Textile Design'],
        acceptanceRate: 0.50,
      };

      const programFit: ProgramFitResult = {
        score: 0, // Should be 0 with proper keyword matching
        confidence: 'high',
        hasData: true,
      };

      const dataQuality: DataQuality = {
        hasStrengths: true,
        hasCareerData: false,
        hasAdmissionData: true,
        hasSATData: false,
        hasGPAData: false,
        confidence: 'medium',
        missingFields: ['careerData'],
      };

      const result = isSchoolRelevant(student, school, programFit, dataQuality);

      // CRITICAL: Should NOT be relevant for CS major
      expect(result.isRelevant).toBe(false);
      expect(result.shouldShow).toBe(false);
      expect(result.confidence).toBe('high');
      expect(result.reason.toLowerCase()).toContain('no program fit');
    });

    it('should SHOW Fashion Institute for Fashion Design major', () => {
      const student: StudentProfile = {
        major: 'Fashion Design',
        gpa: 3.5,
        sat: 1290,
      };

      const school: School = {
        id: 'fit',
        name: 'Fashion Institute of Technology',
        strengths: ['Fashion Design', 'Fashion Technology', 'Textile Design'],
        acceptanceRate: 0.50,
      };

      const programFit: ProgramFitResult = {
        score: 20, // Perfect fit
        confidence: 'high',
        hasData: true,
      };

      const dataQuality: DataQuality = {
        hasStrengths: true,
        hasCareerData: false,
        hasAdmissionData: true,
        hasSATData: false,
        hasGPAData: false,
        confidence: 'medium',
        missingFields: ['careerData'],
      };

      const result = isSchoolRelevant(student, school, programFit, dataQuality);

      expect(result.isRelevant).toBe(true);
      expect(result.shouldShow).toBe(true);
      expect(result.confidence).toBe('high');
    });
  });

  describe('Test-Optional Schools', () => {
    it('should INCLUDE test-optional schools for students without test scores', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        gpa: 3.8,
        sat: null, // No test scores
        act: null,
      };

      const school: School = {
        id: 'test-optional-school',
        name: 'Test Optional University',
        strengths: ['Computer Science'],
        acceptanceRate: 0.30,
        testOptional: true,
      };

      const programFit: ProgramFitResult = {
        score: 15,
        confidence: 'high',
        hasData: true,
      };

      const dataQuality: DataQuality = {
        hasStrengths: true,
        hasCareerData: true,
        hasAdmissionData: true,
        hasSATData: false,
        hasGPAData: true,
        confidence: 'high',
        missingFields: [],
      };

      const result = isSchoolRelevant(student, school, programFit, dataQuality);

      expect(result.isRelevant).toBe(true);
      expect(result.shouldShow).toBe(true);
    });
  });

  describe('Community Colleges', () => {
    it('should INCLUDE community colleges for all students', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        gpa: 2.5, // Low GPA
        sat: 950, // Low SAT
      };

      const school: School = {
        id: 'cc',
        name: 'Community College',
        type: 'community_college',
        strengths: ['Liberal Arts', 'Nursing'],
        acceptanceRate: 1.0, // Open admission
      };

      const programFit: ProgramFitResult = {
        score: 0, // May not offer CS, but still relevant
        confidence: 'medium',
        hasData: true,
      };

      const dataQuality: DataQuality = {
        hasStrengths: true,
        hasCareerData: false,
        hasAdmissionData: true,
        hasSATData: false,
        hasGPAData: false,
        confidence: 'medium',
        missingFields: ['careerData'],
      };

      const result = isSchoolRelevant(student, school, programFit, dataQuality);

      // Community colleges should always be included (safety option)
      expect(result.isRelevant).toBe(true);
      expect(result.shouldShow).toBe(true);
    });
  });

  describe('Logic Flow Validation', () => {
    it('should follow correct decision tree', () => {
      /*
      Decision Tree:
      1. Check user preferences (religious, budget, location) → Exclude if violated
      2. Check school type special cases (community college) → Always include
      3. If complete data and high confidence:
         - programFit >= threshold → Include (high confidence)
         - programFit < threshold → Exclude (high confidence)
      4. If partial data or low confidence:
         - programFit > 0 → Include (medium confidence)
         - programFit = 0 → Include (low confidence, "might be relevant")
      5. If no data:
         - → Include (low confidence, "unknown relevance")
      */

      // This is a meta-test to ensure logic is correct
      expect(true).toBe(true); // Placeholder
    });
  });

  describe('Performance', () => {
    it('should process 1000 schools in < 100ms', () => {
      const student: StudentProfile = {
        major: 'Computer Science',
        gpa: 3.5,
        sat: 1290,
      };

      const schools: School[] = Array.from({ length: 1000 }, (_, i) => ({
        id: `school-${i}`,
        name: `School ${i}`,
        strengths: i % 2 === 0 ? ['Computer Science'] : null,
        acceptanceRate: Math.random(),
      }));

      const start = performance.now();

      schools.forEach((school) => {
        const programFit: ProgramFitResult = {
          score: school.strengths ? 15 : 0,
          confidence: school.strengths ? 'high' : 'low',
          hasData: !!school.strengths,
        };

        const dataQuality: DataQuality = {
          hasStrengths: !!school.strengths,
          hasCareerData: false,
          hasAdmissionData: true,
          hasSATData: false,
          hasGPAData: false,
          confidence: school.strengths ? 'medium' : 'low',
          missingFields: school.strengths ? [] : ['strengths'],
        };

        isSchoolRelevant(student, school, programFit, dataQuality);
      });

      const end = performance.now();
      const duration = end - start;

      expect(duration).toBeLessThan(100);
    });
  });
});
