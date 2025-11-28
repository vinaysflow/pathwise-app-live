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
      className="min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8 py-12 bg-gradient-to-br from-purple-600 via-blue-500 to-pink-500 transition-all duration-700"
    >
      <div className="max-w-4xl mx-auto text-center">
        {/* Main Headline */}
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">
          Democratizing College Admissions
        </h1>

        {/* Subtitle / Value Proposition */}
        <p className="text-xl sm:text-2xl text-white/90 mb-10 max-w-3xl mx-auto leading-relaxed">
          AI-powered personalized college matching that levels the playing field.
          Get expert guidance without the $10,000 consultant price tag.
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
    </section>
  );
}

HeroSection.propTypes = {
  onCTAClick: PropTypes.func,
};
