/**
 * Profile Storage Utilities
 *
 * Handles auto-save functionality for profile form using localStorage.
 * Provides functions to save, load, and manage profile draft data.
 *
 * Storage Format:
 * {
 *   data: ProfileFormData,
 *   timestamp: number (Unix timestamp in ms)
 * }
 */

import { storageAdapter } from '../lib/storage';

const STORAGE_KEY = 'profile_draft';

interface ProfileDraft {
  data: any;
  timestamp: number;
}

/**
 * Save profile data to localStorage with timestamp
 */
export function saveProfileDraft(data: any): void {
  try {
    const draft: ProfileDraft = {
      data,
      timestamp: Date.now()
    };

    storageAdapter.setItem(STORAGE_KEY, JSON.stringify(draft));
  } catch (error) {
    console.error('Failed to save profile draft:', error);
  }
}

/**
 * Load profile data from localStorage
 * Returns null if no draft exists or if data is corrupted
 */
export function loadProfileDraft(): any | null {
  try {
    const saved = storageAdapter.getItem(STORAGE_KEY);

    if (!saved) {
      return null;
    }

    const draft: ProfileDraft = JSON.parse(saved);

    if (!draft.data) {
      return null;
    }

    return draft.data;
  } catch (error) {
    console.error('Failed to load profile draft:', error);
    return null;
  }
}

/**
 * Clear profile draft from localStorage
 */
export function clearProfileDraft(): void {
  try {
    storageAdapter.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error('Failed to clear profile draft:', error);
  }
}

/**
 * Check if a profile draft exists
 */
export function hasProfileDraft(): boolean {
  try {
    const saved = storageAdapter.getItem(STORAGE_KEY);

    if (!saved) {
      return false;
    }

    // Verify it's valid JSON with data
    const draft: ProfileDraft = JSON.parse(saved);
    return !!draft.data;
  } catch (error) {
    return false;
  }
}

/**
 * Get timestamp of when draft was last saved
 * Returns null if no draft exists
 */
export function getProfileDraftTimestamp(): number | null {
  try {
    const saved = storageAdapter.getItem(STORAGE_KEY);

    if (!saved) {
      return null;
    }

    const draft: ProfileDraft = JSON.parse(saved);

    if (!draft.timestamp) {
      return null;
    }

    return draft.timestamp;
  } catch (error) {
    return null;
  }
}
