/**
 * Notification System Type Definitions
 *
 * Types for toast notifications with queue management, animations, and positioning
 */

/**
 * Notification types with associated colors
 */
export type NotificationType = 'success' | 'error' | 'info' | 'warning';

/**
 * Notification position on screen
 */
export type NotificationPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

/**
 * Individual notification data
 */
export interface Notification {
  /** Unique identifier for the notification */
  id: string;

  /** Notification message text */
  message: string;

  /** Type of notification (determines color and icon) */
  type: NotificationType;

  /** Duration in milliseconds before auto-dismiss (0 = no auto-dismiss) */
  duration?: number;

  /** Position on screen */
  position?: NotificationPosition;

  /** Timestamp when notification was created */
  createdAt: number;
}

/**
 * Notification configuration options
 */
export interface NotificationOptions {
  /** Type of notification (default: 'info') */
  type?: NotificationType;

  /** Duration in milliseconds (default: 5000ms, 0 = no auto-dismiss) */
  duration?: number;

  /** Position on screen (default: 'bottom-right') */
  position?: NotificationPosition;
}

/**
 * Notification system context value
 */
export interface NotificationContextValue {
  /** Array of current notifications */
  notifications: Notification[];

  /** Show a new notification */
  showNotification: (message: string, options?: NotificationOptions) => string;

  /** Remove a notification by ID */
  removeNotification: (id: string) => void;

  /** Remove all notifications */
  clearNotifications: () => void;

  /** Shorthand for success notification */
  success: (message: string, duration?: number) => string;

  /** Shorthand for error notification */
  error: (message: string, duration?: number) => string;

  /** Shorthand for info notification */
  info: (message: string, duration?: number) => string;

  /** Shorthand for warning notification */
  warning: (message: string, duration?: number) => string;
}

/**
 * Props for NotificationProvider component
 */
export interface NotificationProviderProps {
  /** Child components */
  children: React.ReactNode;

  /** Default position for notifications (default: 'bottom-right') */
  defaultPosition?: NotificationPosition;

  /** Default duration for notifications (default: 5000ms) */
  defaultDuration?: number;

  /** Maximum number of notifications to show simultaneously (default: 5) */
  maxNotifications?: number;
}

/**
 * Props for individual Toast component
 */
export interface ToastProps {
  /** Notification data */
  notification: Notification;

  /** Callback when notification should be removed */
  onRemove: (id: string) => void;
}

/**
 * Color and styling constants for notification types
 */
export const NOTIFICATION_COLORS = {
  success: {
    background: 'bg-green-500',
    border: 'border-green-600',
    text: 'text-white',
    icon: '✓'
  },
  error: {
    background: 'bg-red-500',
    border: 'border-red-600',
    text: 'text-white',
    icon: '✕'
  },
  info: {
    background: 'bg-blue-500',
    border: 'border-blue-600',
    text: 'text-white',
    icon: 'ℹ'
  },
  warning: {
    background: 'bg-orange-500',
    border: 'border-orange-600',
    text: 'text-white',
    icon: '⚠'
  }
} as const;

/**
 * Default configuration values
 */
export const NOTIFICATION_DEFAULTS = {
  duration: 5000,
  position: 'bottom-right' as NotificationPosition,
  maxNotifications: 5
} as const;

/**
 * Position-based CSS classes for notification container
 */
export const POSITION_CLASSES: Record<NotificationPosition, string> = {
  'top-left': 'top-4 left-4',
  'top-center': 'top-4 left-1/2 -translate-x-1/2',
  'top-right': 'top-4 right-4',
  'bottom-left': 'bottom-4 left-4',
  'bottom-center': 'bottom-4 left-1/2 -translate-x-1/2',
  'bottom-right': 'bottom-4 right-4'
};

/**
 * Animation duration constants (in milliseconds)
 */
export const ANIMATION_DURATION = {
  enter: 300,
  exit: 200
} as const;
