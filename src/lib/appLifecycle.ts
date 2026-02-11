/**
 * App Lifecycle Management
 *
 * Handles Capacitor app state changes (background/foreground).
 * On resume: reconnects Supabase realtime and refreshes auth session.
 * On web: no-op (returns immediately).
 */

import { Capacitor } from '@capacitor/core';
import { supabase } from './supabase';

export async function initAppLifecycle(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;

  const { App } = await import('@capacitor/app');
  App.addListener('appStateChange', async ({ isActive }) => {
    if (isActive) {
      // Reconnect Supabase realtime channels
      supabase.realtime.connect();
      // Refresh auth token (may have expired while backgrounded)
      await supabase.auth.refreshSession();
    }
  });
}
