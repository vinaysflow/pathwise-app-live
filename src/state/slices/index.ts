/**
 * State Slices - Public API
 *
 * Exports all reducers and initial states.
 */

// Student slice
export {
  studentReducer,
  initialStudentState,
} from './studentSlice';

// Schools slice
export {
  schoolsReducer,
  initialSchoolsState,
} from './schoolsSlice';

// User slice
export {
  userReducer,
  initialUserState,
} from './userSlice';

// Flow slice
export {
  flowReducer,
  initialFlowState,
} from './flowSlice';

// Data slice
export {
  dataReducer,
  initialDataState,
} from './dataSlice';

// UI slice
export {
  uiReducer,
  initialUIState,
} from './uiSlice';
