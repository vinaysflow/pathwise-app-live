/**
 * State Provider
 *
 * React Context provider for global state management.
 */

import React, { createContext, useReducer, useEffect, useRef } from 'react';
import type { RootState } from '../types/State.types';
import type { StateAction, StateDispatch } from '../types/Actions.types';
import { rootReducer, initialRootState } from './rootReducer';
import {
  createPersistenceMiddleware,
  loadPersistedState,
  HistoryMiddleware,
  createLoggingMiddleware,
} from './middleware';

/**
 * State context
 */
export const StateContext = createContext<{
  state: RootState;
  dispatch: StateDispatch;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
} | null>(null);

/**
 * State provider props
 */
export interface StateProviderProps {
  children: React.ReactNode;
  enablePersistence?: boolean;
  enableHistory?: boolean;
  enableLogging?: boolean;
  storageKey?: string;
  persistWhitelist?: Array<keyof RootState>;
}

/**
 * State Provider Component
 *
 * Wraps the app and provides global state management.
 */
export function StateProvider({
  children,
  enablePersistence = true,
  enableHistory = true,
  enableLogging = false,
  storageKey = 'pathwise-state',
  persistWhitelist = ['student', 'user', 'data'],
}: StateProviderProps) {
  // Load persisted state
  const persistedState = enablePersistence ? loadPersistedState(storageKey) : null;
  const mergedInitialState: RootState = {
    ...initialRootState,
    ...persistedState,
  };

  // Create reducer
  const [state, dispatch] = useReducer(rootReducer, mergedInitialState);

  // Create middleware instances
  const historyRef = useRef(new HistoryMiddleware(50));
  const persistenceMiddleware = useRef(
    createPersistenceMiddleware(storageKey, persistWhitelist)
  );
  const loggingMiddleware = useRef(createLoggingMiddleware(enableLogging));
  const previousStateRef = useRef<RootState>(state);

  // Enhanced dispatch with middleware
  const enhancedDispatch: StateDispatch = (action: StateAction) => {
    const previousState = state;

    // Record history before dispatch
    if (enableHistory) {
      historyRef.current.recordChange(previousState, state);
    }

    // Dispatch action
    dispatch(action);

    // Note: Middleware will run in useEffect after state updates
  };

  // Run middleware after state updates
  useEffect(() => {
    const previousState = previousStateRef.current;

    // Run persistence middleware
    if (enablePersistence) {
      persistenceMiddleware.current(state, { type: '__UPDATE__' } as any);
    }

    // Run logging middleware
    if (enableLogging) {
      loggingMiddleware.current(state, { type: '__UPDATE__' } as any, previousState);
    }

    // Update previous state ref
    previousStateRef.current = state;
  }, [state, enablePersistence, enableLogging]);

  // Undo/Redo functions
  const undo = () => {
    if (enableHistory && historyRef.current.canUndo()) {
      const previousState = historyRef.current.undo();
      if (previousState) {
        // Directly set state without going through reducer
        dispatch({ type: '__RESTORE_STATE__', payload: previousState } as any);
      }
    }
  };

  const redo = () => {
    if (enableHistory && historyRef.current.canRedo()) {
      const nextState = historyRef.current.redo();
      if (nextState) {
        dispatch({ type: '__RESTORE_STATE__', payload: nextState } as any);
      }
    }
  };

  const canUndo = enableHistory && historyRef.current.canUndo();
  const canRedo = enableHistory && historyRef.current.canRedo();

  return (
    <StateContext.Provider
      value={{
        state,
        dispatch: enhancedDispatch,
        undo,
        redo,
        canUndo,
        canRedo,
      }}
    >
      {children}
    </StateContext.Provider>
  );
}

/**
 * Hook to access state context
 *
 * Throws error if used outside StateProvider.
 */
export function useStateContext() {
  const context = React.useContext(StateContext);
  if (!context) {
    throw new Error('useStateContext must be used within StateProvider');
  }
  return context;
}
