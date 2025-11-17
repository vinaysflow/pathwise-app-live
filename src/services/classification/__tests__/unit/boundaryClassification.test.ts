import { describe, it, expect } from 'vitest';
import { classifySchool } from '../../classifySchool';
import { CLASSIFICATION_THRESHOLDS } from '../../constants/classificationConstants';

describe('Classification Boundary Tests', () => {
  describe('Match vs Reach Boundary (50% threshold)', () => {
    const student = { gpa: 3.7, satScore: 1300 };

    it('should classify 51% chance as Match', () => {
      // School configured to give ~51% chance
      const school = {
        name: 'Boundary Test 51',
        acceptanceRate: 51,
        gpa25: 3.5,
        gpa75: 3.9,
        sat25: 1200,
        sat75: 1400,
      };

      const result = classifySchool(student, school);
      expect(result.category).toBe('match');
      expect(result.chance).toBeGreaterThanOrEqual(50);
    });

    it('should classify 50% chance as Match (boundary inclusive)', () => {
      const school = {
        name: 'Boundary Test 50',
        acceptanceRate: 50,
        gpa25: 3.5,
        gpa75: 3.9,
        sat25: 1200,
        sat75: 1400,
      };

      const result = classifySchool(student, school);
      expect(result.category).toBe('match');
      expect(result.chance).toBeGreaterThanOrEqual(50);
    });

    it('should classify 49% chance as Reach', () => {
      // School configured to give ~49% chance
      const school = {
        name: 'Boundary Test 49',
        acceptanceRate: 40, // Lower acceptance to push chance below 50%
        gpa25: 3.6,
        gpa75: 3.95,
        sat25: 1250,
        sat75: 1450,
      };

      const result = classifySchool(student, school);
      expect(result.category).toBe('reach');
      expect(result.chance).toBeLessThan(50);
    });

    it('should classify 45% chance as Reach (mid-range)', () => {
      const school = {
        name: 'Reach 45',
        acceptanceRate: 35,
        gpa25: 3.7,
        gpa75: 4.0,
        sat25: 1300,
        sat75: 1500,
      };

      const result = classifySchool(student, school);
      expect(result.category).toBe('reach');
      expect(result.chance).toBeLessThan(50);
    });
  });

  describe('Safety vs Match Boundary (85% threshold)', () => {
    it('should classify high chance (86%+) as Safety', () => {
      const student = { gpa: 3.9, satScore: 1450 };
      const school = {
        name: 'Safety School',
        acceptanceRate: 70,
        gpa25: 3.3,
        gpa75: 3.7,
        sat25: 1100,
        sat75: 1300,
      };

      const result = classifySchool(student, school);
      expect(result.category).toBe('safety');
      expect(result.chance).toBeGreaterThanOrEqual(85);
    });

    it('should classify 85% chance as Safety (boundary inclusive)', () => {
      const student = { gpa: 3.8, satScore: 1380 };
      const school = {
        name: 'Safety Boundary',
        acceptanceRate: 68,
        gpa25: 3.4,
        gpa75: 3.75,
        sat25: 1150,
        sat75: 1330,
      };

      const result = classifySchool(student, school);
      expect(result.category).toBe('safety');
      expect(result.chance).toBeGreaterThanOrEqual(85);
    });

    it('should classify below 85% chance as Match', () => {
      const student = { gpa: 3.7, satScore: 1320 };
      const school = {
        name: 'Match School',
        acceptanceRate: 55,
        gpa25: 3.5,
        gpa75: 3.9,
        sat25: 1250,
        sat75: 1420,
      };

      const result = classifySchool(student, school);
      expect(result.category).toBe('match');
      expect(result.chance).toBeLessThan(85);
      expect(result.chance).toBeGreaterThanOrEqual(50);
    });
  });

  describe('Documentation Consistency', () => {
    it('should match documented thresholds in constants', () => {
      // These values must match the implemented logic
      expect(CLASSIFICATION_THRESHOLDS.matchMin).toBe(50); // >= 50% = Match
      expect(CLASSIFICATION_THRESHOLDS.reachMax).toBe(50); // < 50% = Reach
      expect(CLASSIFICATION_THRESHOLDS.safetyMin).toBe(85); // >= 85% = Safety
    });
  });

  describe('Elite School Guard', () => {
    const perfectStudent = { gpa: 4.0, satScore: 1600 };

    it('should always classify elite schools (< 15% acceptance) as Reach', () => {
      const harvard = {
        name: 'Harvard University',
        acceptanceRate: 3,
        gpa25: 3.9,
        gpa75: 4.0,
        sat25: 1480,
        sat75: 1600,
      };

      const result = classifySchool(perfectStudent, harvard);
      expect(result.category).toBe('reach'); // Always reach regardless of student stats
      expect(harvard.acceptanceRate).toBeLessThan(CLASSIFICATION_THRESHOLDS.eliteGuardRate);
    });
  });
});
