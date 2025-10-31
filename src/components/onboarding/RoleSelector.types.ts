/**
 * Type definitions for RoleSelector component
 */

/**
 * Available user roles in the application
 */
export type UserRole = 'student' | 'parent' | 'counselor';

/**
 * Role option with metadata
 */
export interface RoleOption {
  id: UserRole;
  title: string;
  description: string;
  icon: string;
}

/**
 * Props for RoleSelector component
 */
export interface RoleSelectorProps {
  /**
   * Callback when user selects a role
   * @param role - The selected user role
   */
  onRoleSelect: (role: UserRole) => void;

  /**
   * Optional callback for waitlist submission
   * If not provided, component will handle submission internally
   * @param email - The email address submitted
   * @returns Promise that resolves when submission is complete
   */
  onWaitlistSubmit?: (email: string) => Promise<void>;

  /**
   * Optional callback to show toast notifications
   * If not provided, component will use internal error handling
   * @param message - The message to display
   * @param type - The type of toast (success, error, info)
   */
  showToast?: (message: string, type: 'success' | 'error' | 'info') => void;

  /**
   * Optional callback for analytics tracking
   * @param event - Event name
   * @param params - Event parameters
   */
  trackEvent?: (event: string, params?: Record<string, unknown>) => void;
}

/**
 * Role options with descriptions and icons
 */
export const ROLE_OPTIONS: RoleOption[] = [
  {
    id: 'student',
    title: 'I am a Student',
    description: 'Find colleges that match your profile and goals',
    icon: '🎓',
  },
  {
    id: 'parent',
    title: 'I am a Parent',
    description: 'Help your child discover the right college fit',
    icon: '👨‍👩‍👧',
  },
  {
    id: 'counselor',
    title: 'I am a Counselor',
    description: 'Guide multiple students through college planning',
    icon: '📚',
  },
] as const;

/**
 * Waitlist form constants
 */
export const WAITLIST_CONSTANTS = {
  /**
   * Minimum email length
   */
  MIN_EMAIL_LENGTH: 5,

  /**
   * Email validation regex
   */
  EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,

  /**
   * Submit button text states
   */
  BUTTON_TEXT: {
    IDLE: 'Join Waitlist',
    SUBMITTING: 'Joining...',
    SUCCESS: 'Joined!',
  },
} as const;
