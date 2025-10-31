/**
 * ErrorMessage Component
 *
 * Displays error messages with icon and optional dismiss
 */

import React from 'react';
import { Alert } from './Alert';
import type { ErrorMessageProps } from './types/Feedback.types';

/**
 * ErrorMessage component
 *
 * Convenience wrapper around Alert for displaying error messages
 *
 * @example
 * <ErrorMessage message="Failed to save data" />
 * <ErrorMessage message="Invalid input" title="Validation Error" dismissible />
 */
export const ErrorMessage: React.FC<ErrorMessageProps> = ({
  message,
  title,
  dismissible = false,
  onDismiss,
  className = ''
}) => {
  return (
    <Alert
      type="error"
      message={message}
      title={title}
      dismissible={dismissible}
      onDismiss={onDismiss}
      className={className}
    />
  );
};
