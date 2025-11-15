import React from 'react';

/**
 * AlphaBadge - Alpha Version Indicator
 *
 * Displays an "ALPHA" badge to indicate the app is in alpha testing.
 * Positioned in top-right corner by default (fixed position).
 *
 * Design:
 * - Purple gradient border
 * - Glass morphism effect
 * - Subtle animation (pulse)
 * - Mobile-responsive sizing
 *
 * @param {string} position - Position style: 'fixed' (default) or 'absolute'
 * @param {string} variant - Style variant: 'default' | 'minimal'
 */
const AlphaBadge = ({ position = 'fixed', variant = 'default' }) => {
  const positionClass = position === 'fixed' ? 'fixed' : 'absolute';

  if (variant === 'minimal') {
    return (
      <div className={`${positionClass} top-4 right-4 z-50`}>
        <div className="px-2 py-1 text-xs font-bold text-purple-300 bg-purple-900/30 border border-purple-500/30 rounded backdrop-blur-sm">
          ALPHA
        </div>
      </div>
    );
  }

  return (
    <div className={`${positionClass} top-4 left-1/2 -translate-x-1/2 z-50`}>
      <div className="group relative">
        {/* Badge */}
        <div className="glass border-2 border-purple-500/50 rounded-lg px-4 py-2 md:px-5 md:py-2.5 flex items-center justify-center hover:border-purple-400/70 transition-all duration-300 animate-pulse-slow">
          {/* Gradient glow effect */}
          <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-pink-500/10 rounded-lg blur-sm opacity-50 group-hover:opacity-75 transition-opacity"></div>

          {/* Text */}
          <div className="relative">
            <div className="text-sm md:text-base font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-300 to-pink-300 tracking-wider">
              ALPHA
            </div>
          </div>
        </div>

        {/* Tooltip on hover (desktop only) */}
        <div className="hidden md:block absolute top-full left-1/2 -translate-x-1/2 mt-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
          <div className="glass border border-white/10 rounded-lg px-3 py-2 text-xs text-white/70 whitespace-nowrap shadow-xl">
            Alpha Testing - v0.1
          </div>
        </div>
      </div>
    </div>
  );
};

export default AlphaBadge;
