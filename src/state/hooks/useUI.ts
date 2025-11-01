/**
 * useUI Hook
 *
 * Provides access to global UI state and actions.
 */

import { useCallback, useMemo } from 'react';
import { useStateContext } from '../store';
import type { ToastNotification } from '../types/State.types';

/**
 * UI hook
 *
 * @returns UI state and actions
 */
export function useUI() {
  const { state, dispatch } = useStateContext();
  const uiState = state.ui;

  // Actions
  const setLoading = useCallback(
    (loading: boolean) => {
      dispatch({ type: 'ui/setLoading', payload: loading });
    },
    [dispatch]
  );

  const setInitializing = useCallback(
    (initializing: boolean) => {
      dispatch({ type: 'ui/setInitializing', payload: initializing });
    },
    [dispatch]
  );

  const showToast = useCallback(
    (message: string, type: ToastNotification['type'], duration?: number) => {
      dispatch({ type: 'ui/showToast', payload: { message, type, duration } });
    },
    [dispatch]
  );

  const hideToast = useCallback(() => {
    dispatch({ type: 'ui/hideToast' });
  }, [dispatch]);

  const setShowDashboard = useCallback(
    (show: boolean) => {
      dispatch({ type: 'ui/setShowDashboard', payload: show });
    },
    [dispatch]
  );

  const setShowDashboardPanel = useCallback(
    (show: boolean) => {
      dispatch({ type: 'ui/setShowDashboardPanel', payload: show });
    },
    [dispatch]
  );

  const setDashboardPanelJustOpened = useCallback(
    (justOpened: boolean) => {
      dispatch({ type: 'ui/setDashboardPanelJustOpened', payload: justOpened });
    },
    [dispatch]
  );

  const setShowDashboardTooltip = useCallback(
    (show: boolean) => {
      dispatch({ type: 'ui/setShowDashboardTooltip', payload: show });
    },
    [dispatch]
  );

  const setShowResultsTracker = useCallback(
    (show: boolean) => {
      dispatch({ type: 'ui/setShowResultsTracker', payload: show });
    },
    [dispatch]
  );

  const setShowBetaSignup = useCallback(
    (show: boolean) => {
      dispatch({ type: 'ui/setShowBetaSignup', payload: show });
    },
    [dispatch]
  );

  const setTooltip5Schools = useCallback(
    (show: boolean) => {
      dispatch({ type: 'ui/setTooltip5Schools', payload: show });
    },
    [dispatch]
  );

  // Convenience toast methods
  const showSuccess = useCallback(
    (message: string, duration?: number) => {
      showToast(message, 'success', duration);
    },
    [showToast]
  );

  const showError = useCallback(
    (message: string, duration?: number) => {
      showToast(message, 'error', duration);
    },
    [showToast]
  );

  const showInfo = useCallback(
    (message: string, duration?: number) => {
      showToast(message, 'info', duration);
    },
    [showToast]
  );

  const showWarning = useCallback(
    (message: string, duration?: number) => {
      showToast(message, 'warning', duration);
    },
    [showToast]
  );

  // Computed values
  const isReady = useMemo(() => !uiState.initializing, [uiState.initializing]);

  const isBusy = useMemo(() => uiState.loading || uiState.initializing, [uiState]);

  return {
    // State
    loading: uiState.loading,
    initializing: uiState.initializing,
    toast: uiState.toast,
    showDashboard: uiState.showDashboard,
    showDashboardPanel: uiState.showDashboardPanel,
    dashboardPanelJustOpened: uiState.dashboardPanelJustOpened,
    showDashboardTooltip: uiState.showDashboardTooltip,
    showResultsTracker: uiState.showResultsTracker,
    showBetaSignup: uiState.showBetaSignup,
    tooltip5Schools: uiState.tooltip5Schools,

    // Computed
    isReady,
    isBusy,

    // Actions
    setLoading,
    setInitializing,
    showToast,
    hideToast,
    setShowDashboard,
    setShowDashboardPanel,
    setDashboardPanelJustOpened,
    setShowDashboardTooltip,
    setShowResultsTracker,
    setShowBetaSignup,
    setTooltip5Schools,

    // Convenience methods
    showSuccess,
    showError,
    showInfo,
    showWarning,
  };
}
