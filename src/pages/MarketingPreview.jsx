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
 * 4. Guest sign in → Profile setup → Results
 */
export default function MarketingPreview() {
  const navigate = useNavigate();
  const { signInAsGuest, currentUser } = useAuth();
  const [isDarkMode, setIsDarkMode] = useState(false);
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
    if (currentUser && !sessionStorage.getItem('new_guest_signup')) {
      console.log('🔄 Existing user detected, redirecting to dashboard...');
      navigate('/dashboard');
    } else if (currentUser && sessionStorage.getItem('new_guest_signup')) {
      console.log('✅ New guest signup in progress, skipping dashboard redirect');
    }
  }, [currentUser, navigate]);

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
      console.log('⚠️ Onboarding already processed, skipping...');
      return;
    }
    onboardingCompleteRef.current = true;

    console.log('✅ Onboarding complete, starting guest sign in...');

    try {
      // Mark this as new guest signup BEFORE anything else
      sessionStorage.setItem('new_guest_signup', 'true');

      // Close modal
      setShowOnboarding(false);

      // Sign in as guest (synchronous, returns immediately)
      const result = signInAsGuest('student');

      if (result.data) {
        console.log('✅ Guest sign-in successful, navigating to profile setup...');
        // Navigate immediately
        navigate('/profile-setup');
        // Remove flag after navigation completes
        setTimeout(() => {
          sessionStorage.removeItem('new_guest_signup');
        }, 1000);
      } else {
        console.error('❌ Guest sign-in failed:', result.error);
        onboardingCompleteRef.current = false;
        sessionStorage.removeItem('new_guest_signup');
      }
    } catch (error) {
      console.error('Error during onboarding:', error);
      onboardingCompleteRef.current = false;
      sessionStorage.removeItem('new_guest_signup');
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
      <div className="min-h-screen bg-white dark:bg-gray-900 transition-colors duration-300">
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
