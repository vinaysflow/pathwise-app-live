import React from 'react';

/**
 * MarketingNavbar Component
 *
 * Simple navigation bar for marketing landing page
 * - Transparent background with glass morphism on scroll
 * - Logo on left, Sign In button on right
 * - Fully responsive and accessible
 *
 * @param {Function} onSignIn - Callback when sign in button clicked
 */
const MarketingNavbar = ({ onSignIn }) => {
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

          {/* Sign In Button */}
          <div>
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
