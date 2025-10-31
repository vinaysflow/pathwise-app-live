/**
 * Toast Component
 *
 * Individual toast notification with slide-in/fade-out animations
 */

import React, { useEffect, useState } from 'react';
import type { ToastProps } from './types/Notification.types';
import { NOTIFICATION_COLORS, ANIMATION_DURATION } from './types/Notification.types';

export const Toast: React.FC<ToastProps> = ({ notification, onRemove }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  // Slide in on mount
  useEffect(() => {
    // Trigger enter animation after a brief delay
    const timer = setTimeout(() => setIsVisible(true), 10);
    return () => clearTimeout(timer);
  }, []);

  // Auto-dismiss timer
  useEffect(() => {
    if (notification.duration && notification.duration > 0) {
      const timer = setTimeout(() => {
        handleRemove();
      }, notification.duration);

      return () => clearTimeout(timer);
    }
  }, [notification.duration]);

  // Handle removal with exit animation
  const handleRemove = () => {
    setIsExiting(true);
    setTimeout(() => {
      onRemove(notification.id);
    }, ANIMATION_DURATION.exit);
  };

  const colors = NOTIFICATION_COLORS[notification.type];

  return (
    <div
      className={`
        transform transition-all duration-300 ease-in-out mb-2
        ${isVisible && !isExiting ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'}
      `}
      role="alert"
      aria-live="polite"
    >
      <div
        className={`
          flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg
          ${colors.background} ${colors.text}
          border-l-4 ${colors.border}
          min-w-[300px] max-w-md
        `}
      >
        {/* Icon */}
        <div className="text-xl font-bold flex-shrink-0">
          {colors.icon}
        </div>

        {/* Message */}
        <div className="flex-1 text-sm font-medium">
          {notification.message}
        </div>

        {/* Close button */}
        <button
          onClick={handleRemove}
          className="flex-shrink-0 text-white/80 hover:text-white transition-colors"
          aria-label="Close notification"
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
        </button>
      </div>
    </div>
  );
};
