/**
 * Enhanced Storage Helper Utility
 *
 * Provides localStorage fallback for guest mode users with:
 * - Schema validation for ProfileFormData
 * - Data compression for large objects (>10KB)
 * - Schema migration from old to new format
 * - Storage usage monitoring
 */

import { initialFormData } from '../types/ProfileForm.types';

/**
 * Simple compression using LZ-based algorithm simulation
 * (For production, use a library like lz-string or pako)
 */
const compress = (str) => {
  try {
    // Simple Run-Length Encoding for repeated characters
    // This is a placeholder - in production use lz-string
    return str.replace(/(.)\1{2,}/g, (match, char) => {
      return `${char}${match.length}`;
    });
  } catch (error) {
    return str; // Return original if compression fails
  }
};

const decompress = (str) => {
  try {
    // Decompress Run-Length Encoding
    return str.replace(/(.)\d+/g, (match, char) => {
      const count = parseInt(match.slice(1));
      return char.repeat(count);
    });
  } catch (error) {
    return str; // Return original if decompression fails
  }
};

/**
 * Validate ProfileFormData structure
 * @param {Object} data - Data to validate
 * @returns {Object} { success: boolean, errors: string[] }
 */
const validateProfileSchema = (data) => {
  const errors = [];

  if (!data || typeof data !== 'object') {
    return { success: false, errors: ['Invalid data: must be an object'] };
  }

  // Type validations (only validate if field exists, allow partial data)
  if (data.full_name !== undefined && typeof data.full_name !== 'string') {
    errors.push('full_name must be a string');
  }

  if (data.grade !== undefined && typeof data.grade !== 'string') {
    errors.push('grade must be a string');
  }

  if (data.graduation_year !== undefined && typeof data.graduation_year !== 'number') {
    errors.push('graduation_year must be a number');
  }

  if (data.high_school !== undefined && typeof data.high_school !== 'string') {
    errors.push('high_school must be a string');
  }

  if (data.homeState !== undefined && typeof data.homeState !== 'string') {
    errors.push('homeState must be a string');
  }

  if (data.careerPath !== undefined && typeof data.careerPath !== 'string') {
    errors.push('careerPath must be a string');
  }

  if (data.major !== undefined && !Array.isArray(data.major)) {
    errors.push('major must be an array');
  }

  if (data.gpa !== undefined && data.gpa !== null && typeof data.gpa !== 'number') {
    errors.push('gpa must be a number');
  }

  if (data.testType !== undefined && typeof data.testType !== 'string') {
    errors.push('testType must be a string');
  }

  if (data.satScore !== undefined && data.satScore !== null && typeof data.satScore !== 'number') {
    errors.push('satScore must be a number');
  }

  if (data.actScore !== undefined && data.actScore !== null && typeof data.actScore !== 'number') {
    errors.push('actScore must be a number');
  }

  if (data.budget !== undefined && typeof data.budget !== 'number') {
    errors.push('budget must be a number');
  }

  if (data.preferredSize !== undefined && typeof data.preferredSize !== 'string') {
    errors.push('preferredSize must be a string');
  }

  if (data.locationPreferences !== undefined && !Array.isArray(data.locationPreferences)) {
    errors.push('locationPreferences must be an array');
  }

  if (data.firstGeneration !== undefined && typeof data.firstGeneration !== 'boolean') {
    errors.push('firstGeneration must be a boolean');
  }

  // Enum validations
  if (data.testType && !['SAT', 'ACT', 'Neither', ''].includes(data.testType)) {
    errors.push('Invalid testType value');
  }

  if (data.careerPath && !['pre-med', 'pre-law', 'engineering', 'business', 'liberal-arts', 'undecided', ''].includes(data.careerPath)) {
    errors.push('Invalid careerPath value');
  }

  if (data.preferredSize && !['small', 'medium', 'large', ''].includes(data.preferredSize)) {
    errors.push('Invalid preferredSize value');
  }

  // Range validations
  if (data.gpa !== undefined && data.gpa !== null && (data.gpa < 0 || data.gpa > 4)) {
    errors.push('gpa must be between 0 and 4');
  }

  if (data.satScore !== undefined && data.satScore !== null && (data.satScore < 400 || data.satScore > 1600)) {
    errors.push('satScore must be between 400 and 1600');
  }

  if (data.actScore !== undefined && data.actScore !== null && (data.actScore < 1 || data.actScore > 36)) {
    errors.push('actScore must be between 1 and 36');
  }

  if (data.budget !== undefined && (data.budget < 0 || data.budget > 100000)) {
    errors.push('budget must be between 0 and 100000');
  }

  return {
    success: errors.length === 0,
    errors
  };
};

