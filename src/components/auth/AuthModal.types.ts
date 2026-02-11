/**
 * Type definitions for AuthModal component
 */

/**
 * Authentication modes
 */
export type AuthMode = 'signup' | 'login';

/**
 * Authentication result
 */
export interface AuthResult {
  success: boolean;
  user?: {
    id: string;
    email: string;
    [key: string]: unknown;
  };
  error?: string;
}

/**
 * Props for AuthModal component
 */
export interface AuthModalProps {
  /**
   * Whether the modal is visible
   */
  show: boolean;

  /**
   * Callback when modal should close
   */
  onClose: () => void;

  /**
   * Initial authentication mode (signup or login)
   * @default 'signup'
   */
  mode?: AuthMode;

  /**
   * Callback when user signs up
   * @param email - User email
   * @param password - User password
   * @returns Promise resolving to auth result
   */
  onSignUp: (email: string, password: string) => Promise<AuthResult>;

  /**
   * Callback when user signs in
   * @param email - User email
   * @param password - User password
   * @returns Promise resolving to auth result
   */
  onSignIn: (email: string, password: string) => Promise<AuthResult>;

  /**
   * Optional callback when user continues as guest
   * If not provided, modal will just close
   */
  onContinueAsGuest?: () => void;

  /**
   * Optional callback when authentication succeeds
   * Called after success screen is shown
   * @param user - The authenticated user
   */
  onAuthSuccess?: (user: AuthResult['user']) => void;

  /**
   * Optional callback for Google OAuth sign-in
   * If not provided, the Google SSO button will not be rendered
   */
  onSignInWithGoogle?: () => Promise<{ data?: unknown; error?: { message: string } | null }>;
}

/**
 * Authentication constants
 */
export const AUTH_CONSTANTS = {
  /**
   * Minimum password length
   */
  MIN_PASSWORD_LENGTH: 6,

  /**
   * Success screen display duration (ms)
   */
  SUCCESS_SCREEN_DURATION: 1500,

  /**
   * Session storage key for auth prompt tracking
   */
  AUTH_PROMPT_KEY: 'auth_prompt_shown',

  /**
   * Button text states
   */
  BUTTON_TEXT: {
    SIGNUP: 'Create Free Account',
    LOGIN: 'Sign In',
    LOADING: 'Loading...',
  },

  /**
   * Mode labels
   */
  MODE_LABELS: {
    signup: {
      title: 'Create Account',
      successMessage: 'Account Created!',
      switchPrompt: 'Have an account? Sign in',
    },
    login: {
      title: 'Welcome Back',
      successMessage: 'Welcome Back!',
      switchPrompt: 'Need an account? Sign up',
    },
  },
} as const;

/**
 * Benefits of creating an account
 */
export const ACCOUNT_BENEFITS = [
  {
    icon: '💾',
    label: 'Save',
    description: 'your college list across devices',
  },
  {
    icon: '🌐',
    label: 'Access',
    description: 'your data from anywhere',
  },
  {
    icon: '🔒',
    label: 'Never lose',
    description: 'your progress',
  },
  {
    icon: '📬',
    label: 'Get',
    description: 'personalized updates',
  },
] as const;
