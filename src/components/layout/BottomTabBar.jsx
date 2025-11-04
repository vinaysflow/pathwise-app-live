import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';

/**
 * Bottom Tab Bar Component (Apple iOS Pattern)
 *
 * Mobile-first navigation following Apple Human Interface Guidelines:
 * - Always visible at bottom on mobile (<768px)
 * - 5 tabs maximum for optimal thumb reach
 * - Active state with icon + color change
 * - 48px height for proper touch targets
 * - Safe area insets for iPhone home indicator
 *
 * Pattern used by: Apple Music, App Store, Instagram, Duolingo
 */

const BottomTabBar = () => {
  const location = useLocation();

  // Primary navigation items (5 max per Apple guidelines)
  const tabs = [
    {
      path: '/dashboard',
      icon: '📊',
      label: 'Home',
      matchPaths: ['/dashboard']
    },
    {
      path: '/results',
      icon: '🎯',
      label: 'Matches',
      matchPaths: ['/results']
    },
    {
      path: '/schools',
      icon: '🏫',
      label: 'Schools',
      matchPaths: ['/schools']
    },
    {
      path: '/applications',
      icon: '📝',
      label: 'Apps',
      matchPaths: ['/applications']
    },
    {
      path: '/more',
      icon: '⚙️',
      label: 'More',
      matchPaths: [
        '/more',
        '/essays',
        '/financial-aid',
        '/scholarships',
        '/recommendations',
        '/settings'
      ]
    }
  ];

  // Check if tab is active
  const isActive = (tab) => {
    return tab.matchPaths.some(path => location.pathname.startsWith(path));
  };

  return (
    <>
      {/* Spacer to prevent content from being hidden behind fixed tab bar */}
      <div className="h-20 md:hidden" aria-hidden="true" />

      {/* Fixed Bottom Tab Bar - Only visible on mobile */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-50 md:hidden"
        role="navigation"
        aria-label="Primary navigation"
        style={{
          paddingBottom: 'env(safe-area-inset-bottom, 0px)' // iPhone home indicator
        }}
      >
        {/* Glass morphism background */}
        <div className="bg-white/10 backdrop-blur-xl border-t border-white/20">
          {/* Tab buttons container */}
          <div className="flex items-center justify-around h-16">
            {tabs.map((tab) => {
              const active = isActive(tab);

              return (
                <NavLink
                  key={tab.path}
                  to={tab.path}
                  className={`
                    flex flex-col items-center justify-center
                    flex-1 h-full
                    transition-all duration-200
                    ${active ? 'text-white' : 'text-white/60'}
                  `}
                  aria-label={tab.label}
                  aria-current={active ? 'page' : undefined}
                >
                  {/* Icon */}
                  <div
                    className={`
                      text-2xl mb-1
                      transition-transform duration-200
                      ${active ? 'scale-110' : 'scale-100'}
                    `}
                  >
                    {tab.icon}
                  </div>

                  {/* Label */}
                  <span
                    className={`
                      text-xs font-medium
                      ${active ? 'font-semibold' : 'font-normal'}
                    `}
                  >
                    {tab.label}
                  </span>

                  {/* Active indicator (subtle line at top) */}
                  {active && (
                    <div
                      className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-1 bg-white rounded-full"
                      aria-hidden="true"
                    />
                  )}
                </NavLink>
              );
            })}
          </div>
        </div>
      </nav>
    </>
  );
};

export default BottomTabBar;
