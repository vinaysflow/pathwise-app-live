import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import MarketingNavbar from '../components/marketing/MarketingNavbar';
import HeroSection from '../components/marketing/HeroSection';
import ValueCards from '../components/marketing/ValueCards';
import AppPreview from '../components/marketing/AppPreview';
import SocialProof from '../components/marketing/SocialProof';
import FinalCTA from '../components/marketing/FinalCTA';
import MarketingFooter from '../components/marketing/MarketingFooter';
import HeroSplash from '../components/branding/HeroSplash';
import OnboardingModal from '../components/compliance/OnboardingModal';

/**
 * Marketing Landing Page (COMPLETE VERSION)
 *
 * Full marketing funnel with social proof and multiple conversion points.
 *
 * Page Structure:
 * 1. Hero Section (Awareness)
 * 2. Value Cards (Interest)
 * 3. App Preview (Desire - visual proof)
 * 4. Social Proof (Desire - validation)
 * 5. Final CTA (Action - conversion)
 * 6. Footer
 *
 * User Flow:
 * 1. Marketing page with CTA
 * 2. Click CTA → Splash screen
 * 3. Onboarding modal (consent + age verification)
 * 4. Sign in → Profile setup → Results
 */
export default function MarketingPreview() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [showSplash, setShowSplash] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const onboardingCompleteRef = useRef(false);

  useEffect(() => {
    // Apply dark mode class to document
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Redirect existing users to dashboard
  useEffect(() => {
    if (user) {
      if (import.meta.env.DEV) console.log('🔄 Existing user detected, redirecting to dashboard...');
      navigate('/dashboard');
    }
  }, [user, navigate]);

  const handleCTAClick = () => {
    // Reset guard for fresh flow
    onboardingCompleteRef.current = false;
    setShowSplash(true);
  };

  const handleSplashComplete = () => {
    setShowSplash(false);
    setShowOnboarding(true);
  };

  const handleOnboardingComplete = () => {
    // Prevent multiple calls
    if (onboardingCompleteRef.current) {
      if (import.meta.env.DEV) console.log('⚠️ Onboarding already processed, skipping...');
      return;
    }
    onboardingCompleteRef.current = true;

    if (import.meta.env.DEV) console.log('✅ Onboarding complete, navigating to auth...');
    try {
      // Close modal
      setShowOnboarding(false);
      navigate('/auth?from=onboarding');
    } catch (error) {
      console.error('Error during onboarding:', error);
      onboardingCompleteRef.current = false;
    }
  };

  const handleSignIn = () => {
    navigate('/auth');
  };

  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
  };

  return (
    <>
      <div className="min-h-screen-dvh bg-white dark:bg-gray-900 transition-colors duration-300">
        <MarketingNavbar
          isDarkMode={isDarkMode}
          onToggleDarkMode={toggleDarkMode}
          onSignIn={handleSignIn}
        />
        <HeroSection onCTAClick={handleCTAClick} />
        <ValueCards />
        <AppPreview />
        <SocialProof />
        <FinalCTA onGetStarted={handleCTAClick} />
        <MarketingFooter />
      </div>

      {/* Splash Screen */}
      {showSplash && <HeroSplash onComplete={handleSplashComplete} />}

      {/* Onboarding Modal */}
      {showOnboarding && (
        <OnboardingModal
          forceShow={true}
          onComplete={handleOnboardingComplete}
        />
      )}
    </>
  );
}
