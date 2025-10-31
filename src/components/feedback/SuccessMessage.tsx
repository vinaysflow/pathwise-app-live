/**
 * SuccessMessage Component
 *
 * Displays success messages with icon and auto-dismiss support
 */

import React from 'react';
import { Alert } from './Alert';
import type { SuccessMessageProps } from './types/Feedback.types';

/**
 * SuccessMessage component
 *
 * Convenience wrapper around Alert for displaying success messages
 * Auto-dismisses after 5 seconds by default
 *
 * @example
 * <SuccessMessage message="Data saved successfully" />
 * <SuccessMessage message="Profile updated" title="Success!" autoDismiss={3000} />
 */
export const SuccessMessage: React.FC<SuccessMessageProps> = ({
  message,
  title,
  dismissible = true,
  onDismiss,
  autoDismiss = 5000,
  className = ''
}) => {
  return (
    <Alert
      type="success"
      message={message}
      title={title}
      dismissible={dismissible}
      onDismiss={onDismiss}
      autoDismiss={autoDismiss}
      className={className}
    />
  );
};
