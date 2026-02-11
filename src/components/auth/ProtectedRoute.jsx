import React, { useMemo } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { storageAdapter } from '../../lib/storage';

/**
 * Protected Route Component
 *
 * Requires real Supabase authentication. No guest mode.
 */
const ProtectedRoute = ({
  children,
  requireAuth = true,
  requireProfileComplete = true
}) => {
  const { user, loading, profileCompleted, isAuthenticated } = useAuth();
  const location = useLocation();

  // Check profile completion from BOTH database AND localStorage
  const isProfileComplete = (() => {
    // 1. Check database (from AuthContext)
    if (profileCompleted === true) return true;
    
    // 2. Check localStorage (QuickProfilePage saves here)
    try {
      const localProfile = JSON.parse(storageAdapter.getItem('pathwise-profile') || 'null');
      if (localProfile?.profile_complete === true) return true;
      if (localProfile?.quick_profile === true) return true;
      
      // 3. Check alternate localStorage key
      const oldProfile = JSON.parse(storageAdapter.getItem('profile') || 'null');
      if (oldProfile?.profile_complete === true) return true;
      if (oldProfile?.quick_profile === true) return true;
      
      // 4. Check if essential fields exist (fallback)
      if (localProfile?.grade && localProfile?.gpa_range) return true;
      if (oldProfile?.grade && oldProfile?.gpa_range) return true;
    } catch (e) {
      // JSON parse error - ignore
    }
    
    return false;
  })();

  // Loading state
  if (loading) {
    return (
      <div className="gradient-bg min-h-screen-dvh flex items-center justify-center">
        <div className="glass rounded-xl p-8 text-center">
          <div className="animate-spin text-6xl mb-4">⏳</div>
          <p className="text-white text-lg">Loading...</p>
        </div>
      </div>
    );
  }

  // Not authenticated - redirect to auth
  if (requireAuth && !isAuthenticated) {
    if (import.meta.env.DEV) console.log('🚫 ProtectedRoute: User not authenticated, redirecting to /auth');
    return (
      <Navigate
        to="/auth"
        state={{ from: location.pathname }}
        replace
      />
    );
  }

  // Profile incomplete - redirect to setup (unless already on setup page)
  const isProfileSetupPage = location.pathname === '/profile-setup';
  if (requireProfileComplete && isAuthenticated && !isProfileComplete && !isProfileSetupPage) {
    if (import.meta.env.DEV) console.log('📝 ProtectedRoute: Profile incomplete, redirecting to /profile-setup');
    return <Navigate to="/profile-setup" replace />;
  }

  return children;
};

/**
 * Public Only Route Component
 */
export const PublicOnlyRoute = ({ children, redirectTo = '/dashboard' }) => {
  const { loading, isAuthenticated, profileCompleted } = useAuth();

  // Check localStorage too
  const isProfileComplete = useMemo(() => {
    if (profileCompleted === true) return true;
    try {
      const localProfile = JSON.parse(storageAdapter.getItem('pathwise-profile') || 'null');
      const oldProfile = JSON.parse(storageAdapter.getItem('profile') || 'null');
      if (localProfile?.profile_complete || localProfile?.quick_profile) return true;
      if (oldProfile?.profile_complete || oldProfile?.quick_profile) return true;
      if (localProfile?.grade && localProfile?.gpa_range) return true;
      if (oldProfile?.grade && oldProfile?.gpa_range) return true;
    } catch (e) {}
    return false;
  }, [profileCompleted]);

  if (loading) {
    return (
      <div className="gradient-bg min-h-screen-dvh flex items-center justify-center">
        <div className="glass rounded-xl p-8 text-center">
          <div className="animate-spin text-6xl mb-4">⏳</div>
          <p className="text-white text-lg">Loading...</p>
        </div>
      </div>
    );
  }

  // If user is authenticated, redirect them
  if (isAuthenticated) {
    // If profile is incomplete, send to profile setup
    if (!isProfileComplete) {
      return <Navigate to="/profile-setup" replace />;
    }
    // Otherwise, send to the specified redirect
    return <Navigate to={redirectTo} replace />;
  }

  // User is not authenticated, show the public content
  return children;
};

export default ProtectedRoute;
