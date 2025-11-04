/**
 * Validation Feedback Component
 *
 * Provides instant visual feedback for form fields:
 * - Green checkmark for valid fields
 * - Red X icon for invalid fields
 * - No icon for pristine (untouched) fields
 * - Error message display
 *
 * Gen Alpha UX: Instant feedback within 100ms
 */

import React from 'react';
import type { FieldStatus } from '../../hooks/useRealTimeValidation';

interface ValidationFeedbackProps {
  status: FieldStatus;
  errorMessage?: string;
  className?: string;
}

const ValidationFeedback: React.FC<ValidationFeedbackProps> = ({
  status,
  errorMessage,
  className = ''
}) => {
  // No icon for pristine fields
  if (status === 'pristine') {
    return null;
  }

  return (
    <div className={`validation-feedback ${className}`}>
      {/* Icon */}
      <div className="flex items-center gap-2 mt-1">
        {status === 'valid' && (
          <div
            className="flex items-center gap-1 text-green-400 text-sm font-medium animate-in fade-in duration-200"
            data-testid="validation-success"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
            <span>Looks good!</span>
          </div>
        )}

        {status === 'invalid' && errorMessage && (
          <div
            className="flex items-center gap-1 text-red-400 text-sm animate-in fade-in duration-200"
            data-testid="validation-error"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
            <span>{errorMessage}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default ValidationFeedback;

/**
 * Input Field Status Indicator
 *
 * Displays icon inside/next to input field
 */
export const FieldStatusIcon: React.FC<{ status: FieldStatus }> = ({ status }) => {
  if (status === 'pristine') {
    return null;
  }

  return (
    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
      {status === 'valid' && (
        <svg
          className="w-5 h-5 text-green-400 animate-in zoom-in duration-200"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          data-testid="field-valid-icon"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      )}

      {status === 'invalid' && (
        <svg
          className="w-5 h-5 text-red-400 animate-in zoom-in duration-200"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          data-testid="field-invalid-icon"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      )}
    </div>
  );
};
