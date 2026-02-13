import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import BottomTabBar from './BottomTabBar';
import AlphaBadge from '../branding/AlphaBadge';
import { useNetworkStatus } from '../../lib/networkStatus';
import { useVidFeatureFlag } from '../../hooks/useVidFeatureFlag';
import ErrorBoundary from '../error/ErrorBoundary';
import VidChatWidget from '../vid/VidChatWidget';

/**
 * Main Layout Component (Mobile-First)
 *
 * Responsive layout following Apple iOS patterns:
 * - Mobile (<768px): Bottom tab bar navigation
 * - Desktop (>1024px): Full sidebar navigation
 * - Tablet (768-1024px): Your choice (currently bottom tabs)
 *
 * Pattern used by: Apple Music, Instagram, Duolingo, Stripe
 */

const MainLayout = () => {
  const { isOnline } = useNetworkStatus();
  const { vidEnabled } = useVidFeatureFlag();

  return (
    <div className="gradient-bg min-h-screen-dvh flex" style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}>
      {/* Alpha Badge */}
      <AlphaBadge />

      {/* Sidebar Navigation - Hidden on mobile, visible on desktop */}
      <div className="hidden lg:block">
        <Sidebar />
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Offline Banner */}
        {!isOnline && (
          <div className="bg-yellow-500/20 border-b border-yellow-500/30 px-4 py-2 text-center text-sm text-yellow-200 font-medium">
            You're offline — some features may be unavailable
          </div>
        )}

        {/* Header - Simplified on mobile */}
        <Header />

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 pb-24 md:pb-6">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>

        {/* Bottom Tab Bar - Only visible on mobile */}
        <BottomTabBar />
      </div>

      {/* Vid AI Counselor — persistent floating widget */}
      {vidEnabled && (
        <ErrorBoundary fallback={null}>
          <VidChatWidget />
        </ErrorBoundary>
      )}
    </div>
  );
};

export default MainLayout;
