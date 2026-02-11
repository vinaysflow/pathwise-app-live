import React from 'react';
import { NavLink } from 'react-router-dom';

/**
 * Sidebar Navigation Component
 *
 * Provides main navigation links with icons and active state styling
 */

const Sidebar = () => {
  const navItems = [
    { path: '/dashboard', icon: '📊', label: 'Dashboard' },
    { path: '/results', icon: '🎯', label: 'My Matches' },
    { path: '/schools', icon: '🏫', label: 'Schools' },
    { path: '/applications', icon: '📝', label: 'Applications' },
    { path: '/essays', icon: '✍️', label: 'Essays' },
    { path: '/financial-aid', icon: '💰', label: 'Financial Aid' },
    { path: '/scholarships', icon: '🎓', label: 'Scholarships' },
    { path: '/recommendations', icon: '💌', label: 'Recommendations' },
    { path: '/settings', icon: '⚙️', label: 'Settings' },
  ];

  return (
    <aside className="w-64 bg-white/10 backdrop-blur-lg border-r border-white/20 min-h-screen-dvh">
      <div className="p-6">
        {/* Logo/Brand */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            🎓 MyPathWiz
          </h1>
          <p className="text-white/60 text-sm mt-1">College Planning</p>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-2">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                  isActive
                    ? 'bg-white/20 text-white font-medium shadow-lg'
                    : 'text-white/80 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <span className="text-xl">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </aside>
  );
};

export default Sidebar;
