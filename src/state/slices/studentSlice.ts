/**
 * Student State Slice
 *
 * Manages student profile data, form progress, and validation.
 */

import type { StudentState } from '../types/State.types';
import type { StudentProfile } from '../../types/StudentProfile.types';
import type { StudentAction } from '../types/Actions.types';

/**
 * Initial student state
 */
export const initialStudentState: StudentState = {
  profile: null,
  isComplete: false,
  lastUpdated: null,
  profileStep: 1,
  validationErrors: {},
};

/**
 * Student reducer
 *
 * Handles all student-related state updates.
 */
export function studentReducer(
  state: StudentState = initialStudentState,
  action: StudentAction
): StudentState {
  switch (action.type) {
    case 'student/setProfile':
      return {
        ...state,
        profile: action.payload,
        lastUpdated: new Date().toISOString(),
      };

    case 'student/updateField': {
      if (!state.profile) {
        return state;
      }
      return {
        ...state,
        profile: {
          ...state.profile,
          [action.payload.field]: action.payload.value,
        },
        lastUpdated: new Date().toISOString(),
      };
    }

    case 'student/clearProfile':
      return {
        ...initialStudentState,
      };

    case 'student/setProfileStep':
      return {
        ...state,
        profileStep: action.payload,
      };

    case 'student/setValidationError':
      return {
        ...state,
        validationErrors: {
          ...state.validationErrors,
          [action.payload.field]: action.payload.error,
        },
      };

    case 'student/clearValidationErrors':
      return {
        ...state,
        validationErrors: {},
      };

    case 'student/setComplete':
      return {
        ...state,
        isComplete: action.payload,
      };

    default:
      return state;
  }
}
