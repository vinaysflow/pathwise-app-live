/**
 * Store - Public API
 *
 * Exports store components and utilities.
 */

// Provider
export { StateProvider, useStateContext } from './StateProvider';
export type { StateProviderProps } from './StateProvider';

// Root reducer
export { rootReducer, initialRootState } from './rootReducer';

// Middleware
export {
  createPersistenceMiddleware,
  loadPersistedState,
  clearPersistedState,
  HistoryMiddleware,
  createLoggingMiddleware,
} from './middleware';
