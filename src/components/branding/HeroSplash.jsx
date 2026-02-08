import React, { useState, useEffect } from 'react';
import { sessionAdapter } from '../../lib/storage';

/**
 * HeroSplash - Animated Logo Splash Screen
 *
 * Displays the MyPathWiz logo with smooth animations:
 * - 0.0s - 0.5s: Fade in + scale up
 * - 0.5s - 1.5s: Hold steady
 * - 1.5s - 2.0s: Fade out + scale up
 *
 * Shows only once per session (sessionStorage flag)
 *
 * @param {Function} onComplete - Callback when animation completes
 */
const HeroSplash = ({ onComplete }) => {
  const [animationPhase, setAnimationPhase] = useState('fadeIn');

  useEffect(() => {
    // Phase 1: Fade in (0-500ms)
    const fadeInTimer = setTimeout(() => {
      setAnimationPhase('hold');
    }, 500);

    // Phase 2: Hold (500-1500ms)
    const holdTimer = setTimeout(() => {
      setAnimationPhase('fadeOut');
    }, 1500);

    // Phase 3: Fade out and complete (1500-2000ms)
    const fadeOutTimer = setTimeout(() => {
      // Mark splash as shown in session
      sessionAdapter.setItem('splash_shown', 'true');
      // Notify parent
      if (onComplete) {
        onComplete();
      }
    }, 2000);

    return () => {
      clearTimeout(fadeInTimer);
      clearTimeout(holdTimer);
      clearTimeout(fadeOutTimer);
    };
  }, [onComplete]);

  // Animation classes based on phase
  const getAnimationClass = () => {
    switch (animationPhase) {
      case 'fadeIn':
        return 'opacity-0 scale-90';
      case 'hold':
        return 'opacity-100 scale-100';
      case 'fadeOut':
        return 'opacity-0 scale-110';
      default:
        return 'opacity-0';
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] gradient-bg flex items-center justify-center">
      {/* Logo with animations */}
      <div
        className={`transition-all duration-500 ease-in-out ${getAnimationClass()}`}
        style={{ transitionProperty: 'opacity, transform' }}
      >
        <img
          src="/logo.png"
          alt="MyPathWiz"
          className="w-64 h-auto md:w-80 lg:w-96"
        />
      </div>
    </div>
  );
};

export default HeroSplash;
