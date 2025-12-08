/**
 * TDD Tests: Exclude Loans from Scholarship Matching
 *
 * RED → GREEN → REFACTOR
 *
 * Requirement: Loans (federal, parent, student) should NOT appear in scholarship matching results
 * Reason: Loans must be repaid - they are not scholarships
 */

import { describe, it, expect } from 'vitest';
import { ScholarshipMatchingService } from '../ScholarshipMatchingService';

describe('🚫 Loan Exclusion from Scholarship Matching (TDD)', () => {

  const mockStudentProfile = {
    gpa: 3.7,
    satScore: 1350,
    actScore: 30,
    gradeLevel: 12,
    state: 'CA',
    familyIncome: 60000,
    firstGen: true,
  };

  describe('🔴 RED: Tests that WILL FAIL until we exclude loans', () => {

    it('should exclude Direct PLUS Loan (Parent) from matching results', () => {
      const scholarships = [
        {
          id: '1',
          name: 'Direct PLUS Loan (Parent)',
          scholarship_type: 'federal',
          amount_min: null,
          amount_max: null,
          categories: ['federal', 'loan', 'parent'],
        },
        {
          id: '2',
          name: 'Merit Scholarship',
          scholarship_type: 'merit',
          amount_min: 5000,
          amount_max: 10000,
          categories: ['merit'],
        },
      ];

      const results = ScholarshipMatchingService.matchToProfile(mockStudentProfile, scholarships);

      // Get all matched scholarships across all tiers
      const allMatched = [
        ...results.likelyAid.items,
        ...results.priorityApplications.items,
        ...results.reachOpportunities.items,
      ];

      // EXPECT: Should NOT contain any loans
      const hasLoan = allMatched.some(s => s.scholarship.name.includes('Loan'));
      expect(hasLoan).toBe(false);

      // EXPECT: Should contain the merit scholarship
      const hasMerit = allMatched.some(s => s.scholarship.name === 'Merit Scholarship');
      expect(hasMerit).toBe(true);
    });

    it('should exclude Direct Subsidized Loan from matching results', () => {
      const scholarships = [
        {
          id: '1',
          name: 'Direct Subsidized Loan',
          scholarship_type: 'federal',
          amount_min: null,
          amount_max: null,
          categories: ['federal', 'loan', 'subsidized'],
        },
        {
          id: '2',
          name: 'Pell Grant',
          scholarship_type: 'federal',
          amount_min: 500,
          amount_max: 7395,
          categories: ['federal', 'grant'],
        },
      ];

      const results = ScholarshipMatchingService.matchToProfile(mockStudentProfile, scholarships);

      const allMatched = [
        ...results.likelyAid.items,
        ...results.priorityApplications.items,
        ...results.reachOpportunities.items,
      ];

      // EXPECT: No loans in results
      const hasLoan = allMatched.some(s => s.scholarship.name.toLowerCase().includes('loan'));
      expect(hasLoan).toBe(false);

      // EXPECT: Pell Grant should be included
      const hasPell = allMatched.some(s => s.scholarship.name === 'Pell Grant');
      expect(hasPell).toBe(true);
    });

    it('should exclude Direct Unsubsidized Loan from matching results', () => {
      const scholarships = [
        {
          id: '1',
          name: 'Direct Unsubsidized Loan',
          scholarship_type: 'federal',
          amount_min: null,
          amount_max: null,
          categories: ['federal', 'loan', 'unsubsidized'],
        },
      ];

      const results = ScholarshipMatchingService.matchToProfile(mockStudentProfile, scholarships);

      const allMatched = [
        ...results.likelyAid.items,
        ...results.priorityApplications.items,
        ...results.reachOpportunities.items,
      ];

      // EXPECT: No results because only loan provided
      expect(allMatched.length).toBe(0);
    });

    it('should filter loans by checking categories array for "loan"', () => {
      const scholarships = [
        {
          id: '1',
          name: 'Some Loan Program',
          scholarship_type: 'federal',
          categories: ['federal', 'loan'], // Contains 'loan'
        },
        {
          id: '2',
          name: 'Grant Program',
          scholarship_type: 'federal',
          amount_min: 1000,
          amount_max: 5000,
          categories: ['federal', 'grant'], // Does not contain 'loan'
        },
      ];

      const results = ScholarshipMatchingService.matchToProfile(mockStudentProfile, scholarships);

      const allMatched = [
        ...results.likelyAid.items,
        ...results.priorityApplications.items,
        ...results.reachOpportunities.items,
      ];

      // EXPECT: Only grant, no loan
      expect(allMatched.length).toBeGreaterThan(0);
      const hasLoan = allMatched.some(s => s.scholarship.categories?.includes('loan'));
      expect(hasLoan).toBe(false);
    });

    it('should also check scholarship_type for "loan" keyword', () => {
      const scholarships = [
        {
          id: '1',
          name: 'Private Loan',
          scholarship_type: 'loan', // Type is 'loan'
          categories: ['private'],
        },
        {
          id: '2',
          name: 'Private Scholarship',
          scholarship_type: 'private',
          amount_min: 2000,
          amount_max: 8000,
          categories: ['private'],
        },
      ];

      const results = ScholarshipMatchingService.matchToProfile(mockStudentProfile, scholarships);

      const allMatched = [
        ...results.likelyAid.items,
        ...results.priorityApplications.items,
        ...results.reachOpportunities.items,
      ];

      // EXPECT: No loans
      const hasLoan = allMatched.some(s => s.scholarship.scholarship_type?.toLowerCase().includes('loan'));
      expect(hasLoan).toBe(false);
    });

    it('should exclude scholarships with $0 amounts', () => {
      const scholarships = [
        {
          id: '1',
          name: 'Zero Dollar Award',
          scholarship_type: 'other',
          amount_min: 0,
          amount_max: 0,
          categories: ['other'],
        },
        {
          id: '2',
          name: 'Valid Scholarship',
          scholarship_type: 'merit',
          amount_min: 1000,
          amount_max: 5000,
          categories: ['merit'],
        },
      ];

      const results = ScholarshipMatchingService.matchToProfile(mockStudentProfile, scholarships);

      const allMatched = [
        ...results.likelyAid.items,
        ...results.priorityApplications.items,
        ...results.reachOpportunities.items,
      ];

      // EXPECT: No $0 scholarships
      const hasZero = allMatched.some(s => {
        const avg = (s.scholarship.amount_min || 0) + (s.scholarship.amount_max || 0);
        return avg === 0;
      });
      expect(hasZero).toBe(false);
    });

  });

  describe('🟢 GREEN: Validation tests (should PASS immediately)', () => {

    it('should still match valid scholarships', () => {
      const scholarships = [
        {
          id: '1',
          name: 'Merit Scholarship',
          scholarship_type: 'merit',
          amount_min: 5000,
          amount_max: 10000,
          categories: ['merit'],
        },
      ];

      const results = ScholarshipMatchingService.matchToProfile(mockStudentProfile, scholarships);

      const allMatched = [
        ...results.likelyAid.items,
        ...results.priorityApplications.items,
        ...results.reachOpportunities.items,
      ];

      // Should have at least one match
      expect(allMatched.length).toBeGreaterThan(0);
    });

    it('should handle empty scholarship array', () => {
      const results = ScholarshipMatchingService.matchToProfile(mockStudentProfile, []);

      expect(results.likelyAid.items).toEqual([]);
      expect(results.priorityApplications.items).toEqual([]);
      expect(results.reachOpportunities.items).toEqual([]);
    });

  });

});
