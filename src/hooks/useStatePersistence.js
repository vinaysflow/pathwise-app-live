/**
 * useStatePersistence Hook
 *
 * Saves and restores component state when app is backgrounded/foregrounded.
 * Fixes the issue where switching apps causes loss of UI state.
 *
 * Uses sessionStorage to persist state across app visibility changes.
 * State is cleared when browser tab is closed.
 */

import { useEffect, useRef } from 'react';
import { sessionAdapter } from '../lib/storage';

/**
 * Hook to persist state when app is backgrounded
 *
 * @param {string} key - Unique storage key for this state
 * @param {Object} state - State object to persist
 * @param {Function} setState - Function to restore state
 *
 * @example
 * const [stateFilter, setStateFilter] = useState('all');
 * useStatePersistence('resultsPage', { stateFilter }, (saved) => {
 *   if (saved.stateFilter) setStateFilter(saved.stateFilter);
 * });
 */
export function useStatePersistence(key, state, restoreCallback) {
  const storageKey = `pathwise_state_${key}`;
  const isInitialMount = useRef(true);

  // Restore state on initial mount
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;

      try {
        const saved = sessionAdapter.getItem(storageKey);
        if (saved) {
          const parsedState = JSON.parse(saved);
          if (import.meta.env.DEV) console.log(`🔄 Restoring state for ${key}:`, parsedState);
          restoreCallback(parsedState);
        }
      } catch (err) {
        console.error(`❌ Failed to restore state for ${key}:`, err);
      }
    }
  }, []); // Only run on mount

  // Save state when page becomes hidden
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        try {
          if (import.meta.env.DEV) console.log(`💾 Saving state for ${key}:`, state);
          sessionAdapter.setItem(storageKey, JSON.stringify(state));
        } catch (err) {
          console.error(`❌ Failed to save state for ${key}:`, err);
        }
      } else {
        if (import.meta.env.DEV) console.log(`👀 Page visible again for ${key}`);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [key, state, storageKey]);

  // Clear state when component unmounts
  useEffect(() => {
    return () => {
      try {
        sessionAdapter.removeItem(storageKey);
        if (import.meta.env.DEV) console.log(`🧹 Cleared state for ${key}`);
      } catch (err) {
        console.error(`❌ Failed to clear state for ${key}:`, err);
      }
    };
  }, [key, storageKey]);
}
