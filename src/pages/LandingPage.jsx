import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import EmailCaptureModal from '../components/beta/EmailCaptureModal';
import OnboardingModal from '../components/compliance/OnboardingModal';

/**
 * Landing Page - Role Selection (P1.12 Updated)
 *
 * Progressive onboarding flow:
 * 1. Email capture (beta)
 * 2. Age verification + Consent (combined OnboardingModal)
 * 3. Role selection
 * 4. Quick profile → Instant matches
 *
 * Mobile-first, Gen Alpha optimized
 */

const LandingPage = () => {
  const navigate = useNavigate();
  const { setRole, signInAsGuest } = useAuth();
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [betaEmail, setBetaEmail] = useState(null);

  // Check if user already provided email and completed onboarding
  useEffect(() => {
    const savedEmail = localStorage.getItem('beta_email');
    const ageVerified = localStorage.getItem('age_verified');
    const consentGiven = localStorage.getItem('consent_given');

    // Check if profile is complete
    const profileData = localStorage.getItem('profile');
    if (profileData) {
      try {
        const profile = JSON.parse(profileData);
        if (profile.profile_complete) {
          // User has completed everything, redirect to results
          navigate('/results');
          return;
        }
      } catch (e) {
        console.error('Error parsing profile:', e);
      }
    }

    if (savedEmail) {
      setBetaEmail(savedEmail);
      setShowEmailModal(false);

      // If email but no onboarding, show onboarding
      if (ageVerified !== 'true' || consentGiven !== 'true') {
        setShowOnboarding(true);
      }
    } else {
      // Show modal after short delay for better UX
      setTimeout(() => setShowEmailModal(true), 500);
    }
  }, [navigate]);

  const roles = [
    {
      id: 'student',
      title: 'Student',
      icon: '🎓',
      description: 'I\'m planning my college journey',
      color: 'from-blue-500 to-blue-600',
      features: [
        'Track applications',
        'Manage essays',
        'Search schools',
        'Find scholarships',
      ],
    },
    {
      id: 'parent',
      title: 'Parent',
      icon: '👨‍👩‍👧',
      description: 'I\'m supporting my child\'s journey',
      color: 'from-green-500 to-green-600',
      features: [
        'Monitor progress',
        'Financial planning',
        'Support applications',
        'Stay informed',
      ],
    },
    {
      id: 'counselor',
      title: 'Counselor',
      icon: '👨‍🏫',
      description: 'I\'m guiding students',
      color: 'from-purple-500 to-purple-600',
      features: [
        'Manage multiple students',
        'Track recommendations',
        'Resource library',
        'Progress monitoring',
      ],
    },
  ];

  const handleEmailSuccess = ({ email, role }) => {
    setBetaEmail(email);
    setShowEmailModal(false);

    // Show onboarding modal next (age + consent)
    setShowOnboarding(true);

    // Note: Role selection happens after onboarding is complete
  };

  const handleOnboardingComplete = () => {
    setShowOnboarding(false);
    // User can now select role (role selection cards are visible)
  };

  const handleRoleSelect = (roleId) => {
    setRole(roleId);
    // Sign in as guest for demo purposes
    signInAsGuest(roleId);
    // Navigate to profile setup (quick profile - P1.10)
    navigate('/profile-setup');
  };

  return (
    <div className="gradient-bg min-h-screen flex items-center justify-center p-4 md:p-6">
      {/* Email Capture Modal - BETA MODE */}
      <EmailCaptureModal
        isOpen={showEmailModal}
        onClose={() => setShowEmailModal(false)}
        onSuccess={handleEmailSuccess}
      />

      {/* Onboarding Modal - P1.12: Age + Consent Combined */}
      {showOnboarding && (
        <OnboardingModal onComplete={handleOnboardingComplete} />
      )}

      <div className="max-w-6xl w-full fade-in">
        {/* Header - Mobile Responsive */}
        <div className="text-center mb-8 md:mb-12">
          <h1 className="text-3xl md:text-5xl font-bold text-white mb-3 md:mb-4">
            Welcome to MyPathWiz 🎓
          </h1>
          <p className="text-base md:text-xl text-white/80">
            Your complete college planning and application management platform
          </p>
          {betaEmail && (
            <p className="text-xs md:text-sm text-white/60 mt-2">
              Beta access for: {betaEmail}
            </p>
          )}
        </div>

        {/* Role Selection Cards - Mobile Responsive */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
          {roles.map((role) => (
            <button
              key={role.id}
              onClick={() => handleRoleSelect(role.id)}
              className="glass rounded-xl md:rounded-2xl p-6 md:p-8 hover:scale-105 transition-all duration-300 text-left group hover:shadow-2xl active:scale-95"
            >
              {/* Icon */}
              <div className="text-5xl md:text-6xl mb-3 md:mb-4">{role.icon}</div>

              {/* Title & Description */}
              <h2 className="text-xl md:text-2xl font-bold text-white mb-2">
                {role.title}
              </h2>
              <p className="text-white/70 mb-4 md:mb-6 text-sm md:text-base">{role.description}</p>

              {/* Features */}
              <ul className="space-y-1.5 md:space-y-2 mb-4 md:mb-6">
                {role.features.map((feature, idx) => (
                  <li
                    key={idx}
                    className="text-white/80 text-xs md:text-sm flex items-center gap-2"
                  >
                    <span className="text-green-400">✓</span>
                    {feature}
                  </li>
                ))}
              </ul>

              {/* CTA */}
              <div
                className={`px-4 py-3 rounded-lg bg-gradient-to-r ${role.color} text-white font-semibold text-center group-hover:shadow-lg transition-shadow text-sm md:text-base`}
              >
                Continue as {role.title}
              </div>
            </button>
          ))}
        </div>

        {/* Footer - Mobile Responsive */}
        <div className="text-center mt-8 md:mt-12">
          <p className="text-white/60 text-xs md:text-sm">
            Already have an account?{' '}
            <button
              onClick={() => navigate('/auth')}
              className="text-white underline hover:text-white/80"
            >
              Sign In
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LandingPage;
