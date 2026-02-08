/**
 * Platform-Aware Storage Adapter
 *
 * Provides a unified API for localStorage, sessionStorage, and
 * @capacitor/preferences. On web, delegates directly to the browser
 * storage APIs (identical behavior to today). On native (iOS/Android),
 * routes through Capacitor Preferences for durable key-value storage.
 *
 * Exports:
 *   storageAdapter  — replaces all direct localStorage usage
 *   sessionAdapter  — replaces all direct sessionStorage usage
 */

import { Capacitor } from '@capacitor/core';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

let _isNative: boolean | null = null;
function isNative(): boolean {
  if (_isNative === null) {
    _isNative = Capacitor.isNativePlatform();
  }
  return _isNative;
}

/** Lazy-load Preferences only on native (avoids bundling on web). */
async function getPreferences() {
  const { Preferences } = await import('@capacitor/preferences');
  return Preferences;
}

// ---------------------------------------------------------------------------
// In-memory fallback for truly ephemeral session keys on native
// ---------------------------------------------------------------------------
const _memoryStore: Record<string, string> = {};

// ---------------------------------------------------------------------------
// storageAdapter — replaces localStorage
// ---------------------------------------------------------------------------

export const storageAdapter = {
  /**
   * Synchronous read. Works on web (delegates to localStorage).
   * On native returns null — use getItemAsync instead.
   */
  getItem(key: string): string | null {
    if (isNative()) return null;
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },

  /** Async read. Works on both web and native. */
  async getItemAsync(key: string): Promise<string | null> {
    if (!isNative()) {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    }
    const Preferences = await getPreferences();
    const { value } = await Preferences.get({ key });
    return value;
  },

  /** Async write. Works on both web and native. */
  async setItemAsync(key: string, value: string): Promise<void> {
    if (!isNative()) {
      try {
        localStorage.setItem(key, value);
      } catch (e) {
        console.error('[storageAdapter] setItem failed:', e);
      }
      return;
    }
    const Preferences = await getPreferences();
    await Preferences.set({ key, value });
  },

  /** Async remove. Works on both web and native. */
  async removeItemAsync(key: string): Promise<void> {
    if (!isNative()) {
      try {
        localStorage.removeItem(key);
      } catch {
        // ignore
      }
      return;
    }
    const Preferences = await getPreferences();
    await Preferences.remove({ key });
  },

  /** Clear all keys. On web delegates to localStorage.clear(). */
  async clear(): Promise<void> {
    if (!isNative()) {
      try {
        localStorage.clear();
      } catch {
        // ignore
      }
      return;
    }
    const Preferences = await getPreferences();
    await Preferences.clear();
  },

  // --- Synchronous convenience wrappers (web-only, no-op on native) -------

  /** Sync write. On native this is a no-op — use setItemAsync. */
  setItem(key: string, value: string): void {
    if (isNative()) return;
    localStorage.setItem(key, value);
  },

  /** Sync remove. On native this is a no-op — use removeItemAsync. */
  removeItem(key: string): void {
    if (isNative()) return;
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore
    }
  },

  /** Sync key(). On native returns null. */
  key(index: number): string | null {
    if (isNative()) return null;
    try {
      return localStorage.key(index);
    } catch {
      return null;
    }
  },

  /** Sync length. On native returns 0. */
  get length(): number {
    if (isNative()) return 0;
    try {
      return localStorage.length;
    } catch {
      return 0;
    }
  },
};

// ---------------------------------------------------------------------------
// sessionAdapter — replaces sessionStorage
//
// Design decisions:
//   - Compliance-critical keys (age_verified, consent_given, consent_date)
//     are persisted on native via Preferences with a "session_" prefix so
//     they survive app restarts.
//   - Truly ephemeral keys (splash_shown, auth_prompt_shown) use in-memory
//     storage on native so they clear on app kill — matching web behavior.
// ---------------------------------------------------------------------------

const DURABLE_SESSION_KEYS = new Set([
  'age_verified',
  'consent_given',
  'consent_date',
]);

function sessionKey(key: string): string {
  return `session_${key}`;
}

function isDurable(key: string): boolean {
  return DURABLE_SESSION_KEYS.has(key);
}

export const sessionAdapter = {
  /** Sync read. On web -> sessionStorage. On native -> memory only. */
  getItem(key: string): string | null {
    if (!isNative()) {
      try {
        return sessionStorage.getItem(key);
      } catch {
        return null;
      }
    }
    // Native: in-memory for ephemeral, null for durable (use async)
    return _memoryStore[key] ?? null;
  },

  /** Async read. Works on both platforms. */
  async getItemAsync(key: string): Promise<string | null> {
    if (!isNative()) {
      try {
        return sessionStorage.getItem(key);
      } catch {
        return null;
      }
    }
    if (isDurable(key)) {
      const Preferences = await getPreferences();
      const { value } = await Preferences.get({ key: sessionKey(key) });
      return value;
    }
    return _memoryStore[key] ?? null;
  },

  /** Async write. */
  async setItemAsync(key: string, value: string): Promise<void> {
    if (!isNative()) {
      try {
        sessionStorage.setItem(key, value);
      } catch {
        // ignore
      }
      return;
    }
    if (isDurable(key)) {
      const Preferences = await getPreferences();
      await Preferences.set({ key: sessionKey(key), value });
    }
    // Always store in memory too for sync reads
    _memoryStore[key] = value;
  },

  /** Async remove. */
  async removeItemAsync(key: string): Promise<void> {
    if (!isNative()) {
      try {
        sessionStorage.removeItem(key);
      } catch {
        // ignore
      }
      return;
    }
    if (isDurable(key)) {
      const Preferences = await getPreferences();
      await Preferences.remove({ key: sessionKey(key) });
    }
    delete _memoryStore[key];
  },

  /** Sync write convenience (web-only; on native writes to memory). */
  setItem(key: string, value: string): void {
    if (!isNative()) {
      try {
        sessionStorage.setItem(key, value);
      } catch {
        // ignore
      }
      return;
    }
    // On native, sync write goes to memory; durable keys should use async
    _memoryStore[key] = value;
    if (isDurable(key)) {
      // Fire-and-forget async persistence for durable keys
      getPreferences().then((Preferences) =>
        Preferences.set({ key: sessionKey(key), value })
      );
    }
  },

  /** Sync remove convenience. */
  removeItem(key: string): void {
    if (!isNative()) {
      try {
        sessionStorage.removeItem(key);
      } catch {
        // ignore
      }
      return;
    }
    delete _memoryStore[key];
    if (isDurable(key)) {
      getPreferences().then((Preferences) =>
        Preferences.remove({ key: sessionKey(key) })
      );
    }
  },

  /** Clear all session keys. */
  async clear(): Promise<void> {
    if (!isNative()) {
      try {
        sessionStorage.clear();
      } catch {
        // ignore
      }
      return;
    }
    // Clear in-memory store
    Object.keys(_memoryStore).forEach((k) => delete _memoryStore[k]);
    // Clear durable session keys from Preferences
    const Preferences = await getPreferences();
    for (const key of DURABLE_SESSION_KEYS) {
      await Preferences.remove({ key: sessionKey(key) });
    }
  },
};
