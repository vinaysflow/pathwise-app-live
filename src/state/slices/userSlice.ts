/**
 * User State Slice
 *
 * Manages user authentication, role, and auth UI state.
 */

import type { UserState } from '../types/State.types';
import type { UserAction } from '../types/Actions.types';

/**
 * Initial user state
 */
export const initialUserState: UserState = {
  isAuthenticated: false,
  currentUser: null,
  userRole: '',
  showAuthModal: false,
  authMode: 'signup',
  authPromptShown: false,
  sessionStarted: null,
  lastActivity: null,
};

/**
 * User reducer
 *
 * Handles all user-related state updates.
 */
export function userReducer(
  state: UserState = initialUserState,
  action: UserAction
): UserState {
  switch (action.type) {
    case 'user/setAuthenticated':
      return {
        ...state,
        isAuthenticated: action.payload,
        sessionStarted: action.payload ? new Date().toISOString() : null,
        lastActivity: action.payload ? new Date().toISOString() : null,
      };

    case 'user/setCurrentUser':
      return {
        ...state,
        currentUser: action.payload,
        isAuthenticated: action.payload !== null,
      };

    case 'user/setUserRole':
      return {
        ...state,
        userRole: action.payload,
      };

    case 'user/setShowAuthModal':
      return {
        ...state,
        showAuthModal: action.payload,
      };

    case 'user/setAuthMode':
      return {
        ...state,
        authMode: action.payload,
      };

    case 'user/setAuthPromptShown':
      return {
        ...state,
        authPromptShown: action.payload,
      };

    case 'user/logout':
      return {
        ...initialUserState,
        authPromptShown: state.authPromptShown, // Preserve this flag
      };

    case 'user/updateActivity':
      return {
        ...state,
        lastActivity: new Date().toISOString(),
      };

    default:
      return state;
  }
}
