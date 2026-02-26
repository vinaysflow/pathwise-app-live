import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import OnboardingModal from '../components/compliance/OnboardingModal';
import HeroSplash from '../components/branding/HeroSplash';
import MarketingNavbar from '../components/marketing/MarketingNavbar';
import HeroSection from '../components/marketing/HeroSection';
import ValueCards from '../components/marketing/ValueCards';
import MarketingFooter from '../components/marketing/MarketingFooter';
import { storageAdapter, sessionAdapter } from '../lib/storage';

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
  const [showSplash, setShowSplash] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Dark mode effect
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // CORRECT FLOW: Splash → Consent → Profile → Results
  // IMPORTANT: Use sessionStorage for guest mode (auto-resets on tab close)
  useEffect(() => {
    // Check for ?reset query param to clear session (for testing)
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('reset') === 'true') {
      if (import.meta.env.DEV) console.log('🔄 Resetting session...');
      sessionAdapter.clear();
      storageAdapter.clear();
      // Remove query param and reload
      window.history.replaceState({}, '', window.location.pathname);
    }

    // Don't redirect if showing onboarding or splash - let marketing page show
    const splashShown = sessionAdapter.getItem('splash_shown');
    if (!splashShown) {
      // First time visitor - just show marketing page (no auto-splash)
      setIsLoading(false);
      return;
    }

    // Check if they've completed consent
    const ageVerified = sessionAdapter.getItem('age_verified');
    const consentGiven = sessionAdapter.getItem('consent_given');

    // Check if profile is complete
    const profileData = sessionAdapter.getItem('profile');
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
    }

    // Done loading
    setIsLoading(false);
  }, [navigate]);

  const handleCTAClick = () => {
    // User clicked "Try it for FREE" button
    sessionAdapter.setItem('splash_shown', 'true');
    setShowSplash(true);
  };

  const handleSplashComplete = () => {
    // Splash animation finished, now show onboarding
    setShowSplash(false);
    setShowOnboarding(true);
  };

  const handleOnboardingComplete = () => {
    // Consent completed → go to auth, then profile setup
    setShowOnboarding(false);
    navigate('/auth?from=onboarding');
  };

  const handleSignIn = () => {
    navigate('/auth');
  };

  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="gradient-bg min-h-screen-dvh flex items-center justify-center p-4">
        <div className="text-center">
          <div className="inline-block w-16 h-16 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin mb-4"></div>
          <p className="text-white/70">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Marketing Landing Page */}
      <div className="min-h-screen-dvh bg-white dark:bg-gray-900 transition-colors duration-300">
        <MarketingNavbar
          isDarkMode={isDarkMode}
          onToggleDarkMode={toggleDarkMode}
          onSignIn={handleSignIn}
        />
        <HeroSection onCTAClick={handleCTAClick} />
        <ValueCards />
        <MarketingFooter />
      </div>

      {/* Splash Screen */}
      {showSplash && <HeroSplash onComplete={handleSplashComplete} />}

      {/* Onboarding Modal */}
      {showOnboarding && (
        <OnboardingModal onComplete={handleOnboardingComplete} />
      )}
    </>
  );
};

export default LandingPage;
