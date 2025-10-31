/**
 * FeedbackModal Types
 *
 * TypeScript type definitions for FeedbackModal and EmailConfirmationModal components.
 */

export type FeedbackType = 'bug' | 'feature' | 'improvement' | 'general';

export interface FeedbackData {
  name: string;
  email: string;
  type: FeedbackType;
  message: string;
  page: string;
}

export interface FeedbackModalProps {
  showFeedbackModal: boolean;
  setShowFeedbackModal: (show: boolean) => void;
  feedbackData: FeedbackData;
  setFeedbackData: (data: FeedbackData) => void;
  feedbackSubmitting: boolean;
  setFeedbackSubmitting: (submitting: boolean) => void;
  feedbackSubmitted: boolean;
  setFeedbackSubmitted: (submitted: boolean) => void;
  submitFeedback: () => void | Promise<void>;
  currentStep: string;
  showToast: (message: string, type: 'success' | 'error') => void;
}

export interface EmailConfirmationModalProps {
  email: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export interface EmailValidationResult {
  valid: boolean;
  message: string;
}

export const DISPOSABLE_EMAIL_DOMAINS = [
  'tempmail.com',
  'guerrillamail.com',
  '10minutemail.com',
  'throwaway.email',
  'mailinator.com',
  'trashmail.com',
  'temp-mail.org',
  'fakeinbox.com',
  'maildrop.cc',
  'yopmail.com',
  'sharklasers.com',
  'getnada.com',
  'mintemail.com',
  'jetable.org',
  'minuteinbox.com'
] as const;

export const FEEDBACK_TYPE_OPTIONS = [
  { value: 'bug', label: '🐛 Bug Report' },
  { value: 'feature', label: '💡 Feature Request' },
  { value: 'improvement', label: '✨ Improvement Suggestion' },
  { value: 'general', label: '💬 General Feedback' }
] as const;
