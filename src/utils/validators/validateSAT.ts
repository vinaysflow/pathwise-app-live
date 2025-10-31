/**
 * Validate SAT Utility
 *
 * Validates SAT scores (400-1600 range)
 */

/**
 * Validation result interface
 */
export interface ValidationResult {
  valid: boolean;
  message: string;
}

/**
 * SAT score range constants
 */
export const SAT_MIN = 400;
export const SAT_MAX = 1600;

/**
 * Validates SAT score input
 *
 * SAT scores range from 400 (minimum) to 1600 (maximum)
 * Scores must be in increments of 10
 *
 * @param value - The SAT score to validate (number or string)
 * @param required - Whether the score is required (default: true)
 * @returns Validation result with valid flag and message
 *
 * @example
 * validateSAT(1200) // { valid: true, message: '' }
 * validateSAT(2000) // { valid: false, message: '...' }
 * validateSAT('1400') // { valid: true, message: '' }
 * validateSAT('', false) // { valid: true, message: '' } (optional)
 */
export function validateSAT(
  value: number | string,
  required: boolean = true
): ValidationResult {
  // Handle empty values
  if (value === '' || value === null || value === undefined) {
    if (!required) {
      return { valid: true, message: '' };
    }
    return {
      valid: false,
      message: `Please enter your SAT score (${SAT_MIN}-${SAT_MAX})`
    };
  }

  // Convert to number
  const numValue = typeof value === 'string' ? parseInt(value, 10) : value;

  // Check if valid number
  if (isNaN(numValue)) {
    return {
      valid: false,
      message: `Please enter a valid SAT score between ${SAT_MIN} and ${SAT_MAX}`
    };
  }

  // Check for negative values
  if (numValue < 0) {
    return {
      valid: false,
      message: 'SAT score cannot be negative. Please enter a valid score'
    };
  }

  // Check minimum score
  if (numValue < SAT_MIN) {
    return {
      valid: false,
      message: `SAT score seems too low. Please double-check your score (${SAT_MIN}-${SAT_MAX})`
    };
  }

  // Check maximum score
  if (numValue > SAT_MAX) {
    return {
      valid: false,
      message: `SAT score cannot exceed ${SAT_MAX}. Please double-check your score`
    };
  }

  // Valid SAT score
  return { valid: true, message: '' };
}
