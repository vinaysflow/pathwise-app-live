/**
 * StorageHelper Test Suite (TDD)
 *
 * Following strict TDD approach:
 * 1. Write failing tests first
 * 2. Implement features to pass tests
 * 3. Verify 100% coverage
 *
 * Test Coverage:
 * - Basic save/load/remove operations
 * - Schema validation for ProfileFormData
 * - Data compression for large objects (>10KB)
 * - Schema migration from old to new format
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { StorageHelper } from '../../src/utils/storage';
import { initialFormData } from '../../src/types/ProfileForm.types';

describe('StorageHelper - Basic Operations', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('save() and load()', () => {
    it('should save and load simple string data', () => {
      const result = StorageHelper.save('test-key', 'test-value');
      expect(result).toBe(true);

      const loaded = StorageHelper.load('test-key');
      expect(loaded).toBe('test-value');
    });

    it('should save and load complex objects', () => {
      const testData = {
        name: 'John Doe',
        grade: '11th',
        scores: { sat: 1400, act: 32 },
        majors: ['Computer Science', 'Mathematics']
      };

      StorageHelper.save('profile', testData);
      const loaded = StorageHelper.load('profile');

      expect(loaded).toEqual(testData);
    });

    it('should save and load arrays', () => {
      const testArray = ['item1', 'item2', 'item3'];
      StorageHelper.save('list', testArray);
      const loaded = StorageHelper.load('list');

      expect(loaded).toEqual(testArray);
    });

    it('should return null for non-existent keys', () => {
      const loaded = StorageHelper.load('non-existent-key');
      expect(loaded).toBeNull();
    });

    it('should handle null values', () => {
      StorageHelper.save('null-test', null);
      const loaded = StorageHelper.load('null-test');
      expect(loaded).toBeNull();
    });

    it('should store timestamp on save', () => {
      StorageHelper.save('timestamp-test', { data: 'test' });
      const timestamp = localStorage.getItem('pathwise-timestamp-test-updated');

      expect(timestamp).toBeTruthy();
      expect(() => new Date(timestamp)).not.toThrow();
    });
  });

  describe('remove()', () => {
    it('should remove specific key', () => {
      StorageHelper.save('to-remove', 'data');
      expect(StorageHelper.load('to-remove')).toBe('data');

      StorageHelper.remove('to-remove');
      expect(StorageHelper.load('to-remove')).toBeNull();
    });

    it('should remove timestamp along with data', () => {
      StorageHelper.save('timestamp-remove', 'data');
      StorageHelper.remove('timestamp-remove');

      const timestamp = localStorage.getItem('pathwise-timestamp-remove-updated');
      expect(timestamp).toBeNull();
    });

    it('should not throw error when removing non-existent key', () => {
      expect(() => {
        StorageHelper.remove('non-existent');
      }).not.toThrow();
    });
  });

  describe('clear()', () => {
    it('should clear all pathwise- prefixed keys', () => {
      StorageHelper.save('key1', 'value1');
      StorageHelper.save('key2', 'value2');
      StorageHelper.save('key3', 'value3');

      expect(StorageHelper.getKeys().length).toBe(3);

      StorageHelper.clear();
      expect(StorageHelper.getKeys().length).toBe(0);
    });

    it('should not clear non-pathwise keys', () => {
      localStorage.setItem('other-app-key', 'value');
      StorageHelper.save('pathwise-key', 'value');

      StorageHelper.clear();

      expect(localStorage.getItem('other-app-key')).toBe('value');
      expect(StorageHelper.load('pathwise-key')).toBeNull();
    });
  });

  describe('getKeys()', () => {
    it('should return all pathwise keys', () => {
      StorageHelper.save('profile', {});
      StorageHelper.save('schools', []);
      StorageHelper.save('preferences', {});

      const keys = StorageHelper.getKeys();
      expect(keys).toHaveLength(3);
      expect(keys).toContain('profile');
      expect(keys).toContain('schools');
      expect(keys).toContain('preferences');
    });

    it('should not include timestamp keys in list', () => {
      StorageHelper.save('test', 'data');
      const keys = StorageHelper.getKeys();

      expect(keys).not.toContain('test-updated');
    });

    it('should return empty array when no keys exist', () => {
      const keys = StorageHelper.getKeys();
      expect(keys).toEqual([]);
    });
  });

  describe('getInfo()', () => {
    it('should return storage information', () => {
      StorageHelper.save('key1', 'value1');
      StorageHelper.save('key2', { nested: 'data' });

      const info = StorageHelper.getInfo();

      expect(info).toHaveProperty('keys');
      expect(info).toHaveProperty('count');
      expect(info).toHaveProperty('data');
      expect(info.count).toBe(2);
    });
  });
});

describe('StorageHelper - Schema Validation', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('saveProfile() - NEW METHOD', () => {
    it('should validate ProfileFormData structure', () => {
      const validProfile = { ...initialFormData };
      validProfile.full_name = 'John Doe';
      validProfile.grade = '11th';

      const result = StorageHelper.saveProfile(validProfile);
      expect(result.success).toBe(true);
      expect(result.errors).toEqual([]);
    });

    it('should accept partial profile data (progressive saving)', () => {
      const partialProfile = {
        full_name: 'Jane Smith',
        grade: '12th',
        careerPath: 'engineering'
        // Other fields can be missing during wizard progression
      };

      const result = StorageHelper.saveProfile(partialProfile);
      expect(result.success).toBe(true);
    });

    it('should reject invalid field types', () => {
      const invalidProfile = {
        ...initialFormData,
        gpa: 'not-a-number', // Should be number
        grade: 13, // Should be string
        major: 'Computer Science' // Should be array
      };

      const result = StorageHelper.saveProfile(invalidProfile);
      expect(result.success).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should reject invalid enum values', () => {
      const invalidProfile = {
        ...initialFormData,
        testType: 'GRE', // Invalid - should be SAT, ACT, or Neither
        careerPath: 'invalid-path', // Invalid career path
        preferredSize: 'extra-large' // Invalid size
      };

      const result = StorageHelper.saveProfile(invalidProfile);
      expect(result.success).toBe(false);
      expect(result.errors).toContain('Invalid testType value');
    });

    it('should validate number ranges', () => {
      const invalidProfile = {
        ...initialFormData,
        gpa: 5.0, // Max is 4.0
        satScore: 2000, // Max is 1600
        actScore: 40, // Max is 36
        budget: 150000 // Max is 100000
      };

      const result = StorageHelper.saveProfile(invalidProfile);
      expect(result.success).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should provide helpful error messages', () => {
      const invalidProfile = {
        ...initialFormData,
        gpa: 'invalid'
      };

      const result = StorageHelper.saveProfile(invalidProfile);
      expect(result.success).toBe(false);
      expect(result.errors[0]).toMatch(/gpa/i);
      expect(result.errors[0]).toMatch(/number/i);
    });
  });

  describe('loadProfile() - NEW METHOD', () => {
    it('should load and validate profile data', () => {
      const validProfile = { ...initialFormData };
      validProfile.full_name = 'Test User';

      StorageHelper.saveProfile(validProfile);
      const loaded = StorageHelper.loadProfile();

      // Expect loaded data to match original plus schema version
      expect(loaded).toEqual({ ...validProfile, _schemaVersion: 2 });
    });

    it('should return null if no profile exists', () => {
      const loaded = StorageHelper.loadProfile();
      expect(loaded).toBeNull();
    });

    it('should return null if stored data is corrupted', () => {
      localStorage.setItem('pathwise-profile', 'invalid-json{');
      const loaded = StorageHelper.loadProfile();
      expect(loaded).toBeNull();
    });
  });
});

describe('StorageHelper - Data Compression', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('Compression Logic', () => {
    it('should compress data when size exceeds 10KB', () => {
      // Create large dataset (>10KB)
      const largeData = {
        schools: Array(100).fill({
          name: 'University Name',
          description: 'A'.repeat(200),
          programs: ['Program 1', 'Program 2', 'Program 3']
        })
      };

      const jsonSize = JSON.stringify(largeData).length;
      expect(jsonSize).toBeGreaterThan(10000);

      const result = StorageHelper.save('large-data', largeData);
      expect(result).toBe(true);

      // Check if compression flag was set
      const compressionFlag = localStorage.getItem('pathwise-large-data-compressed');
      expect(compressionFlag).toBe('true');

      // Verify stored data is smaller than original
      const storedData = localStorage.getItem('pathwise-large-data');
      expect(storedData.length).toBeLessThan(jsonSize);
    });

    it('should not compress small data (<10KB)', () => {
      const smallData = {
        full_name: 'John Doe',
        grade: '11th',
        gpa: 3.8
      };

      StorageHelper.save('small-data', smallData);

      const compressionFlag = localStorage.getItem('pathwise-small-data-compressed');
      expect(compressionFlag).toBeNull();
    });

    it('should decompress data on load', () => {
      const largeData = {
        schools: Array(100).fill({
          name: 'Test University',
          description: 'B'.repeat(200)
        })
      };

      StorageHelper.save('compressed-data', largeData);
      const loaded = StorageHelper.load('compressed-data');

      expect(loaded).toEqual(largeData);
    });

    it('should handle both compressed and uncompressed data', () => {
      const smallData = { name: 'Small' };
      const largeData = { data: 'X'.repeat(15000) };

      StorageHelper.save('small', smallData);
      StorageHelper.save('large', largeData);

      const loadedSmall = StorageHelper.load('small');
      const loadedLarge = StorageHelper.load('large');

      expect(loadedSmall).toEqual(smallData);
      expect(loadedLarge).toEqual(largeData);
    });

    it('should calculate compression ratio', () => {
      const largeData = { text: 'A'.repeat(20000) };

      StorageHelper.save('compression-test', largeData);
      const info = StorageHelper.getCompressionInfo('compression-test');

      expect(info).toHaveProperty('originalSize');
      expect(info).toHaveProperty('compressedSize');
      expect(info).toHaveProperty('compressionRatio');
      expect(info.compressionRatio).toBeLessThan(1); // Should be compressed
    });
  });

  describe('Storage Limits', () => {
    it('should handle localStorage quota exceeded errors', () => {
      // Mock localStorage to throw quota exceeded error
      const originalSetItem = localStorage.setItem;
      localStorage.setItem = vi.fn(() => {
        throw new DOMException('QuotaExceededError');
      });

      const result = StorageHelper.save('test', { data: 'test' });
      expect(result).toBe(false);

      // Restore original
      localStorage.setItem = originalSetItem;
    });

    it('should provide storage usage statistics', () => {
      StorageHelper.save('data1', { value: 'A'.repeat(5000) });
      StorageHelper.save('data2', { value: 'B'.repeat(5000) });

      const usage = StorageHelper.getStorageUsage();

      expect(usage).toHaveProperty('used');
      expect(usage).toHaveProperty('available');
      expect(usage).toHaveProperty('percentage');
      expect(usage.used).toBeGreaterThan(0);
    });
  });
});

describe('StorageHelper - Schema Migration', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('Version Detection', () => {
    it('should detect schema version in stored data', () => {
      const oldSchemaData = {
        name: 'John Doe',
        // Old schema (missing new fields)
      };

      localStorage.setItem('pathwise-profile', JSON.stringify(oldSchemaData));

      const version = StorageHelper.detectSchemaVersion('profile');
      expect(version).toBe(1); // Old schema
    });

    it('should recognize current schema version', () => {
      const currentSchemaData = {
        ...initialFormData,
        _schemaVersion: 2
      };

      StorageHelper.save('profile', currentSchemaData);

      const version = StorageHelper.detectSchemaVersion('profile');
      expect(version).toBe(2); // Current schema
    });
  });

  describe('Migration Logic', () => {
    it('should migrate from old schema (v1) to new schema (v2)', () => {
      // Old schema data (from alpha version)
      const oldProfile = {
        name: 'Jane Smith',
        grade: '12th',
        school: 'Test High School',
        state: 'CA',
        gpa: 3.7,
        satScore: 1350
        // Missing: careerPath, major, testType, etc.
      };

      localStorage.setItem('pathwise-profile', JSON.stringify(oldProfile));

      const migrated = StorageHelper.migrateProfile();

      expect(migrated).toHaveProperty('full_name', 'Jane Smith');
      expect(migrated).toHaveProperty('high_school', 'Test High School');
      expect(migrated).toHaveProperty('homeState', 'CA');
      expect(migrated).toHaveProperty('careerPath'); // New field with default
      expect(migrated).toHaveProperty('major'); // New field with default
      expect(migrated).toHaveProperty('testType', 'SAT'); // Inferred from satScore
    });

    it('should preserve existing data during migration', () => {
      const oldProfile = {
        name: 'Test User',
        gpa: 3.9,
        satScore: 1500
      };

      localStorage.setItem('pathwise-profile', JSON.stringify(oldProfile));

      const migrated = StorageHelper.migrateProfile();

      expect(migrated.gpa).toBe(3.9);
      expect(migrated.satScore).toBe(1500);
    });

    it('should add default values for missing fields', () => {
      const oldProfile = {
        name: 'User'
      };

      localStorage.setItem('pathwise-profile', JSON.stringify(oldProfile));

      const migrated = StorageHelper.migrateProfile();

      expect(migrated.major).toEqual([]); // Default empty array
      expect(migrated.locationPreferences).toEqual([]); // Default empty array
      expect(migrated.firstGeneration).toBe(false); // Default false
      expect(migrated.budget).toBe(50000); // Default budget
    });

    it('should mark migrated data with new schema version', () => {
      const oldProfile = { name: 'User' };
      localStorage.setItem('pathwise-profile', JSON.stringify(oldProfile));

      StorageHelper.migrateProfile();

      const stored = StorageHelper.load('profile');
      expect(stored._schemaVersion).toBe(2);
    });

    it('should not re-migrate already migrated data', () => {
      const currentProfile = {
        ...initialFormData,
        _schemaVersion: 2,
        full_name: 'Already Migrated'
      };

      StorageHelper.save('profile', currentProfile);

      const result = StorageHelper.migrateProfile();
      expect(result.full_name).toBe('Already Migrated');
      expect(result._schemaVersion).toBe(2);
    });
  });

  describe('Field Mapping', () => {
    it('should map old field names to new field names', () => {
      const oldProfile = {
        name: 'John Doe',
        state: 'NY',
        school: 'NYC High School'
      };

      localStorage.setItem('pathwise-profile', JSON.stringify(oldProfile));

      const migrated = StorageHelper.migrateProfile();

      expect(migrated.full_name).toBe('John Doe');
      expect(migrated.homeState).toBe('NY');
      expect(migrated.high_school).toBe('NYC High School');
    });

    it('should infer testType from score presence', () => {
      const profileWithSAT = { name: 'User', satScore: 1400 };
      const profileWithACT = { name: 'User', actScore: 32 };
      const profileWithNeither = { name: 'User' };

      localStorage.setItem('pathwise-profile', JSON.stringify(profileWithSAT));
      let migrated = StorageHelper.migrateProfile();
      expect(migrated.testType).toBe('SAT');

      localStorage.clear();
      localStorage.setItem('pathwise-profile', JSON.stringify(profileWithACT));
      migrated = StorageHelper.migrateProfile();
      expect(migrated.testType).toBe('ACT');

      localStorage.clear();
      localStorage.setItem('pathwise-profile', JSON.stringify(profileWithNeither));
      migrated = StorageHelper.migrateProfile();
      expect(migrated.testType).toBe('Neither');
    });
  });
});
