/**
 * Compliance Components
 * FERPA and regulatory compliance components
 */

// Age Verification
export { default as AgeVerificationModal } from './AgeVerificationModal';
export type {
  AgeVerificationModalProps,
  BlockedReason,
  Grade,
} from './AgeVerificationModal.types';
export {
  AGE_VERIFICATION_CONSTANTS,
  GRADE_OPTIONS,
} from './AgeVerificationModal.types';

// Consent Modal
export { default as ConsentModal } from './ConsentModal';
export type { ConsentModalProps } from './ConsentModal.types';
export {
  CONSENT_CONSTANTS,
  DATA_COLLECTION_ITEMS,
} from './ConsentModal.types';

// Privacy Policy Modal
export { default as PrivacyPolicyModal } from './PrivacyPolicyModal';
export type { PrivacyPolicyModalProps } from './PrivacyPolicyModal.types';
export { PRIVACY_SECTIONS } from './PrivacyPolicyModal.types';
