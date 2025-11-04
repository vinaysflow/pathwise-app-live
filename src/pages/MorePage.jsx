import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

/**
 * More Page (Secondary Navigation)
 *
 * Apple iOS pattern: Primary tabs show 4 main screens,
 * "More" tab shows list of additional features
 *
 * Similar to: Apple Music > More, App Store > Today
 */

const MorePage = () => {
  const { user, userRole, signOut, isGuest } = useAuth();
  const navigate = useNavigate();

  // Secondary navigation items
  const moreItems = [
    { path: '/essays', icon: '✍️', label: 'Essays', description: 'Write and track your essays' },
    { path: '/financial-aid', icon: '💰', label: 'Financial Aid', description: 'Explore funding options' },
    { path: '/scholarships', icon: '🎓', label: 'Scholarships', description: 'Find scholarships you qualify for' },
    { path: '/recommendations', icon: '💌', label: 'Recommendations', description: 'Request and track letters' },
    { path: '/settings', icon: '⚙️', label: 'Settings', description: 'Manage your account' },
  ];

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  // Get user display name
  const getUserName = () => {
    if (isGuest) {
      return `Guest ${userRole?.charAt(0).toUpperCase()}${userRole?.slice(1) || 'User'}`;
    }
    return user?.email?.split('@')[0] || 'User';
  };

  return (
    <div className="max-w-2xl mx-auto">
      {/* User Profile Section */}
      <div className="mb-6 p-5 md:p-6 rounded-xl md:rounded-2xl bg-white/10 backdrop-blur-lg border border-white/20">
        <div className="flex items-center gap-3 md:gap-4">
          {/* Avatar */}
          <div className="w-14 h-14 md:w-16 md:h-16 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-2xl md:text-3xl">
            👤
          </div>

          {/* User Info */}
          <div className="flex-1 min-w-0">
            <h2 className="text-lg md:text-xl font-bold text-white truncate">{getUserName()}</h2>
            {userRole && (
              <span className="inline-block mt-1 px-2 md:px-3 py-1 rounded-full text-xs font-medium bg-blue-500/20 text-blue-200">
                {userRole.charAt(0).toUpperCase() + userRole.slice(1)}
              </span>
            )}
          </div>

          {/* Notifications Badge */}
          <button
            className="relative p-2 md:p-3 rounded-full bg-white/10 hover:bg-white/20 transition-colors active:scale-95"
            title="Notifications"
          >
            <span className="text-xl md:text-2xl">🔔</span>
            <span className="absolute top-1.5 right-1.5 md:top-2 md:right-2 w-2.5 h-2.5 md:w-3 md:h-3 bg-red-500 rounded-full border-2 border-purple-900"></span>
          </button>
        </div>
      </div>

      {/* Navigation List */}
      <div className="space-y-2 mb-6">
        {moreItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-3 md:gap-4 p-3.5 md:p-4 rounded-xl transition-all duration-200 active:scale-98 ${
                isActive
                  ? 'bg-white/20 shadow-lg'
                  : 'bg-white/10 hover:bg-white/15'
              }`
            }
          >
            {/* Icon */}
            <div className="text-2xl md:text-3xl flex-shrink-0">
              {item.icon}
            </div>

            {/* Text Content */}
            <div className="flex-1 min-w-0">
              <div className="text-white font-medium text-base md:text-lg">
                {item.label}
              </div>
              <div className="text-white/60 text-xs md:text-sm">
                {item.description}
              </div>
            </div>

            {/* Chevron */}
            <div className="text-white/40 text-lg md:text-xl flex-shrink-0">
              ›
            </div>
          </NavLink>
        ))}
      </div>

      {/* Logout Button */}
      <button
        onClick={handleLogout}
        className="w-full p-3.5 md:p-4 rounded-xl bg-red-500/20 hover:bg-red-500/30 transition-all text-red-200 font-medium flex items-center justify-center gap-2 md:gap-3 active:scale-95"
      >
        <span className="text-xl md:text-2xl">🚪</span>
        <span className="text-sm md:text-base">Logout</span>
      </button>

      {/* App Info */}
      <div className="mt-8 text-center text-white/40 text-xs md:text-sm">
        <p>MyPathWiz v1.0</p>
        <p className="mt-1">Democratizing College Applications</p>
      </div>
    </div>
  );
};

export default MorePage;
