/**
 * NotificationProvider Component
 *
 * Context provider for notification system with queue management
 */

import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import type {
  Notification,
  NotificationOptions,
  NotificationContextValue,
  NotificationProviderProps,
  NotificationPosition
} from './types/Notification.types';
import { NOTIFICATION_DEFAULTS } from './types/Notification.types';
import { Toast } from './Toast';
import { POSITION_CLASSES } from './types/Notification.types';

// Create context
const NotificationContext = createContext<NotificationContextValue | undefined>(undefined);

/**
 * NotificationProvider component
 */
export const NotificationProvider: React.FC<NotificationProviderProps> = ({
  children,
  defaultPosition = NOTIFICATION_DEFAULTS.position,
  defaultDuration = NOTIFICATION_DEFAULTS.duration,
  maxNotifications = NOTIFICATION_DEFAULTS.maxNotifications
}) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  /**
   * Show a new notification
   */
  const showNotification = useCallback(
    (message: string, options?: NotificationOptions): string => {
      const id = `notification-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      const notification: Notification = {
        id,
        message,
        type: options?.type || 'info',
        duration: options?.duration !== undefined ? options.duration : defaultDuration,
        position: options?.position || defaultPosition,
        createdAt: Date.now()
      };

      setNotifications((prev) => {
        // Add new notification
        const updated = [...prev, notification];

        // Enforce max notifications limit by removing oldest
        if (updated.length > maxNotifications) {
          return updated.slice(updated.length - maxNotifications);
        }

        return updated;
      });

      return id;
    },
    [defaultDuration, defaultPosition, maxNotifications]
  );

  /**
   * Remove a notification by ID
   */
  const removeNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  /**
   * Clear all notifications
   */
  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  /**
   * Shorthand methods for specific notification types
   */
  const success = useCallback(
    (message: string, duration?: number): string => {
      return showNotification(message, { type: 'success', duration });
    },
    [showNotification]
  );

  const error = useCallback(
    (message: string, duration?: number): string => {
      return showNotification(message, { type: 'error', duration });
    },
    [showNotification]
  );

  const info = useCallback(
    (message: string, duration?: number): string => {
      return showNotification(message, { type: 'info', duration });
    },
    [showNotification]
  );

  const warning = useCallback(
    (message: string, duration?: number): string => {
      return showNotification(message, { type: 'warning', duration });
    },
    [showNotification]
  );

  // Group notifications by position
  const notificationsByPosition = useMemo(() => {
    const grouped: Record<NotificationPosition, Notification[]> = {
      'top-left': [],
      'top-center': [],
      'top-right': [],
      'bottom-left': [],
      'bottom-center': [],
      'bottom-right': []
    };

    notifications.forEach((notification) => {
      const position = notification.position || defaultPosition;
      grouped[position].push(notification);
    });

    return grouped;
  }, [notifications, defaultPosition]);

  const contextValue: NotificationContextValue = useMemo(
    () => ({
      notifications,
      showNotification,
      removeNotification,
      clearNotifications,
      success,
      error,
      info,
      warning
    }),
    [
      notifications,
      showNotification,
      removeNotification,
      clearNotifications,
      success,
      error,
      info,
      warning
    ]
  );

  return (
    <NotificationContext.Provider value={contextValue}>
      {children}

      {/* Render notification containers for each position */}
      {Object.entries(notificationsByPosition).map(([position, positionNotifications]) => {
        if (positionNotifications.length === 0) return null;

        return (
          <div
            key={position}
            className={`fixed z-50 ${POSITION_CLASSES[position as NotificationPosition]}`}
          >
            {positionNotifications.map((notification) => (
              <Toast
                key={notification.id}
                notification={notification}
                onRemove={removeNotification}
              />
            ))}
          </div>
        );
      })}
    </NotificationContext.Provider>
  );
};

/**
 * useNotifications hook
 *
 * Access notification system from any component
 */
export const useNotifications = (): NotificationContextValue => {
  const context = useContext(NotificationContext);

  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }

  return context;
};
