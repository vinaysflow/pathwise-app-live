import React from 'react';

/**
 * FinalCTA Component
 *
 * Final conversion opportunity before footer.
 * Creates urgency and reinforces value proposition.
 *
 * Placement: After SocialProof, before MarketingFooter
 */
export default function FinalCTA({ onGetStarted }) {
  return (
    <section className="py-32 px-4 relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-pink-500/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      <div className="max-w-4xl mx-auto text-center relative z-10">
        {/* Urgency Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-500/20 to-pink-500/20 backdrop-blur-sm rounded-full border border-purple-500/30 mb-8">
          <span className="text-2xl animate-bounce">⏰</span>
          <span className="text-sm font-medium text-gray-900 dark:text-white">
            College application season is here
          </span>
        </div>

        {/* Main Headline */}
        <h2 className="text-4xl md:text-6xl font-bold text-gray-900 dark:text-white mb-6">
          Ready to Find Your
          <br />
          <span className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
            Perfect Colleges?
          </span>
        </h2>

        {/* Subheadline */}
        <p className="text-xl md:text-2xl text-gray-600 dark:text-white/80 mb-12 max-w-2xl mx-auto">
          Join thousands of students who found their dream schools with PathWiz
        </p>

        {/* CTA Button */}
        <button
          onClick={onGetStarted}
          data-testid="marketing-cta-final"
          className="group relative px-12 py-6 text-xl font-bold text-white bg-gradient-to-r from-purple-600 to-pink-600 rounded-full hover:scale-105 transition-all duration-300 shadow-2xl hover:shadow-purple-500/50"
        >
          <span className="relative z-10 flex items-center gap-3">
            Get Started - It's Free
            <svg
              className="w-6 h-6 group-hover:translate-x-1 transition-transform"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 7l5 5m0 0l-5 5m5-5H6"
              />
            </svg>
          </span>

          {/* Animated gradient overlay on hover */}
          <div className="absolute inset-0 bg-gradient-to-r from-pink-600 to-purple-600 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
        </button>

        {/* Trust Elements */}
        <div className="mt-8 flex flex-col md:flex-row items-center justify-center gap-4 md:gap-8 text-sm text-gray-600 dark:text-white/60">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                clipRule="evenodd"
              />
            </svg>
            <span>No credit card required</span>
          </div>

          <div className="flex items-center gap-2">
            <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                clipRule="evenodd"
              />
            </svg>
            <span>Setup takes 2 minutes</span>
          </div>

          <div className="flex items-center gap-2">
            <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                clipRule="evenodd"
              />
            </svg>
            <span>100% free forever</span>
          </div>
        </div>

        {/* Value Reinforcement */}
        <div className="mt-12 pt-12 border-t border-gray-200 dark:border-white/10">
          <p className="text-gray-500 dark:text-white/50 text-sm max-w-2xl mx-auto">
            <strong className="text-gray-900 dark:text-white">Why wait?</strong> Students who start
            early have more time to research, refine their lists, and prepare stronger applications.
            Get your personalized matches now and stay ahead of deadlines.
          </p>
        </div>
      </div>
    </section>
  );
}
