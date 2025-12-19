import React from 'react';
import PropTypes from 'prop-types';

export default function HeroSection({ onCTAClick = null }) {
  const handleCTAClick = () => {
    if (onCTAClick) {
      onCTAClick();
    }
  };

  return (
    <section
      className="relative min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8 py-12 bg-gradient-to-br from-purple-600 via-blue-500 to-pink-500 transition-all duration-700 overflow-hidden"
      style={{
        backgroundImage: `
          url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.15'/%3E%3C/svg%3E"),
          linear-gradient(to bottom right, rgb(147, 51, 234), rgb(59, 130, 246), rgb(236, 72, 153))
        `,
      }}
    >
      <div className="max-w-4xl mx-auto text-center">
        {/* Main Headline */}
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">
          Navigate College Admissions with Confidence
        </h1>

        {/* Subtitle / Value Proposition */}
        <p className="text-xl sm:text-2xl text-white/90 mb-10 max-w-3xl mx-auto leading-relaxed">
          AI-powered college matching finds schools you'll love and can afford. Track deadlines, write essays,
          and plan financial aid - all in one place. Professional guidance for $89/year vs. $5,000+ consultants.
        </p>

        {/* CTA Button */}
        <button
          type="button"
          onClick={handleCTAClick}
          className="btn-primary text-lg px-8 py-4 rounded-lg shadow-2xl hover:shadow-3xl transform hover:scale-105 transition-all duration-200"
        >
          Try it for FREE
        </button>
      </div>

      {/* Scroll Indicator */}
      <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 animate-bounce">
        <svg
          className="w-6 h-6 text-white/70"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path d="M19 14l-7 7m0 0l-7-7m7 7V3"></path>
        </svg>
      </div>
    </section>
  );
}

HeroSection.propTypes = {
  onCTAClick: PropTypes.func,
};
