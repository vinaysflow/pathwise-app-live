import React, { useState, useEffect } from 'react';
import { sessionAdapter } from '../../lib/storage';

/**
 * Combined Onboarding Modal - P1.12
 *
 * Streamlined 2-step onboarding that combines:
 * 1. Age Verification (COPPA compliance)
 * 2. Data Consent (FERPA compliance)
 *
 * Mobile-first, Gen Alpha optimized design
 */

const OnboardingModal = ({ onComplete, forceShow = false }) => {
  const [step, setStep] = useState(null); // null, 'age', 'consent', 'complete'
  const [isBlocked, setIsBlocked] = useState(false);
  const hasCalledComplete = React.useRef(false);

  // Initialize step based on sessionStorage (but respect forceShow flag)
  useEffect(() => {
    // If forceShow is true (from marketing page), always start from beginning
    if (forceShow) {
      setStep('age');
      return;
    }

    // Otherwise check sessionStorage for resume capability
    const ageVerified = sessionAdapter.getItem('age_verified');
    const consentGiven = sessionAdapter.getItem('consent_given');

    if (ageVerified === 'true' && consentGiven === 'true') {
      setStep('complete');
      if (!hasCalledComplete.current && onComplete) {
        hasCalledComplete.current = true;
        setTimeout(() => onComplete(), 100);
      }
    } else if (ageVerified === 'true') {
      setStep('consent');
    } else {
      setStep('age');
    }
  }, []); // Empty dependency array - only run once on mount

  const handleAgeVerified = () => {
    sessionAdapter.setItem('age_verified', 'true');
    setStep('consent');
  };

  const handleAgeBlocked = () => {
    setIsBlocked(true);
  };

  const handleConsentGiven = () => {
    // Guard against multiple calls
    if (hasCalledComplete.current) {
      if (import.meta.env.DEV) console.log('⚠️ Consent already processed');
      return;
    }

    hasCalledComplete.current = true;
    sessionAdapter.setItem('consent_given', 'true');
    sessionAdapter.setItem('consent_date', new Date().toISOString());
    setStep('complete');

    if (onComplete) {
      setTimeout(() => onComplete(), 300);
    }
  };

  // Don't render if complete
  if (step === 'complete') return null;

  // Blocked screen (under 13)
  if (isBlocked) {
    return (
      <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center p-4 z-[100] fade-in">
        <div className="glass rounded-2xl p-6 md:p-8 max-w-md w-full shadow-2xl">
          <div className="text-center">
            <div className="text-5xl md:text-6xl mb-4">🚫</div>
            <h2 className="text-xl md:text-2xl font-bold text-white mb-4">Access Restricted</h2>
            <p className="mb-4 text-white/80 text-sm md:text-base">
              This application is designed for users <strong className="text-white">13 years and older</strong>.
            </p>
            <p className="mb-6 text-xs md:text-sm text-white/60">
              If you're under 13, please ask a parent or guardian to help you, or come back when you turn 13.
            </p>
            <button
              onClick={() => setIsBlocked(false)}
              className="w-full px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-all font-medium"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Step 1: Age Verification
  if (step === 'age') {
    return (
      <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center p-4 z-[100] fade-in">
        <div className="glass rounded-2xl p-6 md:p-8 max-w-md w-full shadow-2xl">
          <div className="text-center">
            {/* Progress Indicator */}
            <div className="flex justify-center gap-2 mb-6">
              <div className="w-16 h-1.5 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full"></div>
              <div className="w-16 h-1.5 bg-white/20 rounded-full"></div>
            </div>

            <div className="text-5xl md:text-6xl mb-4">🎓</div>
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-3">Quick Check</h2>
            <p className="mb-6 text-white/70 text-sm md:text-base">
              Are you 13 or older?
            </p>

            <div className="space-y-3">
              <button
                onClick={handleAgeVerified}
                className="w-full px-6 py-4 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-xl hover:from-green-600 hover:to-emerald-600 transition-all font-semibold text-base md:text-lg shadow-lg hover:shadow-green-500/50 active:scale-95"
              >
                Yes, I'm 13+
              </button>
              <button
                onClick={handleAgeBlocked}
                className="w-full px-6 py-3 bg-white/10 hover:bg-white/20 text-white/70 rounded-xl transition-all font-medium border border-white/20"
              >
                No, I'm under 13
              </button>
            </div>

            <div className="mt-6 p-3 bg-blue-500/10 border border-blue-500/30 rounded-xl">
              <p className="text-xs text-blue-200/90">
                <strong>COPPA:</strong> We need to verify you're 13+ to continue. No account needed yet!
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Step 2: Consent
  if (step === 'consent') {
    return (
      <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center p-4 z-[100] fade-in">
        <div className="glass rounded-2xl p-6 md:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
          <div className="text-center mb-6">
            {/* Progress Indicator */}
            <div className="flex justify-center gap-2 mb-6">
              <div className="w-16 h-1.5 bg-white/30 rounded-full"></div>
              <div className="w-16 h-1.5 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full"></div>
            </div>

            <div className="text-5xl md:text-6xl mb-4">📋</div>
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-2">Quick Privacy Check</h2>
            <p className="text-white/70 text-sm md:text-base">We keep it simple and transparent</p>
          </div>

          <div className="space-y-4 text-left mb-6">
            {/* What We Collect - Compact */}
            <div className="bg-white/5 rounded-xl p-4 md:p-5 border border-white/10">
              <h3 className="text-base md:text-lg font-semibold text-white mb-3 flex items-center gap-2">
                <span>📊</span>
                What We Collect
              </h3>
              <ul className="space-y-1.5 text-white/80 text-xs md:text-sm">
                <li className="flex items-start gap-2">
                  <span className="text-green-400 mt-0.5">✓</span>
                  <span>Academic data (GPA, test scores)</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-400 mt-0.5">✓</span>
                  <span>Preferences (budget, location, major)</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-400 mt-0.5">✓</span>
                  <span>Your saved schools & applications</span>
                </li>
              </ul>
            </div>

            {/* Why - Compact */}
            <div className="bg-white/5 rounded-xl p-4 md:p-5 border border-white/10">
              <h3 className="text-base md:text-lg font-semibold text-white mb-3 flex items-center gap-2">
                <span>🎯</span>
                Why We Need It
              </h3>
              <ul className="space-y-1.5 text-white/80 text-xs md:text-sm">
                <li className="flex items-start gap-2">
                  <span className="text-blue-400 mt-0.5">•</span>
                  <span>Match you with perfect colleges</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-400 mt-0.5">•</span>
                  <span>Find scholarships you qualify for</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-400 mt-0.5">•</span>
                  <span>Track your application progress</span>
                </li>
              </ul>
            </div>

            {/* Important - Compact */}
            <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 md:p-5">
              <h3 className="text-base md:text-lg font-semibold text-green-200 mb-3 flex items-center gap-2">
                <span>✨</span>
                The Good Stuff
              </h3>
              <ul className="space-y-1.5 text-green-200/90 text-xs md:text-sm">
                <li>• We <strong>never</strong> share or sell your data</li>
                <li>• You can delete everything anytime</li>
                <li>• No account required to get started</li>
                <li>• Your data is encrypted & secure</li>
              </ul>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3">
            <button
              onClick={handleConsentGiven}
              className="w-full px-6 py-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-xl hover:from-blue-600 hover:to-purple-700 transition-all font-semibold text-base md:text-lg shadow-lg active:scale-95"
            >
              I Accept - Let's Go! 🚀
            </button>
            <button
              onClick={() => setStep('age')}
              className="w-full px-6 py-2 bg-white/10 hover:bg-white/20 text-white/70 rounded-xl transition-all font-medium text-sm"
            >
              ← Back
            </button>
          </div>

          {/* FERPA Notice */}
          <div className="mt-4 text-center text-xs text-white/50">
            <p>FERPA, COPPA & GDPR compliant. No spam, ever.</p>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default OnboardingModal;
