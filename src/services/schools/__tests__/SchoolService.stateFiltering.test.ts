/**
 * TDD Test Suite: State-Aware School Filtering
 *
 * Tests for new state-based filtering methods in SchoolService
 * Written BEFORE implementation (TDD approach)
 */

import { describe, it, expect, beforeAll } from 'vitest';
import { SchoolService } from '../SchoolService';

describe('SchoolService - State Filtering (TDD)', () => {

  // ==============================================
  // TEST SUITE 1: Basic State Filtering
  // ==============================================

  describe('getByState()', () => {
    it('should return only CA schools when state is CA', async () => {
      const schools = await SchoolService.getByState('CA');

      expect(schools).toBeDefined();
      expect(Array.isArray(schools)).toBe(true);
      expect(schools.length).toBeGreaterThan(0);

      // ALL schools should be from CA
      schools.forEach(school => {
        expect(school.state).toBe('CA');
      });
    });

    it('should return only NY schools when state is NY', async () => {
      const schools = await SchoolService.getByState('NY');

      expect(schools.length).toBeGreaterThan(0);
      schools.forEach(school => {
        expect(school.state).toBe('NY');
      });
    });

    it('should be case-insensitive', async () => {
      const caUpperCase = await SchoolService.getByState('CA');
      const caLowerCase = await SchoolService.getByState('ca');

      expect(caUpperCase.length).toBe(caLowerCase.length);
    });

    it('should return empty array for invalid state', async () => {
      const schools = await SchoolService.getByState('INVALID');

      expect(schools).toEqual([]);
    });

    it('should handle small states with few schools', async () => {
      const schools = await SchoolService.getByState('WY'); // Wyoming

      expect(Array.isArray(schools)).toBe(true);
      // Wyoming may have 0-5 schools, that's OK
      expect(schools.length).toBeLessThan(20);
    });
  });

  // ==============================================
  // TEST SUITE 2: Exclude State Filtering
  // ==============================================

  describe('getAllExcept()', () => {
    it('should return non-CA schools when excluding CA', async () => {
      const schools = await SchoolService.getAllExcept('CA');

      expect(schools.length).toBeGreaterThan(0);

      // NO school should be from CA
      schools.forEach(school => {
        expect(school.state).not.toBe('CA');
      });
    });

    it('should return significantly more schools than getByState', async () => {
      const caSchools = await SchoolService.getByState('CA');
      const nonCaSchools = await SchoolService.getAllExcept('CA');

      // Out-of-state should be much larger
      expect(nonCaSchools.length).toBeGreaterThan(caSchools.length * 2);
    });

    it('should be case-insensitive', async () => {
      const excludeCA = await SchoolService.getAllExcept('CA');
      const excludeCa = await SchoolService.getAllExcept('ca');

      expect(excludeCA.length).toBe(excludeCa.length);
    });
  });

  // ==============================================
  // TEST SUITE 3: State Priority Fetching
  // ==============================================

  describe('getWithStatePriority()', () => {
    it('should return separate arrays for home and out-of-state', async () => {
      const result = await SchoolService.getWithStatePriority('CA', {
        includeOutOfState: true
      });

      expect(result).toHaveProperty('homeState');
      expect(result).toHaveProperty('outOfState');
      expect(Array.isArray(result.homeState)).toBe(true);
      expect(Array.isArray(result.outOfState)).toBe(true);
    });

    it('should have no overlap between home and out-of-state', async () => {
      const result = await SchoolService.getWithStatePriority('CA', {
        includeOutOfState: true
      });

      const homeStateIds = new Set(result.homeState.map(s => s.id));
      const outOfStateIds = new Set(result.outOfState.map(s => s.id));

      // Check for any overlap
      const overlap = [...homeStateIds].filter(id => outOfStateIds.has(id));
      expect(overlap.length).toBe(0);
    });

    it('should only load home state when includeOutOfState is false', async () => {
      const result = await SchoolService.getWithStatePriority('CA', {
        includeOutOfState: false
      });

      expect(result.homeState.length).toBeGreaterThan(0);
      expect(result.outOfState.length).toBe(0);
    });

    it('should default to not including out-of-state', async () => {
      const result = await SchoolService.getWithStatePriority('CA');

      expect(result.homeState.length).toBeGreaterThan(0);
      expect(result.outOfState.length).toBe(0);
    });
  });

  // ==============================================
  // TEST SUITE 4: Data Quality & Edge Cases
  // ==============================================

  describe('Data Quality', () => {
    it('should return schools with required fields', async () => {
      const schools = await SchoolService.getByState('CA');

      expect(schools.length).toBeGreaterThan(0);

      schools.forEach(school => {
        expect(school).toHaveProperty('id');
        expect(school).toHaveProperty('name');
        expect(school).toHaveProperty('state');
        expect(school.state).toBe('CA');
      });
    });

    it('should handle null/undefined state gracefully', async () => {
      // @ts-expect-error Testing error handling
      const resultNull = await SchoolService.getByState(null);
      expect(resultNull).toEqual([]);

      // @ts-expect-error Testing error handling
      const resultUndefined = await SchoolService.getByState(undefined);
      expect(resultUndefined).toEqual([]);
    });
  });

  // ==============================================
  // TEST SUITE 5: Performance Requirements
  // ==============================================

  describe('Performance', () => {
    it('should fetch CA schools in under 2 seconds', async () => {
      const startTime = Date.now();
      await SchoolService.getByState('CA');
      const elapsed = Date.now() - startTime;

      expect(elapsed).toBeLessThan(2000);
    });

    it('should be faster to fetch state-specific than all schools', async () => {
      const startAll = Date.now();
      await SchoolService.getAll();
      const elapsedAll = Date.now() - startAll;

      const startCA = Date.now();
      await SchoolService.getByState('CA');
      const elapsedCA = Date.now() - startCA;

      // State-specific should be at least 20% faster
      expect(elapsedCA).toBeLessThan(elapsedAll * 0.8);
    });
  });

  // ==============================================
  // TEST SUITE 6: Integration with Matching
  // ==============================================

  describe('Integration Scenarios', () => {
    it('should support typical CA STEM student flow', async () => {
      // Simulate: CA student searches for STEM schools
      const caSchools = await SchoolService.getByState('CA');

      // Should have major STEM schools
      const schoolNames = caSchools.map(s => s.name.toLowerCase());
      const hasCaltech = schoolNames.some(n => n.includes('caltech'));
      const hasHarveyMudd = schoolNames.some(n => n.includes('harvey mudd'));
      const hasStanford = schoolNames.some(n => n.includes('stanford'));

      // At least one major STEM school should be present
      expect(hasCaltech || hasHarveyMudd || hasStanford).toBe(true);

      // Should have enough schools for matching
      expect(caSchools.length).toBeGreaterThan(50);
    });

    it('should support out-of-state exploration', async () => {
      // After seeing CA results, user clicks "Out of State"
      const nonCaSchools = await SchoolService.getAllExcept('CA');

      // Should have major out-of-state schools
      const schoolNames = nonCaSchools.map(s => s.name.toLowerCase());
      const hasMIT = schoolNames.some(n => n.includes('massachusetts institute'));
      const hasCMU = schoolNames.some(n => n.includes('carnegie mellon'));

      expect(hasMIT || hasCMU).toBe(true);
      expect(nonCaSchools.length).toBeGreaterThan(500);
    });
  });
});
