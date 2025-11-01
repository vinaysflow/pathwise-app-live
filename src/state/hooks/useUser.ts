/**
 * useUser Hook
 *
 * Provides access to user state and actions.
 */

import { useCallback, useMemo } from 'react';
import { useStateContext } from '../store';
import type { User, UserRole } from '../types/State.types';

/**
 * User hook
 *
 * @returns User state and actions
 */
export function useUser() {
  const { state, dispatch } = useStateContext();
  const userState = state.user;

  // Actions
  const setAuthenticated = useCallback(
    (authenticated: boolean) => {
      dispatch({ type: 'user/setAuthenticated', payload: authenticated });
    },
    [dispatch]
  );

  const setCurrentUser = useCallback(
    (user: User | null) => {
      dispatch({ type: 'user/setCurrentUser', payload: user });
    },
    [dispatch]
  );

  const setUserRole = useCallback(
    (role: UserRole) => {
      dispatch({ type: 'user/setUserRole', payload: role });
    },
    [dispatch]
  );

  const setShowAuthModal = useCallback(
    (show: boolean) => {
      dispatch({ type: 'user/setShowAuthModal', payload: show });
    },
    [dispatch]
  );

  const setAuthMode = useCallback(
    (mode: 'signup' | 'login') => {
      dispatch({ type: 'user/setAuthMode', payload: mode });
    },
    [dispatch]
  );

  const setAuthPromptShown = useCallback(
    (shown: boolean) => {
      dispatch({ type: 'user/setAuthPromptShown', payload: shown });
    },
    [dispatch]
  );

  const logout = useCallback(() => {
    dispatch({ type: 'user/logout' });
  }, [dispatch]);

  const updateActivity = useCallback(() => {
    dispatch({ type: 'user/updateActivity' });
  }, [dispatch]);

  // Computed values
  const hasUser = useMemo(() => userState.currentUser !== null, [userState.currentUser]);

  const hasRole = useMemo(() => userState.userRole !== '', [userState.userRole]);

  const sessionDuration = useMemo(() => {
    if (!userState.sessionStarted) return null;
    const start = new Date(userState.sessionStarted);
    const now = new Date();
    return now.getTime() - start.getTime();
  }, [userState.sessionStarted]);

  return {
    // State
    isAuthenticated: userState.isAuthenticated,
    currentUser: userState.currentUser,
    userRole: userState.userRole,
    showAuthModal: userState.showAuthModal,
    authMode: userState.authMode,
    authPromptShown: userState.authPromptShown,
    sessionStarted: userState.sessionStarted,
    lastActivity: userState.lastActivity,

    // Computed
    hasUser,
    hasRole,
    sessionDuration,

    // Actions
    setAuthenticated,
    setCurrentUser,
    setUserRole,
    setShowAuthModal,
    setAuthMode,
    setAuthPromptShown,
    logout,
    updateActivity,
  };
}
