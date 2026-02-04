/**
 * Demographic Boost Tests
 *
 * Tests for demographic boost calculation in admission probability.
 */

import { describe, it, expect } from 'vitest';
import {
  calculateDemographicBoost,
  DEMOGRAPHIC_BOOSTS,
  MAX_DEMOGRAPHIC_BOOST,
  UNDERREPRESENTED_STATES,
  OVERREPRESENTED_STATES,
  type DemographicBoostResult,
} from '../utils/demographicBoost';
import type { StudentProfile } from '../../../types/StudentProfile.types';
import type { School } from '../../../types/School.types';

describe('calculateDemographicBoost', () => {
  const publicSchool: School = {
    name: 'State University',
    state: 'CA',
    type: 'public',
    isPublic: true,
  } as School;

  const privateSchool: School = {
    name: 'Private University',
    state: 'NY',
    type: 'private',
    isPublic: false,
  } as School;

  const selectiveSchool: School = {
    name: 'Selective University',
    state: 'CA',
    acceptanceRate: 20, // <50%, so selective
  } as School;

  describe('Zero boost scenarios', () => {
    it('should return zero boost for undefined profile', () => {
      const result = calculateDemographicBoost(undefined, publicSchool);
      expect(result.boost).toBe(0);
    });

    it('should return zero boost for null profile', () => {
      const result = calculateDemographicBoost(null, publicSchool);
      expect(result.boost).toBe(0);
    });

    it('should return zero boost for profile with no demographic factors', () => {
      const profile: StudentProfile = {
        gpa: 3.5,
        homeState: 'TX',
      };
      const result = calculateDemographicBoost(profile, publicSchool);
      expect(result.boost).toBe(0);
    });
  });

  describe('First-generation boost', () => {
    it('should return boost for first-generation student', () => {
      const profile: StudentProfile = {
        gpa: 3.5,
        firstGeneration: true,
      };
      const result = calculateDemographicBoost(profile, publicSchool);
      expect(result.breakdown.firstGen).toBe(DEMOGRAPHIC_BOOSTS.FIRST_GEN);
      expect(result.boost).toBeGreaterThan(0);
    });

    it('should detect firstGen alternative field', () => {
      const profile: StudentProfile = {
        gpa: 3.5,
        firstGen: true,
      } as any;
      const result = calculateDemographicBoost(profile, publicSchool);
      expect(result.breakdown.firstGen).toBe(DEMOGRAPHIC_BOOSTS.FIRST_GEN);
    });
  });

  describe('Geographic diversity boost', () => {
    it('should return boost for underrepresented state', () => {
      const profile: StudentProfile = {
        gpa: 3.5,
        homeState: UNDERREPRESENTED_STATES[0], // e.g., 'AK'
      };
      const result = calculateDemographicBoost(profile, publicSchool);
      expect(result.breakdown.geographic).toBe(DEMOGRAPHIC_BOOSTS.GEO_UNDERREPRESENTED);
      expect(result.boost).toBeGreaterThan(0);
    });

    it('should return penalty for overrepresented state at selective school', () => {
      const profile: StudentProfile = {
        gpa: 3.5,
        homeState: OVERREPRESENTED_STATES[0], // e.g., 'CA'
      };
      // Use out-of-state school to avoid in-state boost masking the penalty
      const outOfStateSelectiveSchool: School = {
        name: 'Selective University',
        state: 'NY', // Different state
        acceptanceRate: 20,
      } as School;
      const result = calculateDemographicBoost(profile, outOfStateSelectiveSchool);
      expect(result.breakdown.geographic).toBe(DEMOGRAPHIC_BOOSTS.GEO_OVERREPRESENTED);
      expect(result.boost).toBeLessThan(0);
    });

    it('should not penalize overrepresented state at non-selective school', () => {
      const profile: StudentProfile = {
        gpa: 3.5,
        homeState: OVERREPRESENTED_STATES[0],
      };
      const nonSelectiveSchool: School = {
        name: 'Non-Selective University',
        state: 'CA',
        acceptanceRate: 70, // >50%, not selective
      } as School;
      const result = calculateDemographicBoost(profile, nonSelectiveSchool);
      expect(result.breakdown.geographic).toBe(0);
    });
  });

  describe('In-state boost', () => {
    it('should return boost for in-state public school', () => {
      const profile: StudentProfile = {
        gpa: 3.5,
        homeState: 'CA',
      };
      const result = calculateDemographicBoost(profile, publicSchool);
      expect(result.breakdown.inState).toBe(DEMOGRAPHIC_BOOSTS.IN_STATE_PUBLIC);
      expect(result.boost).toBeGreaterThan(0);
    });

    it('should return smaller boost for in-state private school', () => {
      const profile: StudentProfile = {
        gpa: 3.5,
        homeState: 'NY',
      };
      const result = calculateDemographicBoost(profile, privateSchool);
      expect(result.breakdown.inState).toBe(DEMOGRAPHIC_BOOSTS.IN_STATE_PRIVATE);
      expect(result.boost).toBeGreaterThan(0);
      expect(result.breakdown.inState).toBeLessThan(DEMOGRAPHIC_BOOSTS.IN_STATE_PUBLIC);
    });

    it('should not return boost for out-of-state school', () => {
      const profile: StudentProfile = {
        gpa: 3.5,
        homeState: 'TX',
      };
      const result = calculateDemographicBoost(profile, publicSchool);
      expect(result.breakdown.inState).toBe(0);
    });
  });

  describe('State normalization', () => {
    it('should handle full state names', () => {
      const profile: StudentProfile = {
        gpa: 3.5,
        homeState: 'California',
      };
      const result = calculateDemographicBoost(profile, publicSchool);
      // Should recognize California as CA and apply in-state boost
      expect(result.breakdown.inState).toBeGreaterThan(0);
    });

    it('should handle lowercase state codes', () => {
      const profile: StudentProfile = {
        gpa: 3.5,
        homeState: 'ca',
      };
      const result = calculateDemographicBoost(profile, publicSchool);
      expect(result.breakdown.inState).toBeGreaterThan(0);
    });
  });

  describe('Combined boosts', () => {
    it('should combine first-gen, geographic, and in-state boosts', () => {
      const profile: StudentProfile = {
        gpa: 3.5,
        firstGeneration: true,
        homeState: UNDERREPRESENTED_STATES[0],
      };
      const inStateSchool: School = {
        name: 'State University',
        state: UNDERREPRESENTED_STATES[0],
        isPublic: true,
      } as School;
      const result = calculateDemographicBoost(profile, inStateSchool);
      expect(result.breakdown.firstGen).toBeGreaterThan(0);
      expect(result.breakdown.geographic).toBeGreaterThan(0);
      expect(result.breakdown.inState).toBeGreaterThan(0);
      expect(result.boost).toBeGreaterThan(0);
    });
  });

  describe('Maximum boost cap', () => {
    it('should cap boost at maximum (15%)', () => {
      const profile: StudentProfile = {
        gpa: 3.5,
        firstGeneration: true,
        homeState: UNDERREPRESENTED_STATES[0],
      };
      const inStateSchool: School = {
        name: 'State University',
        state: UNDERREPRESENTED_STATES[0],
        isPublic: true,
      } as School;
      const result = calculateDemographicBoost(profile, inStateSchool);
      expect(result.boost).toBeLessThanOrEqual(MAX_DEMOGRAPHIC_BOOST);
    });
  });

  describe('Explanation generation', () => {
    it('should include all applicable boosts in explanation', () => {
      const profile: StudentProfile = {
        gpa: 3.5,
        firstGeneration: true,
        homeState: 'CA',
      };
      const result = calculateDemographicBoost(profile, publicSchool);
      expect(result.explanation).toContain('Demographic boost');
      if (result.breakdown.firstGen > 0) {
        expect(result.explanation).toContain('first-generation');
      }
      if (result.breakdown.inState > 0) {
        expect(result.explanation).toContain('in-state');
      }
    });
  });
});
