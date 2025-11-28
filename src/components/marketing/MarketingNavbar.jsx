import React from 'react';

/**
 * MarketingNavbar Component
 *
 * Simple navigation bar for marketing landing page
 * - Transparent background with glass morphism on scroll
 * - Logo on left, dark mode toggle + Sign In button on right
 * - Fully responsive and accessible
 *
 * @param {Function} onSignIn - Callback when sign in button clicked
 * @param {Boolean} isDarkMode - Current dark mode state
 * @param {Function} onToggleDarkMode - Callback to toggle dark mode
 */
const MarketingNavbar = ({ onSignIn, isDarkMode, onToggleDarkMode }) => {
  return (
    <nav
      data-testid="marketing-navbar"
      className="fixed top-0 w-full z-50 bg-white/10 backdrop-blur-md border-b border-white/20 transition-all duration-300"
      role="navigation"
      aria-label="Main navigation"
    >
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="flex justify-between items-center h-20 md:h-24">
          {/* Logo */}
          <div className="flex-shrink-0">
            <img
              src="/logo.png"
              alt="MyPathWiz"
              className="h-10 w-auto md:h-12 object-contain"
              style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))' }}
            />
          </div>

          {/* Right Side: Dark Mode Toggle + Sign In */}
          <div className="flex items-center gap-4">
            {/* Dark Mode Toggle */}
            <button
              onClick={onToggleDarkMode}
              className="p-2 rounded-full bg-white/20 hover:bg-white/30 transition-all duration-300"
              aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDarkMode ? (
                // Sun icon
                <svg className="w-6 h-6 text-yellow-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              ) : (
                // Moon icon
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              )}
            </button>

            {/* Sign In Button */}
            <button
              onClick={onSignIn}
              className="px-8 py-3 rounded-full bg-white text-purple-600 hover:bg-white/90 font-semibold transition-all duration-300 hover:scale-105 shadow-lg"
              aria-label="Sign in"
            >
              Sign In
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default MarketingNavbar;
