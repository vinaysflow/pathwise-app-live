import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { StorageHelper } from '../../utils/storage';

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

  // Allow profile-setup and profile-enhanced pages to be accessed without completed profile
  const isProfileSetupPage = location.pathname === '/profile-setup' || location.pathname === '/profile-enhanced';

  // Redirect to auth page if not authenticated and not a guest
  if (!user && !isGuest) {
    return <Navigate to="/auth" replace />;
  }

  // Guest users: check localStorage for profile completion
  if (isGuest) {
    if (requireProfileComplete) {
      // Use StorageHelper.load() to handle 'pathwise-' prefix and decompression
      const storedProfile = StorageHelper.load('profile');

      if (storedProfile) {
        if (!storedProfile.profile_complete) {
          // Guest has no completed profile, redirect to profile-setup
          if (!isProfileSetupPage) {
            return <Navigate to="/profile-setup" replace />;
          }
        }
      } else {
        if (!isProfileSetupPage) {
          // No profile at all, redirect to profile-setup
          return <Navigate to="/profile-setup" replace />;
        }
      }
    }
    return children;
  }

  // Redirect to profile setup if profile not completed (unless already on profile-setup)
  if (requireProfileComplete && !profileCompleted && !isProfileSetupPage && user) {
    return <Navigate to="/profile-setup" replace />;
  }

  // Allow users to stay on profile-setup even if profile is completed (so they can edit it)

  // Render protected content
  return children;
};

export default ProtectedRoute;
