/**
 * Validate GPA Utility
 *
 * Validates GPA values on different scales (4.0 or 100-point)
 */

/**
 * Validation result interface
 */
export interface ValidationResult {
  valid: boolean;
  message: string;
}

/**
 * GPA scale types
 */
export type GPAScale = '4.0' | '100';

/**
 * Validates GPA input based on scale
 *
 * Supports both 4.0 scale (0.0-5.0 for weighted) and 100-point scale
 *
 * @param value - The GPA value to validate (number or string)
 * @param scale - The GPA scale ('4.0' or '100')
 * @param allowWeighted - Whether to allow weighted GPAs above 4.0 (default: true)
 * @returns Validation result with valid flag and message
 *
 * @example
 * validateGPA(3.7, '4.0') // { valid: true, message: '' }
 * validateGPA(5.5, '4.0') // { valid: false, message: '...' }
 * validateGPA(95, '100') // { valid: true, message: '' }
 * validateGPA('invalid', '4.0') // { valid: false, message: '...' }
 */
export function validateGPA(
  value: number | string,
  scale: GPAScale = '4.0',
  allowWeighted: boolean = true
): ValidationResult {
  // Handle empty values
  if (value === '' || value === null || value === undefined) {
    return { valid: false, message: 'GPA is required' };
  }

  // Convert to number
  const numValue = typeof value === 'string' ? parseFloat(value) : value;

  // Check if valid number
  if (isNaN(numValue)) {
    return { valid: false, message: 'Please enter a valid GPA number' };
  }

  // Check for negative values
  if (numValue < 0) {
    return {
      valid: false,
      message: 'GPA cannot be negative. Please enter a valid GPA'
    };
  }

  // Validate based on scale
  if (scale === '4.0') {
    const maxGPA = allowWeighted ? 5.0 : 4.0;

    if (numValue > maxGPA) {
      return {
        valid: false,
        message: allowWeighted
          ? `GPA cannot exceed 5.0 (weighted scale). Please enter a valid GPA between 0.0 and 5.0`
          : `GPA cannot exceed 4.0 (unweighted scale). Please enter a valid GPA between 0.0 and 4.0`
      };
    }

    return { valid: true, message: '' };
  }

  // 100-point scale
  if (scale === '100') {
    if (numValue > 100) {
      return {
        valid: false,
        message: 'GPA cannot exceed 100 on the 100-point scale. Please enter a valid GPA between 0 and 100'
      };
    }

    return { valid: true, message: '' };
  }

  // Invalid scale
  return { valid: false, message: 'Invalid GPA scale. Use "4.0" or "100"' };
}
