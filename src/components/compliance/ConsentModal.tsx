/**
 * ConsentModal Component
 *
 * Data collection consent modal for alpha testing phase.
 * Displays what data is collected and requires user consent before proceeding.
 *
 * Features:
 * - Clear disclosure of data collection
 * - Option to accept or decline consent
 * - Declined state with retry option
 * - Exit flow for users who don't consent
 * - Stores consent status in sessionStorage
 *
 * @component
 * @example
 * ```tsx
 * <ConsentModal
 *   onConsentGiven={() => setConsentGiven(true)}
 *   onExit={() => handleUserExit()}
 * />
 * ```
 */

import { useState } from 'react';
import type { ConsentModalProps } from './ConsentModal.types';
import { CONSENT_CONSTANTS, DATA_COLLECTION_ITEMS } from './ConsentModal.types';

export default function ConsentModal({
  onConsentGiven,
  onExit,
}: ConsentModalProps) {
  // Internal state
  const [isDeclined, setIsDeclined] = useState(false);

  /**
   * Handle user declining consent
   * Shows declined warning screen
   */
  const handleDecline = () => {
    setIsDeclined(true);
  };

  /**
   * Handle user accepting consent
   * Stores consent in sessionStorage and notifies parent
   */
  const handleAccept = () => {
    sessionStorage.setItem(
      CONSENT_CONSTANTS.STORAGE_KEY,
      CONSENT_CONSTANTS.VERIFIED_VALUE
    );
    onConsentGiven();
  };

  /**
   * Handle user exiting application
   * Calls parent onExit callback if provided
   */
  const handleExit = () => {
    if (onExit) {
      onExit();
    }
  };

  /**
   * Handle retry - go back to consent screen
   */
  const handleRetry = () => {
    setIsDeclined(false);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full max-h-[80vh] overflow-y-auto">
        {isDeclined ? (
          // ========================================
          // DECLINED SCREEN
          // ========================================
          <div className="text-center">
            <div className="text-4xl mb-4">⚠️</div>
            <h2 className="text-xl font-bold mb-4">Consent Required</h2>
            <p className="mb-4 text-gray-700">
              You must provide consent to use this application.
            </p>
            <p className="mb-6 text-sm text-gray-600">
              We collect minimal data (GPA, test scores, preferences) to
              provide college recommendations. You can delete all data at any
              time using the "Clear All Data" button in the footer.
            </p>
            <div className="space-y-3">
              <button
                onClick={handleRetry}
                className="w-full px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
              >
                Review Consent Again
              </button>
              <button
                onClick={handleExit}
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Exit Application
              </button>
            </div>
          </div>
        ) : (
          // ========================================
          // CONSENT SCREEN
          // ========================================
          <div className="text-center">
            <div className="text-4xl mb-4">📋</div>
            <h2 className="text-xl font-bold mb-4">Data Collection Consent</h2>
            <p className="mb-4 text-gray-600">
              This is an alpha test version. We collect minimal data for
              testing:
            </p>

            {/* Data Collection List */}
            <ul className="mb-4 text-sm text-left space-y-1">
              {DATA_COLLECTION_ITEMS.map((item) => (
                <li key={item.category}>
                  • <strong>{item.category}:</strong> {item.purpose}
                </li>
              ))}
            </ul>

            {/* Additional Information */}
            <p className="mb-4 text-sm text-gray-500">
              Data is stored locally and cleared when you close your browser.
            </p>
            <p className="mb-6 text-xs text-gray-400">
              By using this alpha version, you acknowledge this is test
              software.
            </p>

            {/* Action Buttons */}
            <div className="flex gap-4 justify-center">
              <button
                onClick={handleAccept}
                className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
              >
                I Consent to Alpha Testing
              </button>
              <button
                onClick={handleDecline}
                className="px-6 py-3 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
              >
                Decline
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
