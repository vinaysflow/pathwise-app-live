import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import OnboardingModal from '../components/compliance/OnboardingModal';
import HeroSplash from '../components/branding/HeroSplash';
import AlphaBadge from '../components/branding/AlphaBadge';

/**
 * Landing Page - CORRECT FLOW (User Approved)
 *
 * Simplified onboarding flow:
 * 1. Consent FIRST (age verification + terms) - REGULATORY REQUIREMENT
 * 2. Quick profile (6 fields, lightweight) → /profile-setup
 * 3. Email collection (with "Skip" option) - AFTER they fill profile
 * 4. Instant matches → /results
 * 5. Optional: "Enhance Profile" button → ProfileSetupPageEnhanced
 *
 * EMAIL COMES AFTER PROFILE (they've invested time, higher conversion)
 *
 * Mobile-first, Gen Alpha optimized
 */

const LandingPage = () => {
  const navigate = useNavigate();
  const { signInAsGuest } = useAuth();
  const [showSplash, setShowSplash] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // CORRECT FLOW: Splash → Consent → Profile → Results
  // IMPORTANT: Use sessionStorage for guest mode (auto-resets on tab close)
  useEffect(() => {
    // Check for ?reset query param to clear session (for testing)
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('reset') === 'true') {
      console.log('🔄 Resetting session...');
      sessionStorage.clear();
      localStorage.clear();
      // Remove query param and reload
      window.history.replaceState({}, '', window.location.pathname);
    }

    // Check if splash has been shown this session
    const splashShown = sessionStorage.getItem('splash_shown');

    if (!splashShown) {
      // First time visitor this session - show splash
      setShowSplash(true);
      setIsLoading(false);
      return;
    }

    // Splash already shown, proceed with normal flow
    const ageVerified = sessionStorage.getItem('age_verified');
    const consentGiven = sessionStorage.getItem('consent_given');

    // Check if profile is complete
    const profileData = sessionStorage.getItem('profile');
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

    // If consent given, go directly to profile setup
    if (ageVerified === 'true' && consentGiven === 'true') {
      navigate('/profile-setup');
    } else {
      // New user - show consent FIRST (regulatory requirement)
      setShowOnboarding(true);
    }

    // Done loading
    setIsLoading(false);
  }, [navigate]);

  const handleSplashComplete = () => {
    // Splash animation finished, now check consent
    setShowSplash(false);

    const ageVerified = sessionStorage.getItem('age_verified');
    const consentGiven = sessionStorage.getItem('consent_given');

    if (ageVerified === 'true' && consentGiven === 'true') {
      navigate('/profile-setup');
    } else {
      setShowOnboarding(true);
    }
  };

  const handleOnboardingComplete = () => {
    // Consent completed → Go directly to Quick Profile
    setShowOnboarding(false);
    signInAsGuest('student');
    navigate('/profile-setup');
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="gradient-bg min-h-screen flex items-center justify-center p-4">
        <div className="text-center">
          <div className="inline-block w-16 h-16 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin mb-4"></div>
          <p className="text-white/70">Loading...</p>
        </div>
      </div>
    );
  }

  // Show splash screen first
  if (showSplash) {
    return <HeroSplash onComplete={handleSplashComplete} />;
  }

  return (
    <div className="gradient-bg min-h-screen flex items-center justify-center p-4 md:p-6">
      {/* Alpha Badge */}
      <AlphaBadge />

      {/* Onboarding Modal - SHOW CONSENT FIRST (regulatory requirement) */}
      {showOnboarding && (
        <OnboardingModal onComplete={handleOnboardingComplete} />
      )}

      {/* Placeholder - users will be redirected after consent */}
      {!showOnboarding && (
        <div className="text-center">
          <div className="inline-block w-16 h-16 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin mb-4"></div>
          <p className="text-white/70">Redirecting...</p>
        </div>
      )}
    </div>
  );
};

export default LandingPage;
