/**
 * Recovery Modal Component
 *
 * Prompts users to recover their saved profile form progress.
 * Shows when returning to form with an unsaved draft in localStorage.
 *
 * Features:
 * - Human-readable timestamp ("30 minutes ago")
 * - Two actions: Continue or Start Fresh
 * - Auto-focus on Continue button
 * - ESC key closes modal (discards draft)
 * - Glass morphism styling
 *
 * Usage:
 * <RecoveryModal
 *   isOpen={showRecovery}
 *   onRecover={() => restoreDraft()}
 *   onDiscard={() => clearDraft()}
 *   timestamp={lastSaveTimestamp}
 * />
 */

import React, { useEffect, useRef } from 'react';

interface RecoveryModalProps {
  isOpen: boolean;
  onRecover: () => void;
  onDiscard: () => void;
  timestamp?: number;
}

/**
 * Format timestamp into human-readable relative time
 */
function formatTimeAgo(timestamp: number | undefined): string {
  if (!timestamp || timestamp < 0) {
    return 'recently';
  }

  const now = Date.now();
  const diffMs = now - timestamp;
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMinutes < 1) {
    return 'a few moments ago';
  } else if (diffMinutes < 60) {
    return `${diffMinutes} minute${diffMinutes !== 1 ? 's' : ''} ago`;
  } else if (diffHours < 24) {
    return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
  } else {
    return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
  }
}

const RecoveryModal: React.FC<RecoveryModalProps> = ({
  isOpen,
  onRecover,
  onDiscard,
  timestamp
}) => {
  const continueButtonRef = useRef<HTMLButtonElement>(null);

  // Auto-focus Continue button when modal opens
  useEffect(() => {
    if (isOpen && continueButtonRef.current) {
      continueButtonRef.current.focus();
    }
  }, [isOpen]);

  // Handle ESC key
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onDiscard();
      }
    };

    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onDiscard]);

  if (!isOpen) return null;

  const timeAgo = formatTimeAgo(timestamp);

  return (
    <>
      {/* Backdrop */}
      <div
        data-testid="modal-backdrop"
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
        onClick={onDiscard}
        aria-hidden="true"
      />

      {/* Modal */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="recovery-modal-title"
        data-testid="recovery-modal"
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
      >
        <div
          className="
            max-w-md w-full
            p-6 rounded-2xl
            bg-white/10 backdrop-blur-md
            border border-white/20
            shadow-2xl
            animate-fade-in
          "
          onClick={(e) => e.stopPropagation()}
        >
          {/* Icon */}
          <div className="text-center mb-4">
            <div className="text-6xl mb-2">💾</div>
          </div>

          {/* Title */}
          <h2
            id="recovery-modal-title"
            className="text-2xl font-bold text-white text-center mb-2"
          >
            Continue Where You Left Off?
          </h2>

          {/* Description */}
          <p className="text-white/80 text-center mb-6">
            We found your saved progress from <strong>{timeAgo}</strong>.
            Would you like to continue or start fresh?
          </p>

          {/* Actions */}
          <div className="flex flex-col gap-3">
            {/* Continue Button (Primary) */}
            <button
              ref={continueButtonRef}
              type="button"
              onClick={onRecover}
              className="
                w-full py-3 px-4 rounded-xl
                bg-gradient-to-r from-purple-500 to-pink-500
                text-white font-semibold
                hover:from-purple-600 hover:to-pink-600
                transition-all duration-200
                shadow-lg hover:shadow-xl
                hover:scale-105
              "
            >
              Continue Editing
            </button>

            {/* Start Fresh Button (Secondary) */}
            <button
              type="button"
              onClick={onDiscard}
              className="
                w-full py-3 px-4 rounded-xl
                bg-white/10 hover:bg-white/20
                text-white font-semibold
                transition-all duration-200
                border border-white/20
              "
            >
              Start Fresh
            </button>
          </div>

          {/* Helper Text */}
          <p className="text-white/50 text-xs text-center mt-4">
            Press ESC to start fresh
          </p>
        </div>
      </div>
    </>
  );
};

export default RecoveryModal;
