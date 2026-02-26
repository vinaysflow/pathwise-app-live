import React from 'react';
import { NavLink } from 'react-router-dom';
import { useProfile } from '../../hooks/useProfile';

/**
 * Sidebar Navigation Component
 *
 * Grade-aware: underclassmen (9-11) see Explore + Goals,
 * seniors (12) see Applications + Essays.
 */

const Sidebar = () => {
  const { profile } = useProfile();
  const grade = String(profile?.grade || '12').toLowerCase();
  const isUnderclassman = ['9', '9th', '10', '10th', '11', '11th'].includes(grade);

  const seniorItems = [
    { path: '/dashboard', icon: '📊', label: 'Dashboard' },
    { path: '/results', icon: '🎯', label: 'My Matches' },
    { path: '/schools', icon: '🏫', label: 'Schools' },
    { path: '/applications', icon: '📝', label: 'Applications' },
    { path: '/essays', icon: '✍️', label: 'Essays' },
    { path: '/financial-aid', icon: '💰', label: 'Financial Aid' },
    { path: '/scholarships', icon: '🎓', label: 'Scholarships' },
    { path: '/settings', icon: '⚙️', label: 'Settings' },
  ];

  const underclassmanItems = [
    { path: '/dashboard', icon: '📊', label: 'Dashboard' },
    { path: '/explore', icon: '🧭', label: 'Explore' },
    { path: '/goals', icon: '🎯', label: 'My Goals' },
    { path: '/schools', icon: '🏫', label: 'Schools' },
    { path: '/scholarships', icon: '🎓', label: 'Scholarships' },
    { path: '/settings', icon: '⚙️', label: 'Settings' },
  ];

  const navItems = isUnderclassman ? underclassmanItems : seniorItems;

  return (
    <aside className="w-64 bg-white/10 backdrop-blur-lg border-r border-white/20 min-h-screen-dvh">
      <div className="p-6">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            🎓 MyPathWiz
          </h1>
          <p className="text-white/60 text-sm mt-1">College Planning</p>
        </div>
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
