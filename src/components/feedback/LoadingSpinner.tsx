/**
 * LoadingSpinner Component
 *
 * Displays an animated loading spinner with optional overlay and message
 */

import React from 'react';
import type { LoadingSpinnerProps } from './types/Feedback.types';
import { SPINNER_SIZES, SPINNER_COLORS } from './types/Feedback.types';

/**
 * LoadingSpinner component
 *
 * Shows a spinning loader with optional message and overlay
 *
 * @example
 * <LoadingSpinner size="medium" color="blue" message="Loading..." />
 * <LoadingSpinner overlay={true} message="Please wait..." />
 */
export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'medium',
  color = 'blue',
  overlay = false,
  message,
  className = ''
}) => {
  const spinnerContent = (
    <div className={`flex flex-col items-center justify-center gap-3 ${className}`}>
      <div
        className={`${SPINNER_SIZES[size]} ${SPINNER_COLORS[color]} rounded-full animate-spin`}
        role="status"
        aria-label="Loading"
      />
      {message && (
        <p className="text-white/80 text-sm font-medium animate-pulse">
          {message}
        </p>
      )}
    </div>
  );

  if (overlay) {
    return (
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50"
        role="dialog"
        aria-modal="true"
        aria-label="Loading overlay"
      >
        {spinnerContent}
      </div>
    );
  }

  return spinnerContent;
};
