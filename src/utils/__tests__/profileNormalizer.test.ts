/**
 * Profile Normalizer Tests
 *
 * TDD approach - these tests define the expected behavior
 * RED → GREEN → REFACTOR
 */

import { describe, it, expect } from 'vitest';
import { normalizeProfile, assessDataQuality } from '../profileNormalizer';

describe('🔴 RED: Profile Normalizer', () => {

  // ===== QUICK SEARCH PROFILE NORMALIZATION =====

  describe('Quick Search Profile (Ranges)', () => {

    it('should convert gpa_range to midpoint gpa', () => {
      const quickProfile = {
        gpa_range: { min: 3.5, max: 3.9, display: '3.5-3.9' },
        state: 'CA'
      };

      const normalized = normalizeProfile(quickProfile);

      expect(normalized.gpa).toBe(3.7); // (3.5 + 3.9) / 2
      expect(normalized._metadata.hasExactGPA).toBe(false);
      expect(normalized._metadata.hasRangeGPA).toBe(true);
    });

    it('should convert test_score_range to midpoint satScore', () => {
      const quickProfile = {
        test_score_range: { min: 1200, max: 1390, display: '1200-1390 SAT' },
        state: 'CA'
      };

      const normalized = normalizeProfile(quickProfile);

      expect(normalized.satScore).toBe(1295); // (1200 + 1390) / 2
      expect(normalized._metadata.hasExactSAT).toBe(false);
      expect(normalized._metadata.hasRangeSAT).toBe(true);
    });

    it('should map state to homeState', () => {
      const quickProfile = {
        state: 'NY',
        gpa_range: { min: 3.0, max: 3.4 }
      };

      const normalized = normalizeProfile(quickProfile);

      expect(normalized.homeState).toBe('NY');
      expect(normalized.state).toBe('NY');
    });

    it('should preserve budget field', () => {
      const quickProfile = {
        budget: 'medium',
        state: 'TX'
      };

      const normalized = normalizeProfile(quickProfile);

      expect(normalized.budget).toBe('medium');
    });

    it('should map major_interests to major', () => {
      const quickProfile = {
        interests: ['tech', 'business'],
        state: 'CA'
      };

      const normalized = normalizeProfile(quickProfile);

      expect(normalized.major).toEqual(['tech', 'business']);
      expect(normalized.interests).toEqual(['tech', 'business']);
    });
  });

  // ===== ENHANCED PROFILE NORMALIZATION =====

  describe('Enhanced Profile (Exact Values)', () => {

    it('should preserve exact gpa value', () => {
      const enhancedProfile = {
        gpa: 3.75,
        satScore: 1350,
        state: 'CA'
      };

      const normalized = normalizeProfile(enhancedProfile);

      expect(normalized.gpa).toBe(3.75);
      expect(normalized._metadata.hasExactGPA).toBe(true);
      expect(normalized._metadata.hasRangeGPA).toBe(false);
    });

    it('should preserve exact satScore value', () => {
      const enhancedProfile = {
        gpa: 3.75,
        satScore: 1350,
        state: 'CA'
      };

      const normalized = normalizeProfile(enhancedProfile);

      expect(normalized.satScore).toBe(1350);
      expect(normalized._metadata.hasExactSAT).toBe(true);
      expect(normalized._metadata.hasRangeSAT).toBe(false);
    });

    it('should preserve all enhanced fields', () => {
      const enhancedProfile = {
        gpa: 3.8,
        satScore: 1400,
        actScore: 32,
        demographics: { ethnicity: 'Asian', gender: 'Female' },
        family_income: 75000,
        extracurriculars: ['debate', 'robotics'],
        awards: ['National Merit'],
        homeState: 'WA'
      };

      const normalized = normalizeProfile(enhancedProfile);

      expect(normalized.demographics).toEqual(enhancedProfile.demographics);
      expect(normalized.familyIncome).toBe(75000);
      expect(normalized.activities).toEqual(['debate', 'robotics']);
      expect(normalized.actScore).toBe(32);
    });
  });

  // ===== HYBRID PROFILE (BOTH RANGE AND EXACT) =====

  describe('Hybrid Profile (Range + Exact)', () => {

    it('should prefer exact gpa over range', () => {
      const hybridProfile = {
        gpa: 3.7,  // Exact value
        gpa_range: { min: 3.5, max: 3.9 },  // Range value
        state: 'CA'
      };

      const normalized = normalizeProfile(hybridProfile);

      expect(normalized.gpa).toBe(3.7); // Should use exact, not midpoint (3.7)
      expect(normalized._metadata.hasExactGPA).toBe(true);
    });

    it('should prefer exact satScore over range', () => {
      const hybridProfile = {
        satScore: 1350,
        test_score_range: { min: 1200, max: 1390 },
        state: 'CA'
      };

      const normalized = normalizeProfile(hybridProfile);

      expect(normalized.satScore).toBe(1350);
      expect(normalized._metadata.hasExactSAT).toBe(true);
    });
  });

  // ===== EDGE CASES =====

  describe('Edge Cases & Defensive Programming', () => {

    it('should handle null profile gracefully', () => {
      const normalized = normalizeProfile(null);

      expect(normalized).toBeDefined();
      expect(normalized.gpa).toBeUndefined();
      expect(normalized._metadata.dataQuality).toBe('none');
    });

    it('should handle empty profile gracefully', () => {
      const normalized = normalizeProfile({});

      expect(normalized).toBeDefined();
      expect(normalized._metadata.dataQuality).toBe('none');
    });

    it('should handle missing range min/max', () => {
      const profile = {
        gpa_range: { display: '3.5-3.9' },  // Missing min/max
        state: 'CA'
      };

      const normalized = normalizeProfile(profile);

      expect(normalized.gpa).toBeUndefined();
    });

    it('should handle test_score_range "not_taken"', () => {
      const profile = {
        test_score_range: { min: null, max: null, display: 'Not taken yet' },
        state: 'CA'
      };

      const normalized = normalizeProfile(profile);

      expect(normalized.satScore).toBeUndefined();
    });
  });

  // ===== DATA QUALITY ASSESSMENT =====

  describe('Data Quality Assessment', () => {

    it('should rate Quick Search profile as "basic"', () => {
      const quickProfile = {
        gpa_range: { min: 3.5, max: 3.9 },
        test_score_range: { min: 1200, max: 1390 },
        state: 'CA',
        interests: ['tech']
      };

      const normalized = normalizeProfile(quickProfile);

      expect(normalized._metadata.dataQuality).toBe('basic');
      expect(normalized._metadata.dataQualityScore).toBeLessThan(50);
    });

    it('should rate Enhanced Profile as "high"', () => {
      const enhancedProfile = {
        gpa: 3.7,
        satScore: 1350,
        demographics: { ethnicity: 'Asian' },
        extracurriculars: ['debate'],
        awards: ['Merit'],
        homeState: 'CA'
      };

      const normalized = normalizeProfile(enhancedProfile);

      expect(normalized._metadata.dataQuality).toBe('high');
      expect(normalized._metadata.dataQualityScore).toBeGreaterThanOrEqual(70);
    });

    it('should rate Hybrid Profile as "medium"', () => {
      const hybridProfile = {
        gpa: 3.7,  // Exact
        satScore: 1350,  // Exact
        state: 'CA'
        // Missing demographics, activities, awards
      };

      const normalized = normalizeProfile(hybridProfile);

      expect(normalized._metadata.dataQuality).toBe('medium');
      expect(normalized._metadata.dataQualityScore).toBeGreaterThanOrEqual(40);
      expect(normalized._metadata.dataQualityScore).toBeLessThan(70);
    });
  });

  // ===== BACKWARD COMPATIBILITY =====

  describe('Backward Compatibility', () => {

    it('should handle legacy profile format', () => {
      const legacyProfile = {
        gpa: 3.6,
        sat: 1300,  // Old field name
        homeState: 'CA'
      };

      const normalized = normalizeProfile(legacyProfile);

      expect(normalized.gpa).toBe(3.6);
      expect(normalized.satScore).toBe(1300);
    });

    it('should preserve all original fields', () => {
      const profile = {
        gpa: 3.7,
        customField: 'custom value',
        state: 'NY'
      };

      const normalized = normalizeProfile(profile);

      expect(normalized.customField).toBe('custom value');
    });
  });

  // ===== METADATA REQUIREMENTS =====

  describe('Metadata Generation', () => {

    it('should always include _metadata field', () => {
      const profile = { state: 'CA' };
      const normalized = normalizeProfile(profile);

      expect(normalized._metadata).toBeDefined();
      expect(normalized._metadata).toHaveProperty('dataQuality');
      expect(normalized._metadata).toHaveProperty('dataQualityScore');
      expect(normalized._metadata).toHaveProperty('hasExactGPA');
      expect(normalized._metadata).toHaveProperty('hasRangeGPA');
      expect(normalized._metadata).toHaveProperty('hasExactSAT');
      expect(normalized._metadata).toHaveProperty('hasRangeSAT');
      expect(normalized._metadata).toHaveProperty('sourceType');
    });

    it('should identify Quick Search as sourceType', () => {
      const quickProfile = {
        quick_profile: true,
        gpa_range: { min: 3.5, max: 3.9 },
        state: 'CA'
      };

      const normalized = normalizeProfile(quickProfile);

      expect(normalized._metadata.sourceType).toBe('quick');
    });

    it('should identify Enhanced Profile as sourceType', () => {
      const enhancedProfile = {
        gpa: 3.7,
        satScore: 1350,
        state: 'CA'
      };

      const normalized = normalizeProfile(enhancedProfile);

      expect(normalized._metadata.sourceType).toBe('enhanced');
    });
  });
});