export const StorageHelper = {
  /**
   * Check if user is in guest mode
   * @param {Object} user - User object from auth context
   * @returns {boolean} True if guest user
   */
  isGuest: (user) => {
    if (!user) return true;

    // 🔑 CRITICAL: Check if user has submitted email (even if not clicked magic link yet)
    const capturedEmail = localStorage.getItem('pathwise_captured_email');
    if (capturedEmail) {
      console.log('✅ StorageHelper.isGuest: User has captured email, treating as authenticated', capturedEmail);
      return false; // Treat as authenticated - bypass gates
    }

    const email = user?.email || '';
    const id = user?.id;

    // Check for guest indicators
    const isGuestEmail =
      email === 'guest-student@mypathwiz.com' ||
      email.includes('guest') ||
      email === '';

    const hasNoId = !id || id === '' || id === 'guest';

    const result = isGuestEmail || hasNoId;
    console.log('👤 StorageHelper.isGuest:', {
      result,
      userEmail: email,
      capturedEmail,
      isGuestEmail,
      hasNoId
    });

    return result;
  },

  /**
   * Save data to localStorage with pathwise- prefix
   * @param {string} key - Storage key
   * @param {any} data - Data to save (will be JSON stringified)
   * @returns {boolean} True if save successful
   */
  save: (key, data) => {
    try {
      const storageKey = `pathwise-${key}`;
      const jsonData = JSON.stringify(data);
      const dataSize = jsonData.length;

      // Compress if data is large (>10KB)
      if (dataSize > 10000) {
        const compressed = compress(jsonData);
        localStorage.setItem(storageKey, compressed);
        localStorage.setItem(`${storageKey}-compressed`, 'true');
        localStorage.setItem(`${storageKey}-original-size`, dataSize.toString());
      } else {
        localStorage.setItem(storageKey, jsonData);
      }

      localStorage.setItem(`${storageKey}-updated`, new Date().toISOString());
      console.log(`💾 Saved to localStorage: ${key}`, data);
      return true;
    } catch (error) {
      console.error(`❌ Failed to save to localStorage: ${key}`, error);
      return false;
    }
  },

  /**
   * Load data from localStorage
   * @param {string} key - Storage key (without pathwise- prefix)
   * @returns {any} Parsed data or null if not found
   */
  load: (key) => {
    try {
      const storageKey = `pathwise-${key}`;
      const data = localStorage.getItem(storageKey);

      if (!data) {
        console.log(`📦 No data found in localStorage for: ${key}`);
        return null;
      }

      // Check if data is compressed
      const isCompressed = localStorage.getItem(`${storageKey}-compressed`) === 'true';
      const jsonData = isCompressed ? decompress(data) : data;

      const parsed = JSON.parse(jsonData);
      console.log(`📦 Loaded from localStorage: ${key}`, parsed);
      return parsed;
    } catch (error) {
      console.error(`❌ Failed to load from localStorage: ${key}`, error);
      return null;
    }
  },

  /**
   * Save profile with validation
   * @param {Object} data - Profile data to save
   * @returns {Object} { success: boolean, errors: string[] }
   */
  saveProfile: (data) => {
    const validation = validateProfileSchema(data);

    if (!validation.success) {
      return validation;
    }

    // Add schema version
    const dataWithVersion = {
      ...data,
      _schemaVersion: 2
    };

    const saved = StorageHelper.save('profile', dataWithVersion);
    return {
      success: saved,
      errors: saved ? [] : ['Failed to save to localStorage']
    };
  },

  /**
   * Load profile with validation
   * @returns {Object|null} Profile data or null
   */
  loadProfile: () => {
    try {
      const data = StorageHelper.load('profile');

      if (!data) {
        return null;
      }

      // Validate loaded data
      const validation = validateProfileSchema(data);
      if (!validation.success) {
        console.error('Invalid profile data:', validation.errors);
        return null;
      }

      return data;
    } catch (error) {
      console.error('Failed to load profile:', error);
      return null;
    }
  },

  /**
   * Get compression info for a key
   * @param {string} key - Storage key
   * @returns {Object} Compression statistics
   */
  getCompressionInfo: (key) => {
    const storageKey = `pathwise-${key}`;
    const isCompressed = localStorage.getItem(`${storageKey}-compressed`) === 'true';
    const compressedSize = (localStorage.getItem(storageKey) || '').length;
    const originalSize = parseInt(localStorage.getItem(`${storageKey}-original-size`) || compressedSize);

    return {
      originalSize,
      compressedSize,
      compressionRatio: compressedSize / originalSize,
      isCompressed
    };
  },

  /**
   * Get storage usage statistics
   * @returns {Object} Storage usage info
   */
  getStorageUsage: () => {
    let used = 0;
    const keys = StorageHelper.getKeys();

    keys.forEach(key => {
      const storageKey = `pathwise-${key}`;
      const data = localStorage.getItem(storageKey);
      if (data) {
        used += data.length;
      }
    });

    // localStorage limit is typically 5-10MB, we'll assume 5MB
    const limit = 5 * 1024 * 1024; // 5MB in bytes

    return {
      used,
      available: limit - used,
      percentage: (used / limit) * 100,
      limit
    };
  },

  /**
   * Detect schema version of stored data
   * @param {string} key - Storage key
   * @returns {number} Schema version (1 = old, 2 = current)
   */
  detectSchemaVersion: (key) => {
    const data = StorageHelper.load(key);

    if (!data) {
      return 1; // Default to old schema
    }

    // Check for schema version field
    if (data._schemaVersion) {
      return data._schemaVersion;
    }

    // Check for old schema fields
    if ('name' in data || 'school' in data || 'state' in data) {
      return 1; // Old schema
    }

    // Check for new schema fields
    if ('full_name' in data || 'homeState' in data || 'high_school' in data) {
      return 2; // Current schema
    }

    return 1; // Default to old schema
  },

  /**
   * Migrate profile from old schema to new schema
   * @returns {Object} Migrated profile data
   */
  migrateProfile: () => {
    const data = StorageHelper.load('profile');

    if (!data) {
      return { ...initialFormData, _schemaVersion: 2 };
    }

    // Check if already migrated
    if (data._schemaVersion === 2) {
      return data;
    }

    // Map old fields to new fields
    const migrated = {
      ...initialFormData,
      _schemaVersion: 2
    };

    // Field mappings (old name -> new name)
    if (data.name) migrated.full_name = data.name;
    if (data.state) migrated.homeState = data.state;
    if (data.school) migrated.high_school = data.school;
    if (data.grade) migrated.grade = data.grade;
    if (data.gpa !== undefined) migrated.gpa = data.gpa;
    if (data.satScore !== undefined) migrated.satScore = data.satScore;
    if (data.actScore !== undefined) migrated.actScore = data.actScore;
    if (data.budget !== undefined) migrated.budget = data.budget;

    // Infer testType from scores
    if (data.satScore !== null && data.satScore !== undefined) {
      migrated.testType = 'SAT';
    } else if (data.actScore !== null && data.actScore !== undefined) {
      migrated.testType = 'ACT';
    } else {
      migrated.testType = 'Neither';
    }

    // Save migrated data
    StorageHelper.save('profile', migrated);

    return migrated;
  },

  /**
   * Remove specific key from localStorage
   * @param {string} key - Storage key (without pathwise- prefix)
   */
  remove: (key) => {
    try {
      const storageKey = `pathwise-${key}`;
      localStorage.removeItem(storageKey);
      localStorage.removeItem(`${storageKey}-updated`);
      localStorage.removeItem(`${storageKey}-compressed`);
      localStorage.removeItem(`${storageKey}-original-size`);
      console.log(`🗑️ Removed from localStorage: ${key}`);
    } catch (error) {
      console.error(`❌ Failed to remove from localStorage: ${key}`, error);
    }
  },

  /**
   * Clear all PathWise data from localStorage
   */
  clear: () => {
    try {
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('pathwise-')) {
          keys.push(key);
        }
      }

      keys.forEach(key => localStorage.removeItem(key));
      console.log(`🧹 Cleared ${keys.length} items from localStorage`);
    } catch (error) {
      console.error('❌ Failed to clear localStorage', error);
    }
  },

  /**
   * Get all PathWise keys from localStorage
   * @returns {string[]} Array of storage keys
   */
  getKeys: () => {
    try {
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('pathwise-')) {
          const cleanKey = key.replace('pathwise-', '');
          // Exclude metadata keys
          if (!cleanKey.endsWith('-updated') &&
              !cleanKey.endsWith('-compressed') &&
              !cleanKey.endsWith('-original-size')) {
            keys.push(cleanKey);
          }
        }
      }
      return keys;
    } catch (error) {
      console.error('❌ Failed to get keys from localStorage', error);
      return [];
    }
  },

  /**
   * Get storage info for debugging
   * @returns {Object} Storage information
   */
  getInfo: () => {
    try {
      const keys = StorageHelper.getKeys();
      const data = {};

      keys.forEach(key => {
        data[key] = StorageHelper.load(key);
      });

      return {
        keys,
        count: keys.length,
        data
      };
    } catch (error) {
      console.error('❌ Failed to get storage info', error);
      return { keys: [], count: 0, data: {} };
    }
  }
};
