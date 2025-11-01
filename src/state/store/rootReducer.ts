/**
 * Root Reducer
 *
 * Combines all state slices into a single reducer.
 */

import type { RootState } from '../types/State.types';
import type { StateAction } from '../types/Actions.types';

import {
  studentReducer,
  initialStudentState,
  schoolsReducer,
  initialSchoolsState,
  userReducer,
  initialUserState,
  flowReducer,
  initialFlowState,
  dataReducer,
  initialDataState,
  uiReducer,
  initialUIState,
} from '../slices';

/**
 * Initial root state
 */
export const initialRootState: RootState = {
  student: initialStudentState,
  schools: initialSchoolsState,
  user: initialUserState,
  flow: initialFlowState,
  data: initialDataState,
  ui: initialUIState,
};

/**
 * Root reducer
 *
 * Delegates actions to appropriate slice reducers.
 */
export function rootReducer(
  state: RootState = initialRootState,
  action: StateAction
): RootState {
  // Handle actions based on their prefix
  const actionType = action.type;

  if (actionType.startsWith('student/')) {
    return {
      ...state,
      student: studentReducer(state.student, action as any),
    };
  }

  if (actionType.startsWith('schools/')) {
    return {
      ...state,
      schools: schoolsReducer(state.schools, action as any),
    };
  }

  if (actionType.startsWith('user/')) {
    return {
      ...state,
      user: userReducer(state.user, action as any),
    };
  }

  if (actionType.startsWith('flow/')) {
    return {
      ...state,
      flow: flowReducer(state.flow, action as any),
    };
  }

  if (actionType.startsWith('data/')) {
    return {
      ...state,
      data: dataReducer(state.data, action as any),
    };
  }

  if (actionType.startsWith('ui/')) {
    return {
      ...state,
      ui: uiReducer(state.ui, action as any),
    };
  }

  return state;
}
