/**
 * Store Middleware
 *
 * Provides persistence, history, and logging capabilities.
 */

import type { RootState, SerializedState } from '../types/State.types';
import type { StateAction, StateDispatch } from '../types/Actions.types';
import { storageAdapter } from '../../lib/storage';

/**
 * Persistence middleware
 *
 * Saves state to localStorage on every update.
 */
export function createPersistenceMiddleware(
  storageKey: string = 'pathwise-state',
  whitelist: Array<keyof RootState> = ['student', 'user', 'data']
) {
  return (state: RootState, action: StateAction): void => {
    try {
      // Only persist whitelisted slices
      const stateToPersist: Partial<RootState> = {};
      whitelist.forEach((key) => {
        stateToPersist[key] = state[key];
      });

      const serialized: SerializedState = {
        state: stateToPersist,
        timestamp: new Date().toISOString(),
        version: 1,
      };

      storageAdapter.setItem(storageKey, JSON.stringify(serialized));
    } catch (error) {
      console.error('[Persistence] Failed to save state:', error);
    }
  };
}

/**
 * Load persisted state from localStorage
 */
export function loadPersistedState(
  storageKey: string = 'pathwise-state'
): Partial<RootState> | null {
  try {
    const stored = storageAdapter.getItem(storageKey);
    if (!stored) return null;

    const serialized: SerializedState = JSON.parse(stored);

    // Version check (for future migrations)
    if (serialized.version !== 1) {
      console.warn('[Persistence] Version mismatch, skipping load');
      return null;
    }

    return serialized.state;
  } catch (error) {
    console.error('[Persistence] Failed to load state:', error);
    return null;
  }
}

/**
 * Clear persisted state
 */
export function clearPersistedState(storageKey: string = 'pathwise-state'): void {
  try {
    storageAdapter.removeItem(storageKey);
  } catch (error) {
    console.error('[Persistence] Failed to clear state:', error);
  }
}

/**
 * History middleware
 *
 * Tracks state history for undo/redo functionality.
 */
export class HistoryMiddleware {
  private past: RootState[] = [];
  private future: RootState[] = [];
  private maxHistorySize: number;

  constructor(maxHistorySize: number = 50) {
    this.maxHistorySize = maxHistorySize;
  }

  /**
   * Record state change
   */
  recordChange(previousState: RootState, currentState: RootState): void {
    this.past.push(previousState);

    // Limit history size
    if (this.past.length > this.maxHistorySize) {
      this.past.shift();
    }

    // Clear future when new action is taken
    this.future = [];
  }

  /**
   * Get previous state for undo
   */
  undo(): RootState | null {
    const state = this.past.pop();
    if (state) {
      return state;
    }
    return null;
  }

  /**
   * Get next state for redo
   */
  redo(): RootState | null {
    const state = this.future.pop();
    if (state) {
      return state;
    }
    return null;
  }

  /**
   * Check if undo is available
   */
  canUndo(): boolean {
    return this.past.length > 0;
  }

  /**
   * Check if redo is available
   */
  canRedo(): boolean {
    return this.future.length > 0;
  }

  /**
   * Clear history
   */
  clear(): void {
    this.past = [];
    this.future = [];
  }
}

/**
 * Logging middleware
 *
 * Logs all state changes for debugging.
 */
export function createLoggingMiddleware(enabled: boolean = false) {
  return (state: RootState, action: StateAction, previousState?: RootState): void => {
    if (!enabled) return;

    console.group(`[State Action] ${action.type}`);
    if (import.meta.env.DEV) console.log('Action:', action);
    if (previousState) {
      if (import.meta.env.DEV) console.log('Previous State:', previousState);
    }
    if (import.meta.env.DEV) console.log('Current State:', state);
    console.groupEnd();
  };
}
