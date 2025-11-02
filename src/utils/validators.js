/**
 * Validators Utility - Input validation logic
 *
 * Single Responsibility: Validation functions
 * LEGO Brick: Reusable validation across all forms
 */

export const validators = {
  /**
   * Validate email format
   * @param {string} email - Email to validate
   * @returns {boolean} - True if valid email
   */
  isEmail(email) {
    if (!email || typeof email !== 'string') return false;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email.trim());
  },

  /**
   * Validate GPA (0.0 - 4.0 scale)
   * @param {string|number} gpa - GPA to validate
   * @returns {boolean} - True if valid GPA
   */
  isGPA(gpa) {
    const num = parseFloat(gpa);
    return !isNaN(num) && num >= 0 && num <= 4.0;
  },

  /**
   * Validate weighted GPA (0.0 - 5.0 scale)
   * @param {string|number} gpa - Weighted GPA to validate
   * @returns {boolean} - True if valid weighted GPA
   */
  isWeightedGPA(gpa) {
    const num = parseFloat(gpa);
    return !isNaN(num) && num >= 0 && num <= 5.0;
  },

  /**
   * Validate SAT score (400 - 1600)
   * @param {string|number} score - SAT score to validate
   * @returns {boolean} - True if valid SAT score
   */
  isSAT(score) {
    if (!score) return true; // Optional field
    const num = parseInt(score);
    return !isNaN(num) && num >= 400 && num <= 1600 && num % 10 === 0; // SAT scores are multiples of 10
  },

  /**
   * Validate ACT score (1 - 36)
   * @param {string|number} score - ACT score to validate
   * @returns {boolean} - True if valid ACT score
   */
  isACT(score) {
    if (!score) return true; // Optional field
    const num = parseInt(score);
    return !isNaN(num) && num >= 1 && num <= 36;
  },

  /**
   * Check if value is not empty
   * @param {any} value - Value to check
   * @returns {boolean} - True if not empty
   */
  isNotEmpty(value) {
    if (value === null || value === undefined) return false;
    if (typeof value === 'string') return value.trim().length > 0;
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === 'object') return Object.keys(value).length > 0;
    return true;
  },

  /**
   * Check minimum length
   * @param {string} value - Value to check
   * @param {number} length - Minimum length
   * @returns {boolean} - True if meets minimum length
   */
  minLength(value, length) {
    if (!value) return false;
    return value.length >= length;
  },

  /**
   * Check maximum length
   * @param {string} value - Value to check
   * @param {number} length - Maximum length
   * @returns {boolean} - True if within maximum length
   */
  maxLength(value, length) {
    if (!value) return true;
    return value.length <= length;
  },

  /**
   * Validate password strength
   * @param {string} password - Password to validate
   * @returns {object} - { valid: boolean, strength: string, errors: string[] }
   */
  passwordStrength(password) {
    const errors = [];
    let strength = 'weak';

    if (!password || password.length < 8) {
      errors.push('Password must be at least 8 characters');
    }
    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }
    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }
    if (!/[0-9]/.test(password)) {
      errors.push('Password must contain at least one number');
    }
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }

    if (errors.length === 0) {
      strength = password.length >= 12 ? 'strong' : 'medium';
    }

    return {
      valid: errors.length === 0,
      strength,
      errors
    };
  },

  /**
   * Validate year (1900 - 2100)
   * @param {string|number} year - Year to validate
   * @returns {boolean} - True if valid year
   */
  isYear(year) {
    const num = parseInt(year);
    return !isNaN(num) && num >= 1900 && num <= 2100;
  },

  /**
   * Validate phone number (US format)
   * @param {string} phone - Phone number to validate
   * @returns {boolean} - True if valid phone number
   */
  isPhone(phone) {
    if (!phone) return false;
    const phoneRegex = /^(\+1|1)?[\s.-]?\(?[2-9]\d{2}\)?[\s.-]?\d{3}[\s.-]?\d{4}$/;
    return phoneRegex.test(phone);
  },

  /**
   * Validate URL
   * @param {string} url - URL to validate
   * @returns {boolean} - True if valid URL
   */
  isURL(url) {
    if (!url) return false;
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  },

  /**
   * Validate ZIP code (US 5 or 9 digit)
   * @param {string} zip - ZIP code to validate
   * @returns {boolean} - True if valid ZIP
   */
  isZipCode(zip) {
    if (!zip) return false;
    const zipRegex = /^\d{5}(-\d{4})?$/;
    return zipRegex.test(zip);
  },

  /**
   * Validate number range
   * @param {string|number} value - Value to validate
   * @param {number} min - Minimum value
   * @param {number} max - Maximum value
   * @returns {boolean} - True if within range
   */
  isInRange(value, min, max) {
    const num = parseFloat(value);
    return !isNaN(num) && num >= min && num <= max;
  }
};

// Export for testing
if (typeof window !== 'undefined') {
  window.__validators = validators;
}
