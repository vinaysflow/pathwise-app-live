/**
 * Honeypot - Bot Detection Utility (TDD GREEN Phase)
 *
 * Pure functions for honeypot field generation and bot validation.
 * Following LEGO brick architecture and defensive programming principles.
 *
 * Design Principles:
 * - Pure functions (no side effects)
 * - Defensive programming (null checks, type validation)
 * - Single responsibility (ONLY honeypot logic)
 * - Predictable behavior (same input = same output)
 *
 * @packageDocumentation
 */

/**
 * Honeypot Field Configuration
 */
export interface HoneypotField {
  /** Unique field name (looks like real field to bots) */
  name: string;

  /** Default value (should be empty) */
  value: string;

  /** Timestamp when field was generated (for time-based validation) */
  timestamp: number;

  /** CSS styles to hide the field from humans */
  styles: {
    position: string;
    left: string;
    opacity: number;
    pointerEvents: string;
    tabIndex?: number;
  };
}

/**
 * Honeypot Validation Result
 */
export interface HoneypotValidationResult {
  /** True if user is legitimate, false if bot detected */
  isValid: boolean;

  /** Reason for detection (if bot) */
  reason?: 'honeypot_filled' | 'too_fast';
}

/**
 * Realistic field names to fool bots
 * Bots often autofill common fields like email, phone, etc.
 */
const REALISTIC_FIELD_NAMES = [
  'email_confirmation',
  'phone_secondary',
  'name_verification',
  'address_line_3',
  'city_alternate',
  'zip_backup',
  'company_optional',
];

/**
 * Minimum time (in milliseconds) a human needs to fill a form
 * Forms completed faster than this are likely bots
 */
const MIN_FORM_FILL_TIME = 2000; // 2 seconds

/**
 * Generate Honeypot Field Configuration
 *
 * Creates a honeypot field with a realistic name and hidden styles.
 * Each field is unique to prevent bots from learning patterns.
 *
 * @returns HoneypotField configuration
 *
 * @example
 * ```typescript
 * const honeypot = generateHoneypotField();
 * // honeypot.name: "email_confirmation_abc123"
 * // honeypot.styles: { position: 'absolute', left: '-9999px', ... }
 * ```
 */
export function generateHoneypotField(): HoneypotField {
  // Select a random realistic field name
  const baseName =
    REALISTIC_FIELD_NAMES[Math.floor(Math.random() * REALISTIC_FIELD_NAMES.length)];

  // Add random suffix to make field name unique
  const randomSuffix = Math.random().toString(36).substring(2, 9);
  const uniqueName = `${baseName}_${randomSuffix}`;

  return {
    name: uniqueName,
    value: '', // Default empty value
    timestamp: Date.now(), // Record generation time
    styles: {
      position: 'absolute',
      left: '-9999px', // Move off-screen
      opacity: 0, // Make invisible
      pointerEvents: 'none', // Disable interactions
      tabIndex: -1, // Remove from tab order
    },
  };
}

/**
 * Validate Honeypot Field
 *
 * Checks if user is a bot based on:
 * 1. Honeypot field filled (bots autofill hidden fields)
 * 2. Form submitted too fast (bots don't take time to read/think)
 *
 * @param field - Honeypot field configuration
 * @param userValue - Value submitted by user
 * @param submitTime - Time when form was submitted (optional, defaults to now)
 * @returns Validation result with isValid flag and reason
 *
 * @example
 * ```typescript
 * const field = generateHoneypotField();
 * const result = validateHoneypot(field, '', Date.now() + 5000);
 * // result.isValid: true (empty field, 5 seconds elapsed)
 * ```
 */
export function validateHoneypot(
  field: HoneypotField,
  userValue: string,
  submitTime?: number
): HoneypotValidationResult {
  // Defensive: Treat null/undefined as empty string
  const value = userValue ?? '';

  // Check 1: Honeypot field should be truly empty (not even whitespace)
  // Bots autofill all fields, including hidden ones
  // Note: We check the original value (not trimmed) because humans would
  // never type whitespace into a hidden field - only bots would
  if (value !== '') {
    return {
      isValid: false,
      reason: 'honeypot_filled',
    };
  }

  // Check 2: Form should not be submitted too quickly
  // Humans need time to read and fill forms
  // NOTE: Only check timing if submitTime is explicitly provided
  if (submitTime !== undefined) {
    const timeTaken = submitTime - field.timestamp;

    if (timeTaken < MIN_FORM_FILL_TIME) {
      return {
        isValid: false,
        reason: 'too_fast',
      };
    }
  }

  // All checks passed - user is legitimate
  return {
    isValid: true,
  };
}

/**
 * Quick Bot Detection Helper
 *
 * Convenience function for quick bot detection.
 * Returns true if bot detected, false if legitimate user.
 *
 * @param field - Honeypot field configuration
 * @param userValue - Value submitted by user
 * @param submitTime - Time when form was submitted (optional)
 * @returns True if bot detected, false if legitimate
 *
 * @example
 * ```typescript
 * const field = generateHoneypotField();
 * if (isBot(field, userValue)) {
 *   // Block submission
 *   return;
 * }
 * ```
 */
export function isBot(
  field: HoneypotField,
  userValue: string,
  submitTime?: number
): boolean {
  const result = validateHoneypot(field, userValue, submitTime);
  return !result.isValid;
}
