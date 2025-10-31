/**
 * Alert Component
 *
 * Base alert component for displaying messages with different types
 */

import React, { useEffect, useState } from 'react';
import type { AlertProps } from './types/Feedback.types';
import { ALERT_CONFIGS } from './types/Feedback.types';

/**
 * Alert component
 *
 * Displays styled alert messages with optional dismiss and auto-dismiss
 *
 * @example
 * <Alert type="error" message="An error occurred" dismissible />
 * <Alert type="success" message="Saved successfully" autoDismiss={3000} />
 */
export const Alert: React.FC<AlertProps> = ({
  type,
  message,
  title,
  dismissible = false,
  onDismiss,
  autoDismiss,
  className = ''
}) => {
  const [isVisible, setIsVisible] = useState(true);
  const [isExiting, setIsExiting] = useState(false);

  const config = ALERT_CONFIGS[type];

  useEffect(() => {
    if (autoDismiss && autoDismiss > 0) {
      const timer = setTimeout(() => {
        handleDismiss();
      }, autoDismiss);

      return () => clearTimeout(timer);
    }
  }, [autoDismiss]);

  const handleDismiss = () => {
    setIsExiting(true);
    setTimeout(() => {
      setIsVisible(false);
      onDismiss?.();
    }, 300);
  };

  if (!isVisible) {
    return null;
  }

  return (
    <div
      className={`
        ${config.background} ${config.text}
        border rounded-lg p-4
        transform transition-all duration-300 ease-in-out
        ${isExiting ? 'opacity-0 translate-x-full' : 'opacity-100 translate-x-0'}
        ${className}
      `}
      role="alert"
      aria-live="polite"
    >
      <div className="flex items-start gap-3">
        <span className={`${config.iconColor} text-xl flex-shrink-0`} aria-hidden="true">
          {config.icon}
        </span>
        <div className="flex-1 min-w-0">
          {title && (
            <h3 className="font-semibold text-base mb-1">
              {title}
            </h3>
          )}
          <p className="text-sm">
            {message}
          </p>
        </div>
        {dismissible && (
          <button
            onClick={handleDismiss}
            className="flex-shrink-0 text-white/60 hover:text-white transition-colors ml-2"
            aria-label="Dismiss alert"
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
};
