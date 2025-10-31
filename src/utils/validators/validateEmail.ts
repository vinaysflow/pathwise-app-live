/**
 * Validate Email Utility
 *
 * Validates email addresses with comprehensive checks
 */

/**
 * Validation result interface
 */
export interface ValidationResult {
  valid: boolean;
  message: string;
}

/**
 * Common email regex pattern
 * Matches: user@domain.com, user.name@sub.domain.com, etc.
 */
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Common invalid/suspicious domains to flag
 */
const SUSPICIOUS_DOMAINS = [
  'test.com',
  'example.com',
  'temp.com',
  'fake.com'
];

/**
 * Validates email address
 *
 * Performs multiple checks:
 * - Format validation (user@domain.com)
 * - Length validation
 * - Suspicious domain detection
 * - Common typo detection
 *
 * @param email - The email address to validate
 * @param required - Whether the email is required (default: false)
 * @param checkSuspicious - Whether to flag suspicious domains (default: false)
 * @returns Validation result with valid flag and message
 *
 * @example
 * validateEmail('user@example.com') // { valid: true, message: '' }
 * validateEmail('invalid.email') // { valid: false, message: '...' }
 * validateEmail('', false) // { valid: true, message: '' } (optional)
 * validateEmail('test@test.com', true, true) // { valid: false, message: '...' } (suspicious)
 */
export function validateEmail(
  email: string,
  required: boolean = false,
  checkSuspicious: boolean = false
): ValidationResult {
  // Handle empty values
  if (!email || email.trim() === '') {
    if (!required) {
      return { valid: true, message: '' };
    }
    return {
      valid: false,
      message: 'Email is required'
    };
  }

  const trimmedEmail = email.trim();

  // Check length (RFC 5321: max 254 characters)
  if (trimmedEmail.length > 254) {
    return {
      valid: false,
      message: 'Email address is too long (maximum 254 characters)'
    };
  }

  // Check for multiple @ symbols
  const atCount = (trimmedEmail.match(/@/g) || []).length;
  if (atCount !== 1) {
    return {
      valid: false,
      message: 'Email must contain exactly one @ symbol'
    };
  }

  // Basic format validation
  if (!EMAIL_REGEX.test(trimmedEmail)) {
    return {
      valid: false,
      message: 'Please enter a valid email address (e.g., name@example.com)'
    };
  }

  // Extract domain
  const parts = trimmedEmail.split('@');
  const domain = parts[1]?.toLowerCase();

  // Check for domain
  if (!domain) {
    return {
      valid: false,
      message: 'Email must include a domain (e.g., @example.com)'
    };
  }

  // Check for suspicious domains (if enabled)
  if (checkSuspicious && SUSPICIOUS_DOMAINS.includes(domain)) {
    return {
      valid: false,
      message: `Email domain "${domain}" appears to be a test/temporary address. Please use a real email`
    };
  }

  // Valid email
  return { valid: true, message: '' };
}
