/**
 * Network Status Context & Hook
 *
 * Monitors navigator.onLine + online/offline events.
 * Works in both web browsers and Capacitor WebViews.
 * Provides a `useNetworkStatus()` hook that returns `{ isOnline }`.
 */

import React, { createContext, useContext, useState, useEffect } from 'react';

interface NetworkState {
  isOnline: boolean;
}

const NetworkContext = createContext<NetworkState>({ isOnline: true });

export function useNetworkStatus(): NetworkState {
  return useContext(NetworkContext);
}

export function NetworkStatusProvider({ children }: { children: React.ReactNode }) {
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return React.createElement(
    NetworkContext.Provider,
    { value: { isOnline } },
    children
  );
}
