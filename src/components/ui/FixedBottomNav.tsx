/**
 * Fixed Bottom Navigation Component
 *
 * Mobile-optimized sticky navigation bar that keeps Back/Next buttons
 * always accessible at the bottom of the screen.
 *
 * Gen Alpha Requirements:
 * - Fixed position at bottom (49% one-handed mobile use)
 * - Safe area insets for iOS devices
 * - Touch targets ≥ 48px
 * - Glass morphism design
 * - Adapts to different screen sizes
 *
 * Usage:
 * <FixedBottomNav
 *   onNext={handleNext}
 *   onBack={handleBack}
 *   currentStep={2}
 *   totalSteps={3}
 *   isValid={true}
 * />
 */

import React from 'react';

interface FixedBottomNavProps {
  onNext: () => void;
  onBack: () => void;
  currentStep: number;
  totalSteps: number;
  isValid?: boolean;
  loading?: boolean;
  showProgress?: boolean;
  nextLabel?: string;
  backLabel?: string;
  submitLabel?: string;
}

const FixedBottomNav: React.FC<FixedBottomNavProps> = ({
  onNext,
  onBack,
  currentStep,
  totalSteps,
  isValid = true,
  loading = false,
  showProgress = true,
  nextLabel = 'Continue',
  backLabel = 'Back',
  submitLabel = 'Submit'
}) => {
  const isFirstStep = currentStep === 1;
  const isLastStep = currentStep === totalSteps;
  const isDisabled = !isValid || loading;

  return (
    <nav
      role="navigation"
      aria-label="Step Navigation"
      data-testid="fixed-bottom-nav"
      className="fixed bottom-0 left-0 right-0 w-full bg-white/5 backdrop-blur-lg border-t border-white/20 z-40"
    >
      <div className="max-w-4xl mx-auto px-4 py-4 pb-safe-bottom">
        {/* Progress Indicator */}
        {showProgress && (
          <div className="text-center mb-3">
            <p className="text-white/70 text-sm">
              Step {currentStep} of {totalSteps}
            </p>
          </div>
        )}

        {/* Button Container */}
        <div
          data-testid="button-container"
          className="flex gap-3 items-center justify-between"
        >
          {/* Back Button */}
          {!isFirstStep && (
            <button
              onClick={onBack}
              className="px-6 py-3 min-h-[48px] bg-white/10 hover:bg-white/20 text-white font-medium rounded-lg transition-all duration-200 flex-shrink-0"
              aria-label={backLabel}
            >
              {backLabel}
            </button>
          )}

          {/* Spacer when no back button */}
          {isFirstStep && <div className="flex-shrink-0" />}

          {/* Next/Submit Button */}
          <button
            onClick={onNext}
            disabled={isDisabled}
            className={`
              px-8 py-3 min-h-[48px] flex-1 max-w-md
              bg-gradient-to-r from-purple-500 to-pink-500
              hover:from-purple-600 hover:to-pink-600
              text-white font-semibold rounded-lg
              transition-all duration-200
              disabled:opacity-50 disabled:cursor-not-allowed
              flex items-center justify-center
            `}
            aria-label={isLastStep ? submitLabel : nextLabel}
          >
            {loading ? (
              <>
                <svg
                  className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                Processing...
              </>
            ) : (
              isLastStep ? submitLabel : nextLabel
            )}
          </button>
        </div>
      </div>
    </nav>
  );
};

export default FixedBottomNav;
