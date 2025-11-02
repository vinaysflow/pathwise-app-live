/**
 * Storage Utility - localStorage wrapper with error handling
 *
 * Single Responsibility: Safe localStorage operations
 * LEGO Brick: Reusable across entire app
 */

export const storage = {
  /**
   * Set item in localStorage
   * @param {string} key - Storage key
   * @param {any} value - Value to store (will be JSON.stringified)
   * @returns {boolean} - Success status
   */
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`Storage set error for key "${key}":`, error);
      return false;
    }
  },

  /**
   * Get item from localStorage
   * @param {string} key - Storage key
   * @returns {any|null} - Parsed value or null if not found/error
   */
  get(key) {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : null;
    } catch (error) {
      console.error(`Storage get error for key "${key}":`, error);
      return null;
    }
  },

  /**
   * Remove item from localStorage
   * @param {string} key - Storage key
   * @returns {boolean} - Success status
   */
  remove(key) {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      console.error(`Storage remove error for key "${key}":`, error);
      return false;
    }
  },

  /**
   * Clear all localStorage
   * @returns {boolean} - Success status
   */
  clear() {
    try {
      localStorage.clear();
      return true;
    } catch (error) {
      console.error('Storage clear error:', error);
      return false;
    }
  },

  /**
   * Check if key exists
   * @param {string} key - Storage key
   * @returns {boolean} - True if key exists
   */
  has(key) {
    try {
      return localStorage.getItem(key) !== null;
    } catch (error) {
      console.error(`Storage has error for key "${key}":`, error);
      return false;
    }
  },

  /**
   * Get all keys
   * @returns {string[]} - Array of all keys
   */
  keys() {
    try {
      return Object.keys(localStorage);
    } catch (error) {
      console.error('Storage keys error:', error);
      return [];
    }
  }
};

// Export for testing
if (typeof window !== 'undefined') {
  window.__storage = storage;
}
