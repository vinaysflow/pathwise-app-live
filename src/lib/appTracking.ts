/**
 * App Tracking Transparency (ATT) — iOS only
 *
 * Requests ATT consent before any Google Analytics tracking fires.
 * If the user declines, GA is disabled via the built-in opt-out flag.
 * On web this is a no-op — GA loads normally via index.html.
 *
 * Apple Guideline 5.1.2 compliance.
 */

import { Capacitor } from '@capacitor/core';

/** GA Measurement ID used in index.html */
const GA_MEASUREMENT_ID = 'G-7Z6Q0EVL69';

export async function initTracking(): Promise<void> {
  // Web: GA loads normally via <script> tags in index.html — nothing to do
  if (!Capacitor.isNativePlatform()) return;

  try {
    // Only iOS has ATT; Android has no equivalent framework
    if (Capacitor.getPlatform() === 'ios') {
      const { AppTrackingTransparency } = await import(
        'capacitor-plugin-app-tracking-transparency'
      );
      const { status } = await AppTrackingTransparency.requestPermission();

      if (status === 'authorized') {
        if (import.meta.env.DEV) console.log('[ATT] Tracking authorized');
      } else {
        // User denied — disable GA via its built-in opt-out mechanism
        (window as any)[`ga-disable-${GA_MEASUREMENT_ID}`] = true;
        if (import.meta.env.DEV) console.log('[ATT] Tracking denied, GA disabled');
      }
    }
    // On Android: GA runs as-is (no ATT equivalent required)
  } catch (error) {
    // If ATT plugin fails, disable GA as a safety measure
    (window as any)[`ga-disable-${GA_MEASUREMENT_ID}`] = true;
    console.warn('[ATT] Failed to request permission, GA disabled:', error);
  }
}
