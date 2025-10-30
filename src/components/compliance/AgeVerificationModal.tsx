/**
 * AgeVerificationModal Component
 *
 * FERPA-compliant age verification modal that ensures users are 13+ years old
 * or in grade 9+ before accessing educational data collection features.
 *
 * Features:
 * - Two verification methods: direct age or grade level
 * - Blocks users under 13 or below grade 9
 * - Stores verification status in sessionStorage
 * - Clear messaging for blocked users with retry option
 *
 * @component
 * @example
 * ```tsx
 * <AgeVerificationModal onAgeVerified={() => setAgeVerified(true)} />
 * ```
 */

import { useState } from 'react';
import type {
  AgeVerificationModalProps,
  BlockedReason,
  Grade,
} from './AgeVerificationModal.types';
import {
  AGE_VERIFICATION_CONSTANTS,
  GRADE_OPTIONS,
} from './AgeVerificationModal.types';

export default function AgeVerificationModal({
  onAgeVerified,
}: AgeVerificationModalProps) {
  // Internal state
  const [currentGrade, setCurrentGrade] = useState<Grade>('');
  const [showGradeInput, setShowGradeInput] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [blockedReason, setBlockedReason] = useState<BlockedReason>('');

  /**
   * Handle direct age verification (13+ button)
   * @param is13Plus - Whether user confirmed they are 13+
   */
  const handleAgeVerification = (is13Plus: boolean) => {
    if (is13Plus) {
      // User is 13+, grant access
      sessionStorage.setItem(
        AGE_VERIFICATION_CONSTANTS.STORAGE_KEY,
        AGE_VERIFICATION_CONSTANTS.VERIFIED_VALUE
      );
      onAgeVerified();
    } else {
      // User is under 13, block access
      setIsBlocked(true);
      setBlockedReason('under13');
    }
  };

  /**
   * Handle grade-based verification
   * Grades 9+ are typically 14+ years old
   */
  const handleGradeSubmit = () => {
    const grade = parseInt(currentGrade);

    if (grade >= AGE_VERIFICATION_CONSTANTS.MINIMUM_GRADE) {
      // Grade 9+ students are typically 14+ years old
      sessionStorage.setItem(
        AGE_VERIFICATION_CONSTANTS.STORAGE_KEY,
        AGE_VERIFICATION_CONSTANTS.VERIFIED_VALUE
      );
      onAgeVerified();
    } else {
      // Block access - too young
      setIsBlocked(true);
      setBlockedReason('tooYoung');
      setShowGradeInput(false);
      setCurrentGrade('');
    }
  };

  /**
   * Reset blocked state to allow retry
   */
  const handleTryAgain = () => {
    setIsBlocked(false);
    setBlockedReason('');
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full">
        <div className="text-center">
          {isBlocked ? (
            // ========================================
            // BLOCKED SCREEN
            // ========================================
            <>
              <div className="text-4xl mb-4">🚫</div>
              <h2 className="text-xl font-bold mb-4">Access Restricted</h2>

              {blockedReason === 'under13' ? (
                <>
                  <p className="mb-4 text-gray-700">
                    This application is designed for users{' '}
                    <strong>
                      {AGE_VERIFICATION_CONSTANTS.MINIMUM_AGE} years and older
                    </strong>
                    .
                  </p>
                  <p className="mb-6 text-sm text-gray-600">
                    If you are under {AGE_VERIFICATION_CONSTANTS.MINIMUM_AGE},
                    please ask a parent or guardian to help you, or come back
                    when you turn {AGE_VERIFICATION_CONSTANTS.MINIMUM_AGE}.
                  </p>
                </>
              ) : (
                <>
                  <p className="mb-4 text-gray-700">
                    This application is designed for{' '}
                    <strong>high school students</strong> (grade{' '}
                    {AGE_VERIFICATION_CONSTANTS.MINIMUM_GRADE}+).
                  </p>
                  <p className="mb-6 text-sm text-gray-600">
                    If you are in grades 6-8, please ask a parent or guardian
                    to help you, or try again if you are actually{' '}
                    {AGE_VERIFICATION_CONSTANTS.MINIMUM_AGE} or older.
                  </p>
                </>
              )}

              <button
                onClick={handleTryAgain}
                className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
              >
                Try Again
              </button>
            </>
          ) : (
            // ========================================
            // VERIFICATION SCREEN
            // ========================================
            <>
              <div className="text-4xl mb-4">🔒</div>
              <h2 className="text-xl font-bold mb-4">
                FERPA Compliance - Age Verification
              </h2>
              <p className="mb-4 text-gray-600">
                This application collects educational data and requires age
                verification per FERPA regulations.
              </p>

              {!showGradeInput ? (
                // Age Verification Options
                <>
                  <p className="mb-6 text-sm text-gray-500">
                    How would you like to verify your age?
                  </p>
                  <div className="space-y-3">
                    <button
                      onClick={() => handleAgeVerification(true)}
                      className="w-full px-6 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                    >
                      I'm {AGE_VERIFICATION_CONSTANTS.MINIMUM_AGE}+ years old
                    </button>
                    <button
                      onClick={() => setShowGradeInput(true)}
                      className="w-full px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                    >
                      I'm in grade {AGE_VERIFICATION_CONSTANTS.MINIMUM_GRADE} or
                      above
                    </button>
                    <button
                      onClick={() => handleAgeVerification(false)}
                      className="w-full px-6 py-3 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
                    >
                      I'm under {AGE_VERIFICATION_CONSTANTS.MINIMUM_AGE}
                    </button>
                  </div>
                </>
              ) : (
                // Grade Selection
                <>
                  <p className="mb-4 text-gray-600">
                    What grade are you currently in?
                  </p>
                  <div className="mb-4">
                    <select
                      value={currentGrade}
                      onChange={(e) => setCurrentGrade(e.target.value as Grade)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Select your grade</option>
                      {GRADE_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => setShowGradeInput(false)}
                      className="flex-1 px-4 py-2 border-2 border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition"
                    >
                      Back
                    </button>
                    <button
                      onClick={handleGradeSubmit}
                      disabled={!currentGrade}
                      className="flex-1 px-4 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-lg font-semibold transition"
                    >
                      Verify Grade
                    </button>
                  </div>
                </>
              )}

              {/* FERPA Notice */}
              <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-xs text-yellow-800">
                  <strong>FERPA Notice:</strong> This application may collect
                  educational records. Students{' '}
                  {AGE_VERIFICATION_CONSTANTS.MINIMUM_AGE}+ can provide consent;
                  younger students need parental consent.
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
