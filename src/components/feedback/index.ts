/**
 * Feedback Components
 *
 * User feedback collection with Web3Forms integration
 */

export { FeedbackModal, EmailConfirmationModal, validateEmail } from './FeedbackModal';
export type {
  FeedbackModalProps,
  EmailConfirmationModalProps,
  FeedbackData,
  FeedbackType,
  EmailValidationResult
} from './FeedbackModal.types';
export {
  DISPOSABLE_EMAIL_DOMAINS,
  FEEDBACK_TYPE_OPTIONS
} from './FeedbackModal.types';
