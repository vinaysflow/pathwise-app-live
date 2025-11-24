import React from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * MarketingLandingPage - Clean, Mobile-First Marketing Page
 *
 * CORRECT FLOW: "Get Started" → Navigate to "/" → FERPA Consent → Profile → Results
 */
export default function MarketingLandingPage() {
  const navigate = useNavigate();

  const handleGetStarted = () => {
    // Navigate to existing consent flow (DO NOT bypass FERPA)
    navigate('/');
  };

  return (
    <div className="gradient-bg min-h-screen flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Logo - CENTERED */}
      <div className="absolute top-8 left-1/2 transform -translate-x-1/2">
        <img
          src="/logo.png"
          alt="MyPathWiz"
          className="h-16 w-auto md:h-20"
        />
      </div>

      {/* Main Content */}
      <div className="max-w-3xl mx-auto text-center space-y-10 px-4 mt-16">
        {/* Headline */}
        <div className="space-y-4">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white leading-tight">
            Find Your Perfect College Match
          </h1>
          <p className="text-lg md:text-xl text-white/90 leading-relaxed max-w-2xl mx-auto">
            Data-driven recommendations, real admission probabilities, and financial clarity—all in one place
          </p>
        </div>

        {/* Problem Stats - Clean infographic style */}
        <div className="glass rounded-3xl p-8 space-y-6">
          <h3 className="text-white font-bold text-xl mb-4">The College Application Problem</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="text-white">
              <div className="text-4xl font-bold mb-1">76%</div>
              <div className="text-sm text-white/80">Students stressed by college apps</div>
            </div>
            <div className="text-white">
              <div className="text-4xl font-bold mb-1">$2B</div>
              <div className="text-sm text-white/80">Scholarships unclaimed yearly</div>
            </div>
            <div className="text-white">
              <div className="text-4xl font-bold mb-1">2M</div>
              <div className="text-sm text-white/80">Students navigate this alone</div>
            </div>
            <div className="text-white">
              <div className="text-4xl font-bold mb-1">$800</div>
              <div className="text-sm text-white/80">Wasted on wrong schools</div>
            </div>
          </div>
        </div>

        {/* Primary CTA */}
        <button
          onClick={handleGetStarted}
          className="touch-target bg-white text-purple-700 px-10 py-5 rounded-xl font-bold text-xl shadow-2xl hover:shadow-white/20 hover:scale-105 transition-all duration-200 w-full max-w-md mx-auto"
        >
          Get Started Free
        </button>

        {/* Trust Indicators */}
        <div className="flex flex-col md:flex-row items-center justify-center gap-6 text-white/80 text-sm">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
            <span>No credit card</span>
          </div>
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
            <span>Takes 3 minutes</span>
          </div>
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
            <span>1,000+ schools</span>
          </div>
        </div>

        {/* Key Benefits */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
          <div className="glass rounded-2xl p-6 text-white hover:scale-105 transition-transform">
            <div className="text-5xl mb-4">🎯</div>
            <h3 className="font-bold text-lg mb-2">Smart Matching</h3>
            <p className="text-sm text-white/80">AI-powered recommendations based on your profile</p>
          </div>
          <div className="glass rounded-2xl p-6 text-white hover:scale-105 transition-transform">
            <div className="text-5xl mb-4">💰</div>
            <h3 className="font-bold text-lg mb-2">Financial Clarity</h3>
            <p className="text-sm text-white/80">See real costs before you apply</p>
          </div>
          <div className="glass rounded-2xl p-6 text-white hover:scale-105 transition-transform">
            <div className="text-5xl mb-4">📊</div>
            <h3 className="font-bold text-lg mb-2">Know Your Chances</h3>
            <p className="text-sm text-white/80">Realistic admission probabilities</p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="absolute bottom-6 text-center text-white/60 text-xs">
        <p>© 2025 MyPathWiz. FERPA Compliant.</p>
      </div>
    </div>
  );
}
