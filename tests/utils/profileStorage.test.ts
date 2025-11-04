/**
 * Profile Storage Tests
 *
 * Tests for local storage utilities that handle profile form auto-save.
 *
 * Features:
 * - Save profile data to localStorage
 * - Load profile data from localStorage
 * - Clear saved profile data
 * - Check if saved data exists
 * - Get timestamp of last save
 * - Handle JSON serialization errors gracefully
 *
 * TDD: RED Phase - These tests will FAIL until we implement the utilities
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  saveProfileDraft,
  loadProfileDraft,
  clearProfileDraft,
  hasProfileDraft,
  getProfileDraftTimestamp
} from '../../src/utils/profileStorage';

describe('profileStorage', () => {
  beforeEach(() => {
    // Clear localStorage before each test (using mock from tests/setup.js)
    localStorage.clear();
  });

  describe('saveProfileDraft', () => {
    it('should save profile data to localStorage', () => {
      const profileData = {
        full_name: 'John Doe',
        grade: '11th',
        careerPath: 'engineering'
      };

      saveProfileDraft(profileData);

      const saved = localStorage.getItem('profile_draft');
      expect(saved).toBeTruthy();

      const parsed = JSON.parse(saved!);
      expect(parsed.data).toEqual(profileData);
    });

    it('should include timestamp when saving', () => {
      const profileData = { full_name: 'John Doe' };
      const beforeSave = Date.now();

      saveProfileDraft(profileData);

      const saved = localStorage.getItem('profile_draft');
      const parsed = JSON.parse(saved!);

      expect(parsed.timestamp).toBeGreaterThanOrEqual(beforeSave);
      expect(parsed.timestamp).toBeLessThanOrEqual(Date.now());
    });

    it('should overwrite existing draft', () => {
      const firstData = { full_name: 'John Doe' };
      const secondData = { full_name: 'Jane Smith' };

      saveProfileDraft(firstData);
      saveProfileDraft(secondData);

      const saved = localStorage.getItem('profile_draft');
      const parsed = JSON.parse(saved!);

      expect(parsed.data.full_name).toBe('Jane Smith');
    });

    it('should handle complex nested objects', () => {
      const profileData = {
        full_name: 'John Doe',
        major: ['Computer Science', 'Mathematics'],
        preferences: {
          location: 'urban',
          size: 'large'
        }
      };

      saveProfileDraft(profileData);

      const saved = localStorage.getItem('profile_draft');
      const parsed = JSON.parse(saved!);

      expect(parsed.data).toEqual(profileData);
    });
  });

  describe('loadProfileDraft', () => {
    it('should load saved profile data', () => {
      const profileData = {
        full_name: 'John Doe',
        grade: '11th'
      };

      saveProfileDraft(profileData);
      const loaded = loadProfileDraft();

      expect(loaded).toEqual(profileData);
    });

    it('should return null if no draft exists', () => {
      const loaded = loadProfileDraft();
      expect(loaded).toBeNull();
    });

    it('should return null if draft is corrupted JSON', () => {
      localStorage.setItem('profile_draft', 'invalid json {');
      const loaded = loadProfileDraft();
      expect(loaded).toBeNull();
    });

    it('should return null if draft has no data property', () => {
      localStorage.setItem('profile_draft', JSON.stringify({ timestamp: Date.now() }));
      const loaded = loadProfileDraft();
      expect(loaded).toBeNull();
    });
  });

  describe('clearProfileDraft', () => {
    it('should remove draft from localStorage', () => {
      const profileData = { full_name: 'John Doe' };
      saveProfileDraft(profileData);

      expect(localStorage.getItem('profile_draft')).toBeTruthy();

      clearProfileDraft();

      expect(localStorage.getItem('profile_draft')).toBeNull();
    });

    it('should not throw error if no draft exists', () => {
      expect(() => clearProfileDraft()).not.toThrow();
    });
  });

  describe('hasProfileDraft', () => {
    it('should return true when draft exists', () => {
      const profileData = { full_name: 'John Doe' };
      saveProfileDraft(profileData);

      expect(hasProfileDraft()).toBe(true);
    });

    it('should return false when no draft exists', () => {
      expect(hasProfileDraft()).toBe(false);
    });

    it('should return false when draft is corrupted', () => {
      localStorage.setItem('profile_draft', 'invalid json');
      expect(hasProfileDraft()).toBe(false);
    });
  });

  describe('getProfileDraftTimestamp', () => {
    it('should return timestamp of saved draft', () => {
      const profileData = { full_name: 'John Doe' };
      const beforeSave = Date.now();

      saveProfileDraft(profileData);

      const timestamp = getProfileDraftTimestamp();

      expect(timestamp).toBeGreaterThanOrEqual(beforeSave);
      expect(timestamp).toBeLessThanOrEqual(Date.now());
    });

    it('should return null if no draft exists', () => {
      const timestamp = getProfileDraftTimestamp();
      expect(timestamp).toBeNull();
    });

    it('should return null if draft is corrupted', () => {
      localStorage.setItem('profile_draft', 'invalid json');
      const timestamp = getProfileDraftTimestamp();
      expect(timestamp).toBeNull();
    });

    it('should return null if timestamp is missing', () => {
      localStorage.setItem('profile_draft', JSON.stringify({ data: {} }));
      const timestamp = getProfileDraftTimestamp();
      expect(timestamp).toBeNull();
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty object', () => {
      saveProfileDraft({});
      const loaded = loadProfileDraft();
      expect(loaded).toEqual({});
    });

    it('should handle null values in data', () => {
      const profileData = {
        full_name: 'John Doe',
        gpa: null,
        satScore: null
      };

      saveProfileDraft(profileData);
      const loaded = loadProfileDraft();

      expect(loaded).toEqual(profileData);
    });

    it('should handle undefined values (converted to null)', () => {
      const profileData = {
        full_name: 'John Doe',
        gpa: undefined
      };

      saveProfileDraft(profileData);
      const loaded = loadProfileDraft();

      // undefined becomes null in JSON
      expect(loaded).toHaveProperty('full_name', 'John Doe');
    });
  });
});
