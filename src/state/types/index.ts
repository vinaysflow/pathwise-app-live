/**
 * State Types - Public API
 */

// State types
export type {
  StudentProfile,
  StudentState,
  MatchedSchools,
  SchoolMatch,
  SchoolsState,
  User,
  UserRole,
  UserState,
  AppStep,
  FlowState,
  ScholarshipMatch,
  EssayAnalysis,
  ApplicationResult,
  DataState,
  ToastNotification,
  GlobalUIState,
  RootState,
  PartialStudentState,
  PartialSchoolsState,
  PartialUserState,
  PartialFlowState,
  PartialDataState,
  PartialGlobalUIState,
  PersistConfig,
  SerializedState,
} from './State.types';

// Action types
export type {
  StudentAction,
  SchoolsAction,
  UserAction,
  FlowAction,
  DataAction,
  GlobalUIAction,
  StateAction,
  ActionCreator,
  StateDispatch,
} from './Actions.types';
