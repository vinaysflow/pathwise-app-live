/**
 * Push Notifications — iOS (APNs) + Android (FCM)
 *
 * Platform-gated initialization. On web this is a no-op.
 * Provides the primary "native value add" for Apple Guideline 4.2.
 */

import { Capacitor } from '@capacitor/core';

export async function initPushNotifications(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;

  try {
    const { PushNotifications } = await import('@capacitor/push-notifications');

    const permission = await PushNotifications.requestPermissions();
    if (permission.receive !== 'granted') {
      if (import.meta.env.DEV) console.log('[Push] Permission not granted');
      return;
    }

    await PushNotifications.register();

    PushNotifications.addListener('registration', (token) => {
      // Store token in Supabase for server-side push delivery
      if (import.meta.env.DEV) console.log('[Push] Registration token:', token.value);
      // TODO: Save token to users table or a push_tokens table
    });

    PushNotifications.addListener('registrationError', (error) => {
      console.error('[Push] Registration error:', error);
    });

    PushNotifications.addListener('pushNotificationReceived', (notification) => {
      if (import.meta.env.DEV) console.log('[Push] Notification received:', notification);
    });

    PushNotifications.addListener(
      'pushNotificationActionPerformed',
      (notification) => {
        if (import.meta.env.DEV) console.log('[Push] Action performed:', notification);
      }
    );
  } catch (error) {
    console.warn('[Push] Initialization failed:', error);
  }
}
