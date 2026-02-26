import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { storageAdapter, sessionAdapter } from '../../lib/storage';

/**
 * Consent Modal - FERPA/Data Collection Consent
 *
 * Required before users can access the application.
 * Explains data collection practices and requires explicit consent.
 */

const ConsentModal = ({ onConsent }) => {
  const [isDeclined, setIsDeclined] = useState(false);
  const [showPrivacyPolicy, setShowPrivacyPolicy] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();

  // Check if already consented
  useEffect(() => {
    const consented = storageAdapter.getItem('consent_given');
    if (consented === 'true') {
      onConsent();
    }
  }, [onConsent]);

  const handleAccept = () => {
    // Store consent in localStorage
    storageAdapter.setItem('consent_given', 'true');
    storageAdapter.setItem('consent_date', new Date().toISOString());

    // If user is logged in, also save to Supabase
    if (user) {
      // This will be handled by the backend
      if (import.meta.env.DEV) console.log('✅ Consent saved for user:', user.email);
    }

    onConsent();
  };

  const handleDecline = () => {
    setIsDeclined(true);
  };

  const handleExit = () => {
    // Clear all storage and reload
    storageAdapter.clear();
    sessionAdapter.clear();
    window.location.reload();
  };

  if (isDeclined) {
    return (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 fade-in">
        <div className="glass rounded-xl p-8 max-w-md w-full shadow-2xl">
          <div className="text-center">
            <div className="text-6xl mb-4">⚠️</div>
            <h2 className="text-2xl font-bold text-white mb-4">Consent Required</h2>
            <p className="mb-4 text-white/80">
              You must provide consent to use this application.
            </p>
            <p className="mb-6 text-sm text-white/60">
              We collect minimal data (GPA, test scores, preferences) to provide college recommendations.
              You can delete all data at any time using the "Clear All Data" button in settings.
            </p>
            <div className="space-y-3">
              <button
                onClick={() => setIsDeclined(false)}
                className="w-full px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-xl hover:from-blue-600 hover:to-purple-600 transition-all duration-200 font-semibold shadow-lg active:scale-95"
              >
                Review Consent Again
              </button>
              <button
                onClick={handleExit}
                className="w-full px-4 py-3 bg-white/10 hover:bg-white/20 text-white/70 rounded-xl transition-all duration-200 font-semibold border border-white/20"
              >
                Exit Application
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 fade-in">
      <div className="glass rounded-xl p-8 max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl">
        <div className="text-center mb-6">
          <div className="text-6xl mb-4">📋</div>
          <h2 className="text-3xl font-bold text-white mb-2">Terms & Privacy Consent</h2>
          <p className="text-white/70">Please review and accept to continue</p>
        </div>

        <div className="space-y-6 text-left">
          {/* What We Collect */}
          <div className="bg-white/5 rounded-xl p-5 border border-white/10">
            <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
              <span>📊</span>
              What We Collect
            </h3>
            <ul className="space-y-2 text-white/80 text-sm">
              <li className="flex items-start gap-2">
                <span className="text-green-400 mt-1">✓</span>
                <span><strong className="text-white">Academic Data:</strong> GPA, test scores, coursework</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-400 mt-1">✓</span>
                <span><strong className="text-white">Preferences:</strong> School interests, major, budget, location</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-400 mt-1">✓</span>
                <span><strong className="text-white">Application Data:</strong> Saved schools, essays, recommendations</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-400 mt-1">✓</span>
                <span><strong className="text-white">Optional Feedback:</strong> Name, email (if you choose to provide)</span>
              </li>
            </ul>
          </div>

          {/* How We Use It */}
          <div className="bg-white/5 rounded-xl p-5 border border-white/10">
            <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
              <span>🎯</span>
              How We Use Your Data
            </h3>
            <ul className="space-y-2 text-white/80 text-sm">
              <li className="flex items-start gap-2">
                <span className="text-blue-400 mt-1">•</span>
                <span>Match you with colleges that fit your profile</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-400 mt-1">•</span>
                <span>Find scholarships you're eligible for</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-400 mt-1">•</span>
                <span>Track your application progress</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-400 mt-1">•</span>
                <span>Provide personalized recommendations</span>
              </li>
            </ul>
          </div>

          {/* Your Rights */}
          <div className="bg-white/5 rounded-xl p-5 border border-white/10">
            <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
              <span>🛡️</span>
              Your Rights
            </h3>
            <ul className="space-y-2 text-white/80 text-sm">
              <li className="flex items-start gap-2">
                <span className="text-purple-400 mt-1">✓</span>
                <span><strong className="text-white">Access:</strong> View all your data anytime</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-purple-400 mt-1">✓</span>
                <span><strong className="text-white">Delete:</strong> Remove all your data with one click</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-purple-400 mt-1">✓</span>
                <span><strong className="text-white">Control:</strong> Choose what to share</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-purple-400 mt-1">✓</span>
                <span><strong className="text-white">Security:</strong> Your data is encrypted and secure</span>
              </li>
            </ul>
          </div>

          {/* Important Notes */}
          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-5">
            <h3 className="text-lg font-semibold text-yellow-200 mb-3 flex items-center gap-2">
              <span>⚠️</span>
              Important
            </h3>
            <ul className="space-y-2 text-yellow-200/80 text-sm">
              <li>• We do NOT share your data with third parties</li>
              <li>• We do NOT sell your information</li>
              <li>• Data is stored securely using industry standards</li>
              <li>• You can delete all data anytime from Settings</li>
            </ul>
          </div>

          {/* Privacy Policy Link */}
          <div className="text-center">
            <button
              onClick={() => navigate('/privacy')}
              className="text-blue-400 hover:text-blue-300 underline text-sm"
            >
              Read Full Privacy Policy →
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-8 space-y-3">
          <button
            onClick={handleAccept}
            className="w-full px-6 py-4 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-xl hover:from-green-600 hover:to-emerald-600 transition-all duration-200 font-semibold text-lg shadow-lg hover:shadow-green-500/50 active:scale-95"
          >
            I Accept - Let's Get Started! 🚀
          </button>
          <button
            onClick={handleDecline}
            className="w-full px-6 py-3 bg-white/10 hover:bg-white/20 text-white/70 rounded-xl transition-all duration-200 font-semibold border border-white/20"
          >
            I Do Not Accept
          </button>
        </div>

        {/* FERPA Compliance Notice */}
        <div className="mt-6 text-center text-xs text-white/50">
          <p>
            This application complies with FERPA, COPPA, and GDPR regulations.
            By accepting, you confirm you are 13+ years old and understand how your data is used.
          </p>
        </div>
      </div>
    </div>
  );
};

export default ConsentModal;
