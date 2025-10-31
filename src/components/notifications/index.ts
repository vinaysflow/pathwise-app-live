/**
 * Notifications Module
 *
 * Export all notification-related components and hooks
 */

export { NotificationProvider, useNotifications } from './NotificationProvider';
export { Toast } from './Toast';
export type {
  Notification,
  NotificationType,
  NotificationPosition,
  NotificationOptions,
  NotificationContextValue,
  NotificationProviderProps,
  ToastProps
} from './types/Notification.types';
export {
  NOTIFICATION_COLORS,
  NOTIFICATION_DEFAULTS,
  POSITION_CLASSES,
  ANIMATION_DURATION
} from './types/Notification.types';
