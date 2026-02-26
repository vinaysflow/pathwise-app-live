import React, { useMemo, useState, useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { storageAdapter } from '../../lib/storage';

/**
 * Protected Route Component
 *
 * Requires real Supabase authentication. No guest mode.
 *
 * Profile completion is determined solely by AuthContext (Supabase row).
 * A grace period handles the window between auth restore and profile fetch.
 */
const ProtectedRoute = ({
  children,
  requireAuth = true,
  requireProfileComplete = true
}) => {
  const { user, loading, profile, profileCompleted, isAuthenticated } = useAuth();
  const location = useLocation();

  // Grace period: profile fetch runs in the background after auth restores.
  // While it's in flight, profile === null and profileCompleted === false.
  // Wait up to 5 s before falling through to the redirect.
  const [profileWaitExpired, setProfileWaitExpired] = useState(false);

  useEffect(() => {
    if (isAuthenticated && profile === null) {
      setProfileWaitExpired(false);
      const timer = setTimeout(() => setProfileWaitExpired(true), 5000);
      return () => clearTimeout(timer);
    }
  }, [isAuthenticated, profile]);

  const isProfileComplete = profileCompleted === true;

  // Loading state (auth initialization)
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

  // Profile still loading from Supabase (background fetch in progress)
  if (requireProfileComplete && isAuthenticated && profile === null && !profileWaitExpired) {
    return (
      <div className="gradient-bg min-h-screen-dvh flex items-center justify-center">
        <div className="glass rounded-xl p-8 text-center">
          <div className="animate-spin text-6xl mb-4">⏳</div>
          <p className="text-white text-lg">Loading your profile...</p>
        </div>
      </div>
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
      // #region agent log
      if (import.meta.env.DEV) {
        fetch('http://127.0.0.1:7248/ingest/854e919d-df9e-41b4-a378-b144cc183895',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ProtectedRoute.jsx:PublicOnlyRoute',message:'PublicOnlyRoute REDIRECTING to /profile-setup',data:{isAuthenticated,isProfileComplete,profileCompleted,loading},timestamp:Date.now(),hypothesisId:'E-PublicOnlyRoute'})}).catch(()=>{});
      }
      // #endregion
      return <Navigate to="/profile-setup" replace />;
    }
    // Otherwise, send to the specified redirect
    return <Navigate to={redirectTo} replace />;
  }

  // User is not authenticated, show the public content
  return children;
};

export default ProtectedRoute;
