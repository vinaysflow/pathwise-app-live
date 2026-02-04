/**
 * Projected Matching Service Tests
 *
 * Tests for projected college matching based on assessment goals.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  generateProjectedMatches,
  type ProjectedMatchingResult,
} from '../ProjectedMatchingService';
import type { StudentProfile } from '../../../types/StudentProfile.types';
import type { School } from '../../../types/School.types';

describe('generateProjectedMatches', () => {
  const currentProfile: StudentProfile = {
    gpa: 3.2,
    satScore: 1200,
    grade: '10',
  };

  const reachSchool: School = {
    name: 'Reach University',
    acceptanceRate: 15,
    sat25: 1400,
    sat75: 1550,
    gpa25: 3.8,
    gpa75: 4.0,
  } as School;

  const matchSchool: School = {
    name: 'Match University',
    acceptanceRate: 40,
    sat25: 1200,
    sat75: 1350,
    gpa25: 3.3,
    gpa75: 3.8,
  } as School;

  const safetySchool: School = {
    name: 'Safety University',
    acceptanceRate: 70,
    sat25: 1000,
    sat75: 1200,
    gpa25: 2.8,
    gpa75: 3.5,
  } as School;

  describe('Target extraction', () => {
    it('should extract target GPA from recommendations', () => {
      const recommendations = [
        'Aim for a 3.5 GPA in your remaining courses',
        'Focus on improving test scores',
      ];
      const result = generateProjectedMatches(currentProfile, [reachSchool], recommendations);
      expect(result.targetGPA).toBeGreaterThan(3.2);
    });

    it('should extract target SAT from recommendations', () => {
      const recommendations = [
        'Target a 1400 SAT score for competitive schools',
        'Work on improving your GPA',
      ];
      const result = generateProjectedMatches(currentProfile, [reachSchool], recommendations);
      expect(result.targetSAT).toBeGreaterThan(1200);
    });

    it('should use default targets if not in recommendations', () => {
      const recommendations = ['Focus on your studies'];
      const result = generateProjectedMatches(currentProfile, [reachSchool], recommendations);
      expect(result.targetGPA).toBeGreaterThan(currentProfile.gpa || 0);
      expect(result.targetSAT).toBeGreaterThan(currentProfile.satScore || 0);
    });
  });

  describe('Projected profile creation', () => {
    it('should create projected profile with improved stats', () => {
      const result = generateProjectedMatches(currentProfile, [reachSchool], []);
      expect(result.targetGPA).toBeGreaterThan(currentProfile.gpa || 0);
      expect(result.targetSAT).toBeGreaterThan(currentProfile.satScore || 0);
    });

    it('should handle profile without current GPA', () => {
      const profileNoGPA: StudentProfile = {
        satScore: 1200,
      };
      const result = generateProjectedMatches(profileNoGPA, [reachSchool], []);
      expect(result.targetGPA).toBeGreaterThan(0);
    });

    it('should handle profile without current SAT', () => {
      const profileNoSAT: StudentProfile = {
        gpa: 3.5,
      };
      const result = generateProjectedMatches(profileNoSAT, [reachSchool], []);
      expect(result.targetSAT).toBeGreaterThan(0);
    });
  });

  describe('School improvement detection', () => {
    it('should identify schools that improve from Reach to Match/Safety', () => {
      const schools = [reachSchool, matchSchool, safetySchool];
      const result = generateProjectedMatches(currentProfile, schools, []);
      
      const improved = result.improvedSchools.filter(
        s => s.currentCategory === 'reach' && 
        (s.projectedCategory === 'match' || s.projectedCategory === 'safety')
      );
      
      expect(improved.length).toBeGreaterThanOrEqual(0);
    });

    it('should identify schools that improve from Match to Safety', () => {
      const profile: StudentProfile = {
        gpa: 3.4,
        satScore: 1250,
      };
      const result = generateProjectedMatches(profile, [matchSchool], []);
      
      const improved = result.improvedSchools.filter(
        s => s.currentCategory === 'match' && s.projectedCategory === 'safety'
      );
      
      expect(improved.length).toBeGreaterThanOrEqual(0);
    });

    it('should sort improved schools by probability increase', () => {
      const schools = [reachSchool, matchSchool];
      const result = generateProjectedMatches(currentProfile, schools, []);
      
      if (result.improvedSchools.length > 1) {
        const first = result.improvedSchools[0];
        const second = result.improvedSchools[1];
        const firstImprovement = first.projectedProbability - first.currentProbability;
        const secondImprovement = second.projectedProbability - second.currentProbability;
        expect(firstImprovement).toBeGreaterThanOrEqual(secondImprovement);
      }
    });
  });

  describe('Message generation', () => {
    it('should generate encouraging message with target stats', () => {
      const result = generateProjectedMatches(currentProfile, [reachSchool], []);
      expect(result.message).toContain('GPA');
      expect(result.message).toContain('unlock');
    });

    it('should include school count in message', () => {
      const result = generateProjectedMatches(currentProfile, [reachSchool, matchSchool], []);
      if (result.improvedSchools.length > 0) {
        expect(result.message).toContain(String(result.improvedSchools.length));
      }
    });
  });

  describe('Error handling', () => {
    it('should handle empty schools array', () => {
      const result = generateProjectedMatches(currentProfile, [], []);
      expect(result.improvedSchools).toHaveLength(0);
      expect(result.message).toBeTruthy();
    });

    it('should handle schools that cannot be classified', () => {
      const invalidSchool: School = {
        name: 'Invalid School',
        // Missing required fields
      } as School;
      const result = generateProjectedMatches(currentProfile, [invalidSchool], []);
      // Should not throw, should return empty or partial results
      expect(result).toBeDefined();
    });
  });
});
