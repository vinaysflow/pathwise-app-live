import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { NotificationBell } from '../notifications/NotificationBell';
import { NotificationPanel } from '../notifications/NotificationPanel';

/**
 * Header Component
 *
 * Displays welcome message, notifications, and logout button
 */

const Header = () => {
  const { user, userRole, signOut, isGuest } = useAuth();
  const navigate = useNavigate();
  const [showNotificationPanel, setShowNotificationPanel] = useState(false);

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  const handleNotificationClick = () => {
    setShowNotificationPanel(!showNotificationPanel);
  };

  // Get user display name
  const getUserName = () => {
    if (isGuest) {
      return `Guest ${userRole?.charAt(0).toUpperCase()}${userRole?.slice(1) || 'User'}`;
    }
    return user?.email?.split('@')[0] || 'User';
  };

  // Get role badge color
  const getRoleBadgeColor = () => {
    switch (userRole) {
      case 'student':
        return 'bg-blue-500/20 text-blue-200';
      case 'parent':
        return 'bg-green-500/20 text-green-200';
      case 'counselor':
        return 'bg-purple-500/20 text-purple-200';
      default:
        return 'bg-gray-500/20 text-gray-200';
    }
  };

  return (
    <header className="bg-white/10 backdrop-blur-lg border-b border-white/20 px-4 md:px-6 py-3 md:py-4">
      <div className="flex items-center justify-between">
        {/* Welcome Message - Responsive */}
        <div className="min-w-0 flex-1">
          {/* Mobile: Shorter greeting */}
          <h2 className="text-base md:text-xl font-semibold text-white truncate">
            <span className="hidden md:inline">Welcome back, </span>
            <span className="md:hidden">Hi, </span>
            {getUserName()}!
          </h2>
          {userRole && (
            <span
              className={`inline-block mt-1 px-2 md:px-3 py-0.5 md:py-1 rounded-full text-xs font-medium ${getRoleBadgeColor()}`}
            >
              {userRole.charAt(0).toUpperCase() + userRole.slice(1)}
            </span>
          )}
        </div>

        {/* Right Side Actions - Responsive */}
        <div className="flex items-center gap-2 md:gap-4">
          {/* Notifications - Bell + Panel */}
          <div className="relative">
            <NotificationBell onClick={handleNotificationClick} />
            <NotificationPanel
              isOpen={showNotificationPanel}
              onClose={() => setShowNotificationPanel(false)}
            />
          </div>

          {/* Logout Button - Hide text on mobile */}
          <button
            onClick={handleLogout}
            className="px-2 md:px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition-all text-white font-medium flex items-center gap-2"
          >
            <span className="hidden md:inline">Logout</span>
            <span className="text-xl md:text-base">🚪</span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
