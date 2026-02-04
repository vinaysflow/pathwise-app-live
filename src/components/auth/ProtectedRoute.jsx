import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

/**
 * Protected Route Component
 *
 * Requires real Supabase authentication. No guest mode.
 *
 * Props:
 * - requireAuth: Require user to be authenticated (default: true)
 * - requireProfileComplete: Require profile to be completed (default: true)
 */
const ProtectedRoute = ({
  children,
  requireAuth = true,
  requireProfileComplete = true
}) => {
  const { user, loading, profileCompleted, isAuthenticated } = useAuth();
  const location = useLocation();

  // Loading state
  if (loading) {
    return (
      <div className="gradient-bg min-h-screen flex items-center justify-center">
        <div className="glass rounded-xl p-8 text-center">
          <div className="animate-spin text-6xl mb-4">⏳</div>
          <p className="text-white text-lg">Loading...</p>
        </div>
      </div>
    );
  }

  // Not authenticated - redirect to auth
  if (requireAuth && !isAuthenticated) {
    console.log('🚫 ProtectedRoute: User not authenticated, redirecting to /auth');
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
  if (requireProfileComplete && isAuthenticated && !profileCompleted && !isProfileSetupPage) {
    console.log('📝 ProtectedRoute: Profile incomplete, redirecting to /profile-setup');
    return <Navigate to="/profile-setup" replace />;
  }

  return children;
};

/**
 * Public Only Route Component
 *
 * For routes that should redirect authenticated users elsewhere
 * (e.g., /auth page should redirect to dashboard if already logged in)
 */
export const PublicOnlyRoute = ({ children, redirectTo = '/dashboard' }) => {
  const { loading, isAuthenticated, profileCompleted } = useAuth();

  if (loading) {
    return (
      <div className="gradient-bg min-h-screen flex items-center justify-center">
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
    if (!profileCompleted) {
      return <Navigate to="/profile-setup" replace />;
    }
    // Otherwise, send to the specified redirect
    return <Navigate to={redirectTo} replace />;
  }

  // User is not authenticated, show the public content
  return children;
};

export default ProtectedRoute;
