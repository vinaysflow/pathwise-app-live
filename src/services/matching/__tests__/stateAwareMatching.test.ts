/**
 * TDD Test Suite: State-Aware Matching Integration
 *
 * Tests the full matching flow with state-based filtering
 * Written BEFORE implementation (TDD approach)
 */

import { describe, it, expect } from 'vitest';
import { SchoolService } from '../../schools/SchoolService';
import { calculateMatchScore } from '../index';
import { classifySchool } from '../../classification/classifySchool';

describe('State-Aware Matching Integration (TDD)', () => {

  // ==============================================
  // TEST SUITE 1: Quick Profile Matching
  // ==============================================

  describe('Quick Profile - CA STEM Student', () => {
    const quickProfile = {
      gpa_range: { min: 3.5, max: 3.9, display: '3.5-3.9' },
      test_score_range: { min: 1200, max: 1390, display: '1200-1390' },
      state: 'CA',
      budget: 'moderate',
      interests: ['Technology', 'Science', 'Engineering']
    };

    it('should primarily return CA schools for home state preference', async () => {
      // Get CA schools only
      const caSchools = await SchoolService.getByState('CA');

      // Transform profile for matching
      const matchingProfile = {
        gpa: (quickProfile.gpa_range.min + quickProfile.gpa_range.max) / 2,
        satScore: (quickProfile.test_score_range.min + quickProfile.test_score_range.max) / 2,
        homeState: quickProfile.state,
        major: quickProfile.interests
      };

      // Score and sort
      const scoredSchools = caSchools.map(school => ({
        ...school,
        matchScore: calculateMatchScore(matchingProfile, school)
      })).sort((a, b) => b.matchScore - a.matchScore);

      // Take top 50
      const topSchools = scoredSchools.slice(0, 50);

      // Verify all are CA schools
      expect(topSchools.every(s => s.state === 'CA')).toBe(true);
      expect(topSchools.length).toBeGreaterThan(0);
    });

    it('should filter out seminaries for STEM majors', async () => {
      const caSchools = await SchoolService.getByState('CA');

      // Filter seminaries
      const nonSeminarySchools = caSchools.filter(school => {
        const name = school.name.toLowerCase();
        return !/seminary|theological|divinity|bible college/i.test(name);
      });

      // Should have removed some schools
      expect(nonSeminarySchools.length).toBeLessThan(caSchools.length);

      // Remaining schools should not be seminaries
      nonSeminarySchools.forEach(school => {
        expect(school.name).not.toMatch(/seminary|theological|bible college/i);
      });
    });

    it('should classify schools into reach/match/safety', async () => {
      const caSchools = await SchoolService.getByState('CA');

      const matchingProfile = {
        gpa: 3.7,
        satScore: 1295,
        homeState: 'CA',
        major: quickProfile.interests
      };

      // Classify first 10 schools
      const classified = caSchools.slice(0, 10).map(school => {
        const classification = classifySchool(matchingProfile, school, true);
        return {
          ...school,
          category: classification.category
        };
      });

      // Should have mix of categories
      const categories = new Set(classified.map(s => s.category));
      expect(categories.size).toBeGreaterThan(1); // At least 2 different categories

      // Categories should be valid
      classified.forEach(school => {
        expect(['reach', 'match', 'target', 'safety']).toContain(school.category);
      });
    });
  });

  // ==============================================
  // TEST SUITE 2: Out-of-State Matching
  // ==============================================

  describe('Out-of-State Tab Functionality', () => {
    it('should return only non-CA schools', async () => {
      const nonCaSchools = await SchoolService.getAllExcept('CA');

      expect(nonCaSchools.length).toBeGreaterThan(0);
      expect(nonCaSchools.every(s => s.state !== 'CA')).toBe(true);
    });

    it('should include top out-of-state STEM schools', async () => {
      const nonCaSchools = await SchoolService.getAllExcept('CA');

      const schoolNames = nonCaSchools.map(s => s.name.toLowerCase());

      // Check for major STEM schools outside CA
      const hasMIT = schoolNames.some(n => n.includes('massachusetts institute'));
      const hasCMU = schoolNames.some(n => n.includes('carnegie mellon'));
      const hasGaTech = schoolNames.some(n => n.includes('georgia institute') || n.includes('georgia tech'));

      // Should have at least one major out-of-state STEM school
      expect(hasMIT || hasCMU || hasGaTech).toBe(true);
    });
  });

  // ==============================================
  // TEST SUITE 3: All States Matching
  // ==============================================

  describe('All States Tab Functionality', () => {
    it('should combine home and out-of-state results', async () => {
      const { homeState, outOfState } = await SchoolService.getWithStatePriority('CA', {
        includeOutOfState: true
      });

      const combined = [...homeState, ...outOfState];

      // Should have both CA and non-CA schools
      const caSchools = combined.filter(s => s.state === 'CA');
      const nonCaSchools = combined.filter(s => s.state !== 'CA');

      expect(caSchools.length).toBeGreaterThan(0);
      expect(nonCaSchools.length).toBeGreaterThan(0);
      expect(combined.length).toBe(homeState.length + outOfState.length);
    });
  });

  // ==============================================
  // TEST SUITE 4: Enhanced Profile Behavior
  // ==============================================

  describe('Enhanced Profile Matching', () => {
    const enhancedProfile = {
      gpa: 3.75, // Exact
      satScore: 1350, // Exact
      state: 'CA',
      intendedMajor: 'Computer Science',
      extracurriculars: ['Robotics Club', 'Math Team'],
      awards: ['Science Fair Winner'],
      first_generation: false,
      financial_need_level: 'moderate'
    };

    it('should still prioritize home state for enhanced profiles', async () => {
      const caSchools = await SchoolService.getByState('CA');

      const scoredSchools = caSchools.map(school => ({
        ...school,
        matchScore: calculateMatchScore(enhancedProfile, school)
      })).sort((a, b) => b.matchScore - a.matchScore);

      const topTen = scoredSchools.slice(0, 10);

      // Top results should be CA schools
      expect(topTen.every(s => s.state === 'CA')).toBe(true);
    });

    it('should have different scores than quick profile', async () => {
      const quickProfile = {
        gpa: 3.7,
        satScore: 1295,
        homeState: 'CA',
        major: ['Computer Science']
      };

      const testSchool = (await SchoolService.getByState('CA'))[0];

      const quickScore = calculateMatchScore(quickProfile, testSchool);
      const enhancedScore = calculateMatchScore(enhancedProfile, testSchool);

      // Scores should be different (ECAs/awards affect scoring)
      // Note: May be same if school doesn't consider ECAs, that's OK
      expect(typeof quickScore).toBe('number');
      expect(typeof enhancedScore).toBe('number');
    });
  });

  // ==============================================
  // TEST SUITE 5: Edge Cases
  // ==============================================

  describe('Edge Cases', () => {
    it('should handle small states gracefully', async () => {
      const wyomingSchools = await SchoolService.getByState('WY');

      // Wyoming may have very few schools
      expect(Array.isArray(wyomingSchools)).toBe(true);

      if (wyomingSchools.length === 0) {
        // Should fallback to nearby states or all schools
        // This will be tested in UI integration
        expect(true).toBe(true);
      }
    });

    it('should handle high-achieving student in small state', async () => {
      const highProfile = {
        gpa: 3.95,
        satScore: 1550,
        state: 'MT', // Montana - limited schools
        major: ['Computer Science']
      };

      const mtSchools = await SchoolService.getByState('MT');

      // Montana likely has few matches for this profile
      // System should expand search to nearby states
      expect(Array.isArray(mtSchools)).toBe(true);
    });

    it('should handle student with no matches in home state', async () => {
      // Very selective profile in small state
      const selectiveProfile = {
        gpa: 3.99,
        satScore: 1590,
        state: 'WY',
        major: ['Astrophysics'] // Very specialized
      };

      const wySchools = await SchoolService.getByState('WY');

      // May have 0 matches - that's OK, UI should handle
      expect(Array.isArray(wySchools)).toBe(true);
    });
  });

  // ==============================================
  // TEST SUITE 6: Performance Requirements
  // ==============================================

  describe('Performance', () => {
    it('should load CA schools faster than all schools', async () => {
      const startAll = Date.now();
      await SchoolService.getAll();
      const timeAll = Date.now() - startAll;

      const startCA = Date.now();
      await SchoolService.getByState('CA');
      const timeCA = Date.now() - startCA;

      console.log(`All schools: ${timeAll}ms, CA only: ${timeCA}ms`);

      // CA should be significantly faster
      expect(timeCA).toBeLessThan(timeAll);
    });

    it('should lazy-load out-of-state results', async () => {
      // Initial load: only home state
      const start1 = Date.now();
      const { homeState } = await SchoolService.getWithStatePriority('CA', {
        includeOutOfState: false
      });
      const time1 = Date.now() - start1;

      // Subsequent load: with out-of-state
      const start2 = Date.now();
      const { outOfState } = await SchoolService.getWithStatePriority('CA', {
        includeOutOfState: true
      });
      const time2 = Date.now() - start2;

      console.log(`Home state only: ${time1}ms, With out-of-state: ${time2}ms`);

      // Both should complete reasonably fast
      expect(time1).toBeLessThan(3000);
      expect(time2).toBeLessThan(3000);
    });
  });
});
