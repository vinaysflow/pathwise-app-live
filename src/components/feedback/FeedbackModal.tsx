/**
 * FeedbackModal Component
 *
 * User feedback collection modal with Web3Forms integration.
 * Supports bug reports, feature requests, improvements, and general feedback.
 *
 * Features:
 * - Optional name and email fields
 * - Email validation with disposable domain blocking
 * - Email confirmation step
 * - Web3Forms API integration
 * - Success screen with auto-close
 * - Comprehensive validation
 *
 * @component
 * @example
 * ```tsx
 * const [showFeedback, setShowFeedback] = useState(false);
 * const [feedbackData, setFeedbackData] = useState<FeedbackData>({
 *   name: '', email: '', type: 'bug', message: '', page: ''
 * });
 *
 * <FeedbackModal
 *   showFeedbackModal={showFeedback}
 *   setShowFeedbackModal={setShowFeedback}
 *   feedbackData={feedbackData}
 *   setFeedbackData={setFeedbackData}
 *   feedbackSubmitting={submitting}
 *   setFeedbackSubmitting={setSubmitting}
 *   feedbackSubmitted={submitted}
 *   setFeedbackSubmitted={setSubmitted}
 *   submitFeedback={handleSubmit}
 *   currentStep="profile-setup"
 *   showToast={showToast}
 * />
 * ```
 */

import React from 'react';
import type {
  FeedbackModalProps,
  EmailConfirmationModalProps,
  FeedbackData
} from './FeedbackModal.types';
import {
  DISPOSABLE_EMAIL_DOMAINS,
  FEEDBACK_TYPE_OPTIONS
} from './FeedbackModal.types';

/**
 * Email validation with disposable domain blocking
 */
export function validateEmail(email: string): { valid: boolean; message: string } {
  if (!email || email.trim() === '') {
    return { valid: true, message: '' }; // Optional field
  }

  const trimmedEmail = email.trim();

  // Basic format validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmedEmail)) {
    return {
      valid: false,
      message: 'Please enter a valid email address (e.g., name@example.com)'
    };
  }

  // Block disposable email providers
  const domain = trimmedEmail.split('@')[1]?.toLowerCase();
  if (domain && DISPOSABLE_EMAIL_DOMAINS.includes(domain as any)) {
    return {
      valid: false,
      message: 'Please use a permanent email address. Temporary email providers are not allowed for feedback.'
    };
  }

  return { valid: true, message: '' };
}

/**
 * FeedbackModal Component
 */
export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  showFeedbackModal,
  setShowFeedbackModal,
  feedbackData,
  setFeedbackData,
  feedbackSubmitting,
  feedbackSubmitted,
  submitFeedback,
  currentStep
}) => {
  if (!showFeedbackModal) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <span>🐛</span>
            <span>Share Feedback</span>
          </h2>
          <button
            onClick={() => setShowFeedbackModal(false)}
            className="text-gray-500 hover:text-gray-700 text-2xl"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        {feedbackSubmitted ? (
          <div className="text-center py-8">
            <div className="text-6xl mb-4">🎉</div>
            <h3 className="text-xl font-bold mb-2">Thank You!</h3>
            <p className="text-gray-600">Your feedback helps us improve MyPathWiz</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-blue-50 border-l-4 border-blue-500 p-3 rounded">
              <p className="text-sm text-blue-800">
                <strong>Alpha Testing:</strong> Your feedback is invaluable!
                Report bugs, suggest features, or share your experience.
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">
                Name (Optional)
              </label>
              <input
                type="text"
                value={feedbackData.name}
                onChange={(e) =>
                  setFeedbackData({ ...feedbackData, name: e.target.value })
                }
                placeholder="Your name"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">
                Email (Optional)
              </label>
              <input
                type="email"
                value={feedbackData.email}
                onChange={(e) =>
                  setFeedbackData({ ...feedbackData, email: e.target.value })
                }
                placeholder="your.email@example.com (optional)"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <p className="text-xs text-gray-500 mt-1">
                Optional - Provide your email if you'd like us to respond to your feedback
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">
                Feedback Type <span className="text-red-500">*</span>
              </label>
              <select
                value={feedbackData.type}
                onChange={(e) =>
                  setFeedbackData({
                    ...feedbackData,
                    type: e.target.value as FeedbackData['type']
                  })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {FEEDBACK_TYPE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">
                Current Page/Step (Auto-detected)
              </label>
              <input
                type="text"
                value={feedbackData.page || currentStep}
                onChange={(e) =>
                  setFeedbackData({ ...feedbackData, page: e.target.value })
                }
                placeholder="e.g., profile-setup, results"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-gray-50"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">
                Message <span className="text-red-500">*</span>
              </label>
              <textarea
                value={feedbackData.message}
                onChange={(e) =>
                  setFeedbackData({ ...feedbackData, message: e.target.value })
                }
                placeholder="Describe the bug, feature request, or share your thoughts..."
                rows={5}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={submitFeedback}
                disabled={feedbackSubmitting}
                className={`flex-1 py-3 rounded-lg font-semibold transition-all ${
                  feedbackSubmitting
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-blue-500 hover:bg-blue-600 text-white'
                }`}
              >
                {feedbackSubmitting ? 'Submitting...' : 'Submit Feedback'}
              </button>
              <button
                onClick={() => setShowFeedbackModal(false)}
                className="px-6 py-3 border-2 border-gray-300 rounded-lg font-semibold hover:bg-gray-50 transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * EmailConfirmationModal Component
 *
 * Confirms email address before submitting feedback.
 */
export const EmailConfirmationModal: React.FC<EmailConfirmationModalProps> = ({
  email,
  onConfirm,
  onCancel
}) => {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full">
        <div className="text-center">
          <div className="text-4xl mb-4">📧</div>
          <h3 className="text-xl font-bold mb-2">Confirm Your Email</h3>
          <p className="text-gray-600 mb-4">
            You're about to send feedback from:
          </p>
          <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-3 mb-4">
            <p className="font-mono font-semibold text-blue-900">{email}</p>
          </div>
          <p className="text-sm text-gray-500 mb-6">
            Make sure this email is correct if you want us to respond to your feedback.
          </p>
          <div className="flex gap-3">
            <button
              onClick={onCancel}
              className="flex-1 px-4 py-3 border-2 border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition"
            >
              Go Back
            </button>
            <button
              onClick={onConfirm}
              className="flex-1 px-4 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-semibold transition"
            >
              Yes, Send Feedback
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
