import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

/**
 * Protected Route Component
 *
 * Wraps routes that require authentication
 * Redirects to /auth if user is not authenticated
 * Redirects to /profile-setup if profile is not completed
 */

const ProtectedRoute = ({ children, requireProfileComplete = true }) => {
  const { user, loading, profileCompleted, profile, isGuest } = useAuth();
  const location = useLocation();

  // Show loading state while checking auth
  if (loading) {
    return (
      <div className="gradient-bg min-h-screen flex items-center justify-center">
        <div className="glass rounded-xl p-8">
          <div className="animate-spin text-6xl mb-4">⏳</div>
          <p className="text-white text-lg">Loading...</p>
        </div>
      </div>
    );
  }

  // Redirect to auth page if not authenticated and not a guest
  if (!user && !isGuest) {
    return <Navigate to="/auth" replace />;
  }

  // Guest users can access everything without profile completion
  if (isGuest) {
    return children;
  }

  // Allow profile-setup page to be accessed without completed profile
  const isProfileSetupPage = location.pathname === '/profile-setup';

  // Redirect to profile setup if profile not completed (unless already on profile-setup)
  if (requireProfileComplete && !profileCompleted && !isProfileSetupPage && user) {
    return <Navigate to="/profile-setup" replace />;
  }

  // Redirect away from profile-setup if profile is already completed
  if (isProfileSetupPage && profileCompleted) {
    return <Navigate to="/dashboard" replace />;
  }

  // Render protected content
  return children;
};

export default ProtectedRoute;
