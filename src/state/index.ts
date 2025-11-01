/**
 * State Management - Public API
 *
 * Centralized state management for PathWise application.
 *
 * @example
 * ```tsx
 * // 1. Wrap your app with StateProvider
 * import { StateProvider } from './state';
 *
 * function App() {
 *   return (
 *     <StateProvider>
 *       <YourApp />
 *     </StateProvider>
 *   );
 * }
 *
 * // 2. Use hooks in your components
 * import { useStudent, useSchools } from './state';
 *
 * function ProfileForm() {
 *   const { profile, updateField, setProfileStep } = useStudent();
 *
 *   return (
 *     <input
 *       value={profile?.gpa || ''}
 *       onChange={(e) => updateField('gpa', parseFloat(e.target.value))}
 *     />
 *   );
 * }
 * ```
 */

// ===== TYPES =====
export type {
  // State types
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
} from './types';

export type {
  // Action types
  StudentAction,
  SchoolsAction,
  UserAction,
  FlowAction,
  DataAction,
  GlobalUIAction,
  StateAction,
  ActionCreator,
  StateDispatch,
} from './types';

// ===== PROVIDER =====
export { StateProvider, useStateContext } from './store';
export type { StateProviderProps } from './store';

// ===== HOOKS =====
export {
  useStudent,
  useSchools,
  useUser,
  useFlow,
  useData,
  useUI,
} from './hooks';

// ===== UTILITIES =====
export {
  loadPersistedState,
  clearPersistedState,
  createPersistenceMiddleware,
  createLoggingMiddleware,
  HistoryMiddleware,
} from './store';

// ===== REDUCERS (for testing) =====
export {
  studentReducer,
  schoolsReducer,
  userReducer,
  flowReducer,
  dataReducer,
  uiReducer,
  initialStudentState,
  initialSchoolsState,
  initialUserState,
  initialFlowState,
  initialDataState,
  initialUIState,
} from './slices';

export { rootReducer, initialRootState } from './store/rootReducer';
