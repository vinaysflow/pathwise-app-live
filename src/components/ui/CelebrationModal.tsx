/**
 * Celebration Modal Component
 *
 * Gen Alpha-optimized celebration modal that shows when users complete
 * a profile form step. Provides positive reinforcement through:
 * - Confetti animation
 * - Encouraging messages
 * - Progress summary
 * - Auto-dismiss option
 *
 * Usage:
 * <CelebrationModal
 *   isOpen={showModal}
 *   stepNumber={1}
 *   stepName="Basic Info"
 *   totalSteps={3}
 *   onClose={() => setShowModal(false)}
 * />
 */

import React, { useEffect, useRef } from 'react';

interface CelebrationModalProps {
  isOpen: boolean;
  stepNumber: number;
  stepName: string;
  totalSteps?: number;
  isFinalStep?: boolean;
  onClose: () => void;
  autoDismiss?: boolean;
  autoDismissDelay?: number;
  closeOnEscape?: boolean;
  showConfetti?: boolean;
  customMessage?: string;
  customIcon?: string;
  buttonText?: string;
}

const DEFAULT_MESSAGES = {
  normal: [
    "Great job! 🎯",
    "Awesome work! 💪",
    "You're crushing it! 🚀",
    "Nice work! ⭐",
    "Keep it up! 🔥"
  ],
  final: [
    "Profile Complete! 🎉",
    "All Done! 🏆",
    "You Did It! ✨",
    "Amazing! 🎊"
  ]
};

const DEFAULT_ICONS = {
  normal: "✓",
  final: "🎉"
};

const CelebrationModal: React.FC<CelebrationModalProps> = ({
  isOpen,
  stepNumber,
  stepName,
  totalSteps,
  isFinalStep = false,
  onClose,
  autoDismiss = false,
  autoDismissDelay = 3000,
  closeOnEscape = true,
  showConfetti = true,
  customMessage,
  customIcon,
  buttonText = "Continue"
}) => {
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Get random message
  const getMessage = (): string => {
    if (customMessage) return customMessage;

    const messages = isFinalStep ? DEFAULT_MESSAGES.final : DEFAULT_MESSAGES.normal;
    return messages[Math.floor(Math.random() * messages.length)];
  };

  // Get icon
  const getIcon = (): string => {
    if (customIcon) return customIcon;
    return isFinalStep ? DEFAULT_ICONS.final : DEFAULT_ICONS.normal;
  };

  // Handle ESC key
  useEffect(() => {
    if (!isOpen || !closeOnEscape) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.code === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, closeOnEscape, onClose]);

  // Auto-dismiss timer
  useEffect(() => {
    if (!isOpen || !autoDismiss) return;

    timerRef.current = setTimeout(() => {
      onClose();
    }, autoDismissDelay);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [isOpen, autoDismiss, autoDismissDelay, onClose]);

  // Focus management
  useEffect(() => {
    if (isOpen && buttonRef.current) {
      buttonRef.current.focus();
    }
  }, [isOpen]);

  // Handle manual close (cancel auto-dismiss)
  const handleClose = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    onClose();
  };

  // Prevent backdrop click from bubbling
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      handleClose();
    }
  };

  if (!isOpen) {
    return null;
  }

  const message = getMessage();
  const icon = getIcon();

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 animate-in fade-in duration-200"
        data-testid="modal-backdrop"
        onClick={handleBackdropClick}
      >
        {/* Modal */}
        <div className="flex items-center justify-center min-h-screen-dvh p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="celebration-title"
            className="relative bg-gradient-to-br from-purple-900/95 to-blue-900/95 backdrop-blur-xl border border-white/30 rounded-2xl p-8 max-w-md w-full shadow-2xl animate-in zoom-in-95 fade-in duration-300"
            data-testid="celebration-modal"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Confetti Animation */}
            {showConfetti && (
              <div
                className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl"
                data-testid="confetti-animation"
              >
                {/* Confetti particles */}
                {Array.from({ length: 20 }).map((_, i) => (
                  <div
                    key={i}
                    className="absolute w-2 h-2 animate-confetti"
                    style={{
                      left: `${Math.random() * 100}%`,
                      top: `-${Math.random() * 20}%`,
                      backgroundColor: ['#f59e0b', '#ec4899', '#8b5cf6', '#3b82f6', '#10b981'][
                        Math.floor(Math.random() * 5)
                      ],
                      animationDelay: `${Math.random() * 2}s`,
                      animationDuration: `${2 + Math.random() * 2}s`
                    }}
                  />
                ))}
              </div>
            )}

            {/* Content */}
            <div className="relative z-10 text-center">
              {/* Icon */}
              <div
                className="text-6xl mb-4 animate-in zoom-in duration-500"
                data-testid="celebration-icon"
              >
                {icon}
              </div>

              {/* Title */}
              <h2
                id="celebration-title"
                className="text-3xl font-bold text-white mb-2"
              >
                {message}
              </h2>

              {/* Step Info */}
              <p className="text-lg text-white/90 mb-1">
                You completed <span className="font-semibold">{stepName}</span>!
              </p>

              {/* Progress */}
              {totalSteps && (
                <p className="text-sm text-white/70 mb-6">
                  {isFinalStep ? (
                    <span className="font-medium">🏁 Profile Complete!</span>
                  ) : (
                    <span>
                      Step {stepNumber} of {totalSteps} completed
                      {' • '}
                      {totalSteps - stepNumber} more to go
                    </span>
                  )}
                </p>
              )}

              {/* Continue Button */}
              <button
                ref={buttonRef}
                onClick={handleClose}
                className="mt-4 px-8 py-3 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transform hover:scale-105 active:scale-95 transition-all duration-200"
              >
                {buttonText}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Confetti Animation Keyframes - using global style tag */}
      <style dangerouslySetInnerHTML={{
        __html: `
          @keyframes confetti {
            0% {
              transform: translateY(0) rotate(0deg);
              opacity: 1;
            }
            100% {
              transform: translateY(100vh) rotate(720deg);
              opacity: 0;
            }
          }

          .animate-confetti {
            animation: confetti linear infinite;
          }
        `
      }} />
    </>
  );
};

export default CelebrationModal;
