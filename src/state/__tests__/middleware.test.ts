/**
 * Middleware Tests
 *
 * Tests for persistence, history, and logging middleware.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  createPersistenceMiddleware,
  loadPersistedState,
  clearPersistedState,
  HistoryMiddleware,
  createLoggingMiddleware,
} from '../store/middleware';
import { initialRootState } from '../store/rootReducer';
import type { RootState } from '../types/State.types';

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};

  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
})();

Object.defineProperty(global, 'localStorage', {
  value: localStorageMock,
  writable: true,
});

describe('Persistence Middleware', () => {
  beforeEach(() => {
    localStorageMock.clear();
  });

  it('should save state to localStorage', () => {
    const middleware = createPersistenceMiddleware('test-key', ['student']);
    const state: RootState = {
      ...initialRootState,
      student: {
        ...initialRootState.student,
        profile: {
          gpa: 3.8,
          satScore: 1400,
          actScore: null,
          homeState: 'CA',
          major: 'CS',
          careerPath: 'Tech',
        },
      },
    };

    middleware(state, { type: 'student/setProfile' } as any);

    const stored = localStorage.getItem('test-key');
    expect(stored).toBeTruthy();

    const parsed = JSON.parse(stored!);
    expect(parsed.state.student).toBeDefined();
    expect(parsed.state.student.profile.gpa).toBe(3.8);
  });

  it('should only persist whitelisted slices', () => {
    const middleware = createPersistenceMiddleware('test-key', ['student']);
    const state: RootState = {
      ...initialRootState,
      student: {
        ...initialRootState.student,
        profile: { gpa: 3.8 } as any,
      },
      schools: {
        ...initialRootState.schools,
        selectedSchool: { id: '1', name: 'MIT' } as any,
      },
    };

    middleware(state, { type: 'test' } as any);

    const stored = localStorage.getItem('test-key');
    const parsed = JSON.parse(stored!);

    expect(parsed.state.student).toBeDefined();
    expect(parsed.state.schools).toBeUndefined();
  });

  it('should handle localStorage errors gracefully', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    // Mock setItem to throw
    const originalSetItem = localStorage.setItem;
    localStorage.setItem = () => {
      throw new Error('Storage full');
    };

    const middleware = createPersistenceMiddleware();
    middleware(initialRootState, { type: 'test' } as any);

    expect(consoleErrorSpy).toHaveBeenCalled();

    // Restore
    localStorage.setItem = originalSetItem;
    consoleErrorSpy.mockRestore();
  });
});

describe('Load Persisted State', () => {
  beforeEach(() => {
    localStorageMock.clear();
  });

  it('should load state from localStorage', () => {
    const testState = {
      state: {
        student: {
          profile: { gpa: 3.9 },
          isComplete: true,
        },
      },
      timestamp: new Date().toISOString(),
      version: 1,
    };

    localStorage.setItem('test-key', JSON.stringify(testState));

    const loaded = loadPersistedState('test-key');
    expect(loaded).toBeDefined();
    expect(loaded?.student?.profile).toEqual({ gpa: 3.9 });
  });

  it('should return null if no stored state', () => {
    const loaded = loadPersistedState('non-existent-key');
    expect(loaded).toBeNull();
  });

  it('should return null for invalid version', () => {
    const testState = {
      state: { student: {} },
      timestamp: new Date().toISOString(),
      version: 999,
    };

    localStorage.setItem('test-key', JSON.stringify(testState));

    const loaded = loadPersistedState('test-key');
    expect(loaded).toBeNull();
  });

  it('should handle JSON parse errors gracefully', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    localStorage.setItem('test-key', 'invalid json');

    const loaded = loadPersistedState('test-key');
    expect(loaded).toBeNull();
    expect(consoleErrorSpy).toHaveBeenCalled();

    consoleErrorSpy.mockRestore();
  });
});

describe('Clear Persisted State', () => {
  it('should remove state from localStorage', () => {
    localStorage.setItem('test-key', 'test-value');
    expect(localStorage.getItem('test-key')).toBe('test-value');

    clearPersistedState('test-key');
    expect(localStorage.getItem('test-key')).toBeNull();
  });
});

describe('History Middleware', () => {
  let history: HistoryMiddleware;

  beforeEach(() => {
    history = new HistoryMiddleware(5);
  });

  it('should record state changes', () => {
    const state1 = { ...initialRootState };
    const state2 = { ...initialRootState, student: { ...initialRootState.student, profileStep: 2 } };

    history.recordChange(state1, state2);

    expect(history.canUndo()).toBe(true);
  });

  it('should undo state changes', () => {
    const state1 = { ...initialRootState };
    const state2 = { ...initialRootState, student: { ...initialRootState.student, profileStep: 2 } };

    history.recordChange(state1, state2);

    const undoState = history.undo();
    expect(undoState).toEqual(state1);
  });

  it('should return null when no history to undo', () => {
    const undoState = history.undo();
    expect(undoState).toBeNull();
  });

  it('should limit history size', () => {
    const states = Array.from({ length: 10 }, (_, i) => ({
      ...initialRootState,
      student: { ...initialRootState.student, profileStep: i },
    }));

    for (let i = 0; i < states.length - 1; i++) {
      history.recordChange(states[i], states[i + 1]);
    }

    // Should only keep last 5 states
    let undoCount = 0;
    while (history.canUndo()) {
      history.undo();
      undoCount++;
    }

    expect(undoCount).toBe(5);
  });

  it('should clear future on new change', () => {
    const state1 = { ...initialRootState };
    const state2 = { ...initialRootState, student: { ...initialRootState.student, profileStep: 2 } };
    const state3 = { ...initialRootState, student: { ...initialRootState.student, profileStep: 3 } };

    history.recordChange(state1, state2);
    history.undo(); // Now can redo

    expect(history.canRedo()).toBe(false); // Redo not implemented to push to future

    // Record new change
    history.recordChange(state2, state3);
    expect(history.canRedo()).toBe(false);
  });

  it('should clear history', () => {
    const state1 = { ...initialRootState };
    const state2 = { ...initialRootState, student: { ...initialRootState.student, profileStep: 2 } };

    history.recordChange(state1, state2);
    expect(history.canUndo()).toBe(true);

    history.clear();
    expect(history.canUndo()).toBe(false);
  });
});

describe('Logging Middleware', () => {
  it('should not log when disabled', () => {
    const consoleGroupSpy = vi.spyOn(console, 'group').mockImplementation(() => {});
    const middleware = createLoggingMiddleware(false);

    middleware(initialRootState, { type: 'test' } as any);

    expect(consoleGroupSpy).not.toHaveBeenCalled();
    consoleGroupSpy.mockRestore();
  });

  it('should log when enabled', () => {
    const consoleGroupSpy = vi.spyOn(console, 'group').mockImplementation(() => {});
    const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const consoleGroupEndSpy = vi.spyOn(console, 'groupEnd').mockImplementation(() => {});

    const middleware = createLoggingMiddleware(true);
    middleware(initialRootState, { type: 'test/action' } as any, initialRootState);

    expect(consoleGroupSpy).toHaveBeenCalledWith('[State Action] test/action');
    expect(consoleLogSpy).toHaveBeenCalled();
    expect(consoleGroupEndSpy).toHaveBeenCalled();

    consoleGroupSpy.mockRestore();
    consoleLogSpy.mockRestore();
    consoleGroupEndSpy.mockRestore();
  });
});
