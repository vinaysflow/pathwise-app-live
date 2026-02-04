/**
 * Acceptance Rate Validator
 *
 * CRITICAL: Acceptance rates MUST be stored as percentages (0 - 100)
 * NOT as decimals (0.0 - 1.0)
 *
 * Examples:
 * ✅ CORRECT: 8.73 for 8.73%
 * ✅ CORRECT: 50 for 50%
 * ❌ WRONG: 0.0873 for 8.73%
 * ❌ WRONG: 873 for 8.73%
 *
 * This utility detects and auto-corrects common format errors.
 */

export interface AcceptanceRateValidationResult {
  isValid: boolean;
  originalValue: number;
  correctedValue: number;
  wasFixed: boolean;
  error?: string;
}

/**
 * Validates and normalizes acceptance rate to ensure it's in percent format (0-100)
 *
 * Detects common errors:
 * 1. Decimal format (0.0873 instead of 8.73)
 * 2. Basis points format (873 instead of 8.73)
 * 3. Out of range values (>10000 or <0)
 *
 * @param rate - Raw acceptance rate value
 * @param schoolName - School name for logging (optional)
 * @returns Validation result with corrected value
 *
 * @example
 * // Correct format - no change
 * validateAcceptanceRate(8.73) // Returns: { isValid: true, correctedValue: 8.73, wasFixed: false }
 *
 * @example
 * // Decimal format - auto-corrects
 * validateAcceptanceRate(0.0873) // Returns: { isValid: false, correctedValue: 8.73, wasFixed: true }
 *
 * @example
 * // Basis points format - auto-corrects
 * validateAcceptanceRate(873) // Returns: { isValid: false, correctedValue: 8.73, wasFixed: true }
 */
export function validateAcceptanceRate(
  rate: number | null | undefined,
  schoolName?: string
): AcceptanceRateValidationResult {
  // Handle null/undefined
  if (rate == null) {
    return {
      isValid: false,
      originalValue: 0,
      correctedValue: 50, // Default to 50%
      wasFixed: true,
      error: 'Acceptance rate is null or undefined'
    };
  }

  const originalValue = rate;

  // Zero is treated as missing data (placeholder in some datasets)
  if (rate === 0) {
    return {
      isValid: false,
      originalValue,
      correctedValue: 50,
      wasFixed: true,
      error: 'Acceptance rate is zero (likely missing data)'
    };
  }

  // ERROR CASE 1: Negative value
  if (rate < 0) {
    console.error(
      `❌ ACCEPTANCE RATE ERROR: ${schoolName || 'Unknown school'}\n` +
      `   Found: ${rate} (negative value)\n` +
      `   This is invalid data!`
    );
    return {
      isValid: false,
      originalValue,
      correctedValue: 50, // Default to 50%
      wasFixed: true,
      error: 'Negative acceptance rate detected'
    };
  }

  // ERROR CASE 2: Decimal format (0.0 - 1.0)
  if (rate > 0 && rate <= 1.0) {
    const corrected = rate * 100;
    console.warn(
      `⚠️ ACCEPTANCE RATE FORMAT ERROR: ${schoolName || 'Unknown school'}\n` +
      `   Found: ${rate} (decimal format)\n` +
      `   Fixed: ${corrected}% (percent format)\n` +
      `   This should be fixed in the database!`
    );
    return {
      isValid: false,
      originalValue,
      correctedValue: corrected,
      wasFixed: true,
      error: 'Decimal format detected (should be percent)'
    };
  }

  // Valid percent format (1 - 100)
  if (rate > 0 && rate <= 100) {
    return {
      isValid: true,
      originalValue,
      correctedValue: rate,
      wasFixed: false
    };
  }

  // ERROR CASE 3: Basis points format (100 < rate <= 10000)
  if (rate > 100 && rate <= 10000) {
    const corrected = rate / 100;
    console.warn(
      `⚠️ ACCEPTANCE RATE FORMAT ERROR: ${schoolName || 'Unknown school'}\n` +
      `   Found: ${rate} (basis points format)\n` +
      `   Fixed: ${corrected}% (percent format)\n` +
      `   This should be fixed in the database!`
    );
    return {
      isValid: false,
      originalValue,
      correctedValue: Math.min(corrected, 100),
      wasFixed: true,
      error: 'Basis points format detected (should be percent)'
    };
  }

  // ERROR CASE 4: Out of range
  return {
    isValid: false,
    originalValue,
    correctedValue: 50,
    wasFixed: true,
    error: 'Out of range acceptance rate detected'
  };
}

/**
 * Validates acceptance rate and throws error if format is wrong
 * Use this in contexts where you want to fail loudly on bad data
 *
 * @param rate - Acceptance rate to validate
 * @param schoolName - School name for error message
 * @throws Error if acceptance rate is in wrong format
 * @returns The rate unchanged if valid
 */
export function strictValidateAcceptanceRate(
  rate: number,
  schoolName?: string
): number {
  const result = validateAcceptanceRate(rate, schoolName);

  if (!result.isValid) {
    throw new Error(
      `Invalid acceptance rate format for ${schoolName || 'unknown school'}: ` +
      `${result.originalValue}. ${result.error}. ` +
      `Acceptance rates must be percentages between 0 and 100.`
    );
  }

  return result.correctedValue;
}

/**
 * Batch validates acceptance rates for multiple schools
 * Returns summary of issues found
 *
 * @param schools - Array of schools with acceptance_rate field
 * @returns Summary of validation results
 */
export function validateSchoolAcceptanceRates(
  schools: Array<{ name: string; acceptance_rate?: number }>
): {
  totalSchools: number;
  validCount: number;
  fixedCount: number;
  errorCount: number;
  errors: Array<{ schoolName: string; error: string; originalValue: number }>;
} {
  const errors: Array<{ schoolName: string; error: string; originalValue: number }> = [];
  let validCount = 0;
  let fixedCount = 0;

  for (const school of schools) {
    const result = validateAcceptanceRate(school.acceptance_rate, school.name);

    if (result.isValid) {
      validCount++;
    } else if (result.wasFixed) {
      fixedCount++;
      if (result.error) {
        errors.push({
          schoolName: school.name,
          error: result.error,
          originalValue: result.originalValue
        });
      }
    }
  }

  return {
    totalSchools: schools.length,
    validCount,
    fixedCount,
    errorCount: errors.length,
    errors
  };
}
