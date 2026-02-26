/**
 * useAutoSave Hook
 *
 * Auto-saves form data to localStorage with debouncing.
 * Prevents excessive writes while user is actively typing.
 *
 * Usage:
 * const { saveNow } = useAutoSave(formData, {
 *   delay: 1000, // Wait 1s after last change before saving
 *   enabled: true // Can be toggled on/off
 * });
 */

import { useEffect, useRef } from 'react';
import { saveProfileDraft } from '../utils/profileStorage';

interface AutoSaveOptions {
  delay?: number;      // Debounce delay in ms (default: 1000)
  enabled?: boolean;   // Enable/disable auto-save (default: true)
}

export function useAutoSave(
  data: any,
  options: AutoSaveOptions = {}
) {
  const { delay = 1000, enabled = true } = options;
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isFirstRender = useRef(true);

  useEffect(() => {
    // Skip first render to avoid saving initial/empty state
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    // Don't auto-save if disabled
    if (!enabled) {
      return;
    }

    // Clear existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Set new timeout to save after delay
    timeoutRef.current = setTimeout(() => {
      saveProfileDraft(data);
      if (import.meta.env.DEV) console.log('Auto-saved profile data');
    }, delay);

    // Cleanup on unmount or data change
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [data, delay, enabled]);

  // Manual save function (for immediate saves)
  const saveNow = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    saveProfileDraft(data);
    if (import.meta.env.DEV) console.log('Manually saved profile data');
  };

  return { saveNow };
}
