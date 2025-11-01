/**
 * Global UI State Slice
 *
 * Manages global UI state, loading indicators, toasts, and modals.
 */

import type { GlobalUIState } from '../types/State.types';
import type { GlobalUIAction } from '../types/Actions.types';

/**
 * Initial global UI state
 */
export const initialUIState: GlobalUIState = {
  loading: false,
  initializing: true,
  toast: {
    show: false,
    message: '',
    type: 'info',
    duration: 3000,
  },
  showDashboard: false,
  showDashboardPanel: false,
  dashboardPanelJustOpened: false,
  showDashboardTooltip: false,
  showResultsTracker: false,
  showBetaSignup: false,
  tooltip5Schools: false,
};

/**
 * UI reducer
 *
 * Handles all global UI-related state updates.
 */
export function uiReducer(
  state: GlobalUIState = initialUIState,
  action: GlobalUIAction
): GlobalUIState {
  switch (action.type) {
    case 'ui/setLoading':
      return {
        ...state,
        loading: action.payload,
      };

    case 'ui/setInitializing':
      return {
        ...state,
        initializing: action.payload,
      };

    case 'ui/showToast':
      return {
        ...state,
        toast: {
          show: true,
          message: action.payload.message,
          type: action.payload.type,
          duration: action.payload.duration ?? 3000,
        },
      };

    case 'ui/hideToast':
      return {
        ...state,
        toast: {
          ...state.toast,
          show: false,
        },
      };

    case 'ui/setShowDashboard':
      return {
        ...state,
        showDashboard: action.payload,
      };

    case 'ui/setShowDashboardPanel':
      return {
        ...state,
        showDashboardPanel: action.payload,
        dashboardPanelJustOpened: action.payload ? true : state.dashboardPanelJustOpened,
      };

    case 'ui/setDashboardPanelJustOpened':
      return {
        ...state,
        dashboardPanelJustOpened: action.payload,
      };

    case 'ui/setShowDashboardTooltip':
      return {
        ...state,
        showDashboardTooltip: action.payload,
      };

    case 'ui/setShowResultsTracker':
      return {
        ...state,
        showResultsTracker: action.payload,
      };

    case 'ui/setShowBetaSignup':
      return {
        ...state,
        showBetaSignup: action.payload,
      };

    case 'ui/setTooltip5Schools':
      return {
        ...state,
        tooltip5Schools: action.payload,
      };

    default:
      return state;
  }
}
