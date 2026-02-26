import React from 'react'
import ReactDOM from 'react-dom/client'
import { Capacitor } from '@capacitor/core'
import App from './App'
import ErrorBoundary from './components/error/ErrorBoundary'
import { hydrateStorage } from './lib/storage'
import './index.css'
import './styles/design-system.css'

// Google Analytics (web only)
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', 'G-7Z6Q0EVL69');

// SKIP native init on Android to avoid blank screen
// initTracking, initPushNotifications, initAppLifecycle are deferred
if (Capacitor.isNativePlatform()) {
  if (import.meta.env.DEV) console.log('[main] Native platform detected, skipping heavy init');
}

// Render the app - hydrate storage first but with aggressive error handling
const renderApp = () => {
  // Hide splash screen (native only)
  if (Capacitor.isNativePlatform()) {
    import('@capacitor/splash-screen').then(({ SplashScreen }) => {
      SplashScreen.hide();
    }).catch(() => {});
  }

  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </React.StrictMode>,
  );
};

// Try hydration with a 3-second timeout failsafe
if (Capacitor.isNativePlatform()) {
  const timeout = setTimeout(() => {
    console.warn('[main] Hydration timeout - rendering without it');
    renderApp();
  }, 3000);

  hydrateStorage()
    .then(() => {
      clearTimeout(timeout);
      renderApp();
    })
    .catch((err) => {
      clearTimeout(timeout);
      console.error('[main] hydrateStorage failed:', err);
      renderApp();
    });
} else {
  // Web: render immediately (hydrateStorage is a no-op)
  renderApp();
}
