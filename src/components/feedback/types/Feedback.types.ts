/**
 * Feedback Component Types
 *
 * Type definitions for feedback UI components
 */

/**
 * Size variants for feedback components
 */
export type FeedbackSize = 'small' | 'medium' | 'large';

/**
 * Color variants for loading spinner
 */
export type SpinnerColor = 'blue' | 'green' | 'purple' | 'white' | 'gray';

/**
 * Alert types for messages
 */
export type AlertType = 'error' | 'success' | 'warning' | 'info';

/**
 * Props for LoadingSpinner component
 */
export interface LoadingSpinnerProps {
  /** Size of the spinner */
  size?: FeedbackSize;
  /** Color of the spinner */
  color?: SpinnerColor;
  /** Show overlay background */
  overlay?: boolean;
  /** Loading message text */
  message?: string;
  /** Additional CSS classes */
  className?: string;
}

/**
 * Props for Alert component (base for Error/Success messages)
 */
export interface AlertProps {
  /** Alert type */
  type: AlertType;
  /** Message to display */
  message: string;
  /** Optional title */
  title?: string;
  /** Show close button */
  dismissible?: boolean;
  /** Callback when alert is dismissed */
  onDismiss?: () => void;
  /** Auto-dismiss after milliseconds */
  autoDismiss?: number;
  /** Additional CSS classes */
  className?: string;
}

/**
 * Props for ErrorMessage component
 */
export interface ErrorMessageProps {
  /** Error message to display */
  message: string;
  /** Optional error title */
  title?: string;
  /** Show close button */
  dismissible?: boolean;
  /** Callback when dismissed */
  onDismiss?: () => void;
  /** Additional CSS classes */
  className?: string;
}

/**
 * Props for SuccessMessage component
 */
export interface SuccessMessageProps {
  /** Success message to display */
  message: string;
  /** Optional success title */
  title?: string;
  /** Show close button */
  dismissible?: boolean;
  /** Callback when dismissed */
  onDismiss?: () => void;
  /** Auto-dismiss after milliseconds (default: 5000) */
  autoDismiss?: number;
  /** Additional CSS classes */
  className?: string;
}

/**
 * Spinner size configurations
 */
export const SPINNER_SIZES = {
  small: 'w-4 h-4 border-2',
  medium: 'w-8 h-8 border-3',
  large: 'w-12 h-12 border-4'
} as const;

/**
 * Spinner color configurations
 */
export const SPINNER_COLORS = {
  blue: 'border-blue-500 border-t-transparent',
  green: 'border-green-500 border-t-transparent',
  purple: 'border-purple-500 border-t-transparent',
  white: 'border-white border-t-transparent',
  gray: 'border-gray-500 border-t-transparent'
} as const;

/**
 * Alert type configurations
 */
export const ALERT_CONFIGS = {
  error: {
    background: 'bg-red-500/10 border-red-500/30',
    text: 'text-red-300',
    icon: '❌',
    iconColor: 'text-red-400'
  },
  success: {
    background: 'bg-green-500/10 border-green-500/30',
    text: 'text-green-300',
    icon: '✓',
    iconColor: 'text-green-400'
  },
  warning: {
    background: 'bg-orange-500/10 border-orange-500/30',
    text: 'text-orange-300',
    icon: '⚠',
    iconColor: 'text-orange-400'
  },
  info: {
    background: 'bg-blue-500/10 border-blue-500/30',
    text: 'text-blue-300',
    icon: 'ℹ',
    iconColor: 'text-blue-400'
  }
} as const;
