/**
 * Mobile Welcome Screen — Native Onboarding Carousel
 *
 * Replaces MarketingPreview on native (iOS/Android).
 * Reuses exact design tokens from the web app to prevent drift:
 *   - gradient-bg background (design-system.css)
 *   - Inter font, white text hierarchy
 *   - SVG icons from ValueCards.jsx
 *   - Framer Motion for swipe transitions
 */

import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

// ---------------------------------------------------------------------------
// SVG Icons — copied from ValueCards.jsx for zero-dependency reuse
// ---------------------------------------------------------------------------

const AIBrainIcon = () => (
  <svg className="w-24 h-24" viewBox="0 0 100 100" fill="none">
    <circle cx="50" cy="50" r="45" fill="url(#mw-gradient2)" opacity="0.2" />
    <path d="M35 40 Q50 30 65 40 L65 60 Q50 70 35 60 Z" fill="url(#mw-gradient2)" />
    <circle cx="40" cy="45" r="3" fill="white" />
    <circle cx="50" cy="50" r="3" fill="white" />
    <circle cx="60" cy="45" r="3" fill="white" />
    <path d="M40 45 L50 50 L60 45 M50 50 L50 60" stroke="white" strokeWidth="2" />
    <defs>
      <linearGradient id="mw-gradient2" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#3b82f6" />
        <stop offset="100%" stopColor="#8b5cf6" />
      </linearGradient>
    </defs>
  </svg>
);

const MoneyIcon = () => (
  <svg className="w-24 h-24" viewBox="0 0 100 100" fill="none">
    <circle cx="50" cy="50" r="45" fill="url(#mw-gradient1)" opacity="0.2" />
    <path d="M50 20 L70 35 L70 65 L50 80 L30 65 L30 35 Z" fill="url(#mw-gradient1)" />
    <text x="50" y="60" fontSize="32" fontWeight="bold" fill="white" textAnchor="middle">
      $
    </text>
    <defs>
      <linearGradient id="mw-gradient1" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#9333ea" />
        <stop offset="100%" stopColor="#ec4899" />
      </linearGradient>
    </defs>
  </svg>
);

const DashboardIcon = () => (
  <svg className="w-24 h-24" viewBox="0 0 100 100" fill="none">
    <circle cx="50" cy="50" r="45" fill="url(#mw-gradient3)" opacity="0.2" />
    <rect x="25" y="30" width="20" height="20" rx="3" fill="url(#mw-gradient3)" />
    <rect x="55" y="30" width="20" height="20" rx="3" fill="url(#mw-gradient3)" />
    <rect x="25" y="55" width="20" height="20" rx="3" fill="url(#mw-gradient3)" />
    <rect x="55" y="55" width="20" height="20" rx="3" fill="url(#mw-gradient3)" />
    <defs>
      <linearGradient id="mw-gradient3" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#06b6d4" />
        <stop offset="100%" stopColor="#3b82f6" />
      </linearGradient>
    </defs>
  </svg>
);

// ---------------------------------------------------------------------------
// Slide data
// ---------------------------------------------------------------------------

interface Slide {
  icon: React.FC;
  title: string;
  description: string;
  cta: string;
}

const SLIDES: Slide[] = [
  {
    icon: AIBrainIcon,
    title: 'Find Your Perfect Fit',
    description:
      'AI matches you to 1,000+ schools based on your unique profile — in seconds, not months.',
    cta: 'Get Started',
  },
  {
    icon: MoneyIcon,
    title: 'Perfect Your Story',
    description:
      'AI essay feedback that helps you stand out — without the $18,000 consultant price tag.',
    cta: 'Next',
  },
  {
    icon: DashboardIcon,
    title: 'Stay On Track',
    description:
      'Applications, deadlines, scholarships, and financial aid — all in one place.',
    cta: 'Create Free Account',
  },
];

// ---------------------------------------------------------------------------
// Swipe variants
// ---------------------------------------------------------------------------

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 300 : -300,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction < 0 ? 300 : -300,
    opacity: 0,
  }),
};

const SWIPE_THRESHOLD = 50;

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

const MobileWelcomeScreen: React.FC = () => {
  const navigate = useNavigate();
  const [[page, direction], setPage] = useState<[number, number]>([0, 0]);

  const paginate = useCallback(
    (newDirection: number) => {
      const next = page + newDirection;
      if (next >= 0 && next < SLIDES.length) {
        setPage([next, newDirection]);
      }
    },
    [page]
  );

  const handleCTA = useCallback(() => {
    if (page < SLIDES.length - 1) {
      paginate(1);
    } else {
      // Last slide — go to signup
      navigate('/auth?mode=signup');
    }
  }, [page, paginate, navigate]);

  const handleSignIn = useCallback(() => {
    navigate('/auth?mode=signin');
  }, [navigate]);

  const slide = SLIDES[page];

  return (
    <div className="gradient-bg min-h-screen-dvh flex flex-col items-center justify-center px-6 overflow-hidden"
         style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}>

      {/* Carousel area */}
      <div className="flex-1 flex flex-col items-center justify-center w-full max-w-sm relative">
        <AnimatePresence initial={false} custom={direction} mode="wait">
          <motion.div
            key={page}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={1}
            onDragEnd={(_e, { offset }) => {
              if (offset.x < -SWIPE_THRESHOLD) paginate(1);
              else if (offset.x > SWIPE_THRESHOLD) paginate(-1);
            }}
            className="flex flex-col items-center text-center w-full"
          >
            {/* Icon */}
            <div className="mb-8">
              <slide.icon />
            </div>

            {/* Title */}
            <h1 className="text-3xl font-bold text-white mb-4">
              {slide.title}
            </h1>

            {/* Description */}
            <p className="text-lg text-white/70 leading-relaxed max-w-xs">
              {slide.description}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom section — dot indicators + buttons */}
      <div className="w-full max-w-sm pb-8">
        {/* Dot indicators */}
        <div className="flex justify-center gap-2 mb-8">
          {SLIDES.map((_, i) => (
            <button
              key={i}
              onClick={() => setPage([i, i > page ? 1 : -1])}
              className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${
                i === page ? 'bg-white w-6' : 'bg-white/30'
              }`}
              aria-label={`Go to slide ${i + 1}`}
            />
          ))}
        </div>

        {/* Primary CTA */}
        <button
          onClick={handleCTA}
          className="w-full py-4 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-semibold rounded-xl transition-all active:scale-95 shadow-lg text-base"
          style={{ minHeight: '48px' }}
        >
          {slide.cta}
        </button>

        {/* Sign In link */}
        <p className="text-center mt-4 text-white/60 text-sm">
          Already have an account?{' '}
          <button
            onClick={handleSignIn}
            className="text-white font-medium underline underline-offset-2"
          >
            Sign In
          </button>
        </p>
      </div>
    </div>
  );
};

export default MobileWelcomeScreen;
