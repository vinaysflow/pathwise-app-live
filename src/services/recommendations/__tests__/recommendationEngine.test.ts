/**
 * RecommendationEngine Tests
 *
 * Tests the school application recommendation logic that helps students
 * decide whether to apply to a school based on admission probability,
 * match score, and financial fit.
 */

import { describe, it, expect } from 'vitest';
import { getSchoolRecommendation } from '../recommendationEngine';
import type { School, StudentProfile } from '../../classification/types/Classification.types';

describe('RecommendationEngine', () => {
  const mockProfile: StudentProfile = {
    gpa: 3.7,
    satScore: 1300,
  };

  describe('Lottery Ticket - Very low admission chance (<10%)', () => {
    it('should recommend "Lottery Ticket" for schools with <5% admission chance', () => {
      const school = {
        name: 'Stanford University',
        acceptanceRate: 4,
        admissionProbability: 3,
        matchScore: 60,
        netCost: 15000,
      } as any;

      const result = getSchoolRecommendation(school, mockProfile);

      expect(result.label).toBe('Lottery Ticket');
      expect(result.color).toBe('red');
      expect(result.message).toContain('Apply only if');
      expect(result.message).toContain('love this school');
      expect(result.reasoning).toBeDefined();
    });

    it('should recommend "Lottery Ticket" for schools with 5-9% admission chance', () => {
      const school = {
        name: 'MIT',
        acceptanceRate: 7,
        admissionProbability: 8,
        matchScore: 65,
        netCost: 20000,
      } as any;

      const result = getSchoolRecommendation(school, mockProfile);

      expect(result.label).toBe('Lottery Ticket');
      expect(result.color).toBe('red');
    });
  });

  describe('Strong Recommend - High fit + affordable + high chance', () => {
    it('should recommend "Strong Recommend" for safety schools that are affordable', () => {
      const school = {
        name: 'State University',
        acceptanceRate: 60,
        admissionProbability: 88,
        matchScore: 75,
        netCost: 12000,
      } as any;

      const budgetProfile = { ...mockProfile, budget: 'medium' };
      const result = getSchoolRecommendation(school, budgetProfile);

      expect(result.label).toBe('Strong Recommend');
      expect(result.color).toBe('green');
      expect(result.message).toContain('Excellent fit');
      expect(result.message).toContain('affordable');
      expect(result.message).toContain('high probability');
    });

    it('should NOT recommend "Strong Recommend" if too expensive', () => {
      const school = {
        name: 'Expensive State U',
        acceptanceRate: 60,
        admissionProbability: 88,
        matchScore: 75,
        netCost: 50000, // Too expensive
      } as any;

      const budgetProfile = { ...mockProfile, budget: 'low' };
      const result = getSchoolRecommendation(school, budgetProfile);

      expect(result.label).not.toBe('Strong Recommend');
    });
  });

  describe('Good Fit - High match score (>75)', () => {
    it('should recommend "Good Fit" for schools with match score >75', () => {
      const school = {
        name: 'Good Match University',
        acceptanceRate: 45,
        admissionProbability: 55,
        matchScore: 80,
        netCost: 25000,
      } as any;

      const result = getSchoolRecommendation(school, mockProfile);

      expect(result.label).toBe('Good Fit');
      expect(result.color).toBe('blue');
      expect(result.message).toContain('Worth applying');
      expect(result.message).toContain('competitive here');
    });
  });

  describe('Consider Carefully - Default fallback', () => {
    it('should recommend "Consider Carefully" for moderate fit schools', () => {
      const school = {
        name: 'Moderate Fit University',
        acceptanceRate: 50,
        admissionProbability: 40,
        matchScore: 60,
        netCost: 30000,
      } as any;

      const result = getSchoolRecommendation(school, mockProfile);

      expect(result.label).toBe('Consider Carefully');
      expect(result.color).toBe('yellow');
      expect(result.message).toContain('Review fit dimensions');
    });
  });

  describe('Edge cases', () => {
    it('should handle missing admissionProbability (use matchScore)', () => {
      const school = {
        name: 'Unknown Probability School',
        acceptanceRate: 50,
        matchScore: 85,
        netCost: 25000,
      } as any;

      const result = getSchoolRecommendation(school, mockProfile);

      expect(result).toBeDefined();
      expect(result.label).toBeDefined();
    });

    it('should handle missing matchScore', () => {
      const school = {
        name: 'Unknown Match School',
        acceptanceRate: 50,
        admissionProbability: 60,
        netCost: 25000,
      } as any;

      const result = getSchoolRecommendation(school, mockProfile);

      expect(result).toBeDefined();
      expect(result.label).toBeDefined();
    });

    it('should handle missing budget in profile', () => {
      const school = {
        name: 'Some School',
        acceptanceRate: 60,
        admissionProbability: 88,
        matchScore: 75,
        netCost: 12000,
      } as any;

      const noBudgetProfile = { gpa: 3.7, satScore: 1300 };
      const result = getSchoolRecommendation(school, noBudgetProfile);

      expect(result).toBeDefined();
    });
  });

  describe('Priority ordering', () => {
    it('should prioritize Lottery Ticket over Strong Recommend', () => {
      const school = {
        name: 'Elite but affordable',
        acceptanceRate: 4,
        admissionProbability: 3,
        matchScore: 90,
        netCost: 10000,
      } as any;

      const result = getSchoolRecommendation(school, mockProfile);

      expect(result.label).toBe('Lottery Ticket');
    });

    it('should prioritize Strong Recommend over Good Fit', () => {
      const school = {
        name: 'Safety with great fit',
        acceptanceRate: 60,
        admissionProbability: 88,
        matchScore: 80,
        netCost: 12000,
      } as any;

      const budgetProfile = { ...mockProfile, budget: 'medium' };
      const result = getSchoolRecommendation(school, budgetProfile);

      expect(result.label).toBe('Strong Recommend');
    });
  });
});
