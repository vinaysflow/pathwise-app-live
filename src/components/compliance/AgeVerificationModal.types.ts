/**
 * TypeScript types for AgeVerificationModal component
 * FERPA-compliant age verification
 */

export interface AgeVerificationModalProps {
  /**
   * Callback fired when user successfully verifies their age
   * Parent should set ageVerified state to true
   */
  onAgeVerified: () => void;
}

/**
 * Reason why user was blocked from accessing the application
 */
export type BlockedReason = 'under13' | 'tooYoung' | '';

/**
 * Grade levels supported by the application
 */
export type Grade = '6' | '7' | '8' | '9' | '10' | '11' | '12' | '';

/**
 * Constants for age verification
 */
export const AGE_VERIFICATION_CONSTANTS = {
  /** Minimum age required (FERPA compliance) */
  MINIMUM_AGE: 13,

  /** Minimum grade required (typically 9th grade = 14 years old) */
  MINIMUM_GRADE: 9,

  /** SessionStorage key for age verification status */
  STORAGE_KEY: 'age_verified',

  /** Value stored when age is verified */
  VERIFIED_VALUE: 'true',
} as const;

/**
 * Grade options for the grade selector dropdown
 */
export const GRADE_OPTIONS = [
  { value: '6', label: '6th Grade' },
  { value: '7', label: '7th Grade' },
  { value: '8', label: '8th Grade' },
  { value: '9', label: '9th Grade (Freshman)' },
  { value: '10', label: '10th Grade (Sophomore)' },
  { value: '11', label: '11th Grade (Junior)' },
  { value: '12', label: '12th Grade (Senior)' },
] as const;
