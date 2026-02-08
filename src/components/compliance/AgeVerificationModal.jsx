import React, { useState, useEffect } from 'react';
import { storageAdapter } from '../../lib/storage';

/**
 * Age Verification Modal - COPPA/FERPA Compliance
 *
 * Must be shown on first visit to comply with COPPA regulations.
 * Blocks users under 13 from accessing the application.
 * Supports grade-based verification for students.
 */

const AgeVerificationModal = ({ onVerified }) => {
  const [showGradeInput, setShowGradeInput] = useState(false);
  const [currentGrade, setCurrentGrade] = useState('');
  const [isBlocked, setIsBlocked] = useState(false);
  const [blockedReason, setBlockedReason] = useState('');

  // Check if already verified
  useEffect(() => {
    const verified = storageAdapter.getItem('age_verified');
    if (verified === 'true') {
      onVerified();
    }
  }, [onVerified]);

  const handleAgeVerification = (is13Plus) => {
    if (is13Plus) {
      storageAdapter.setItem('age_verified', 'true');
      onVerified();
    } else {
      // Block access with clear message
      setIsBlocked(true);
      setBlockedReason('under13');
    }
  };

  const handleGradeSubmit = () => {
    const grade = parseInt(currentGrade);
    if (grade >= 9) {
      // Grade 9+ students are typically 14+ years old
      storageAdapter.setItem('age_verified', 'true');
      onVerified();
    } else {
      // Block access - too young
      setIsBlocked(true);
      setBlockedReason('tooYoung');
      setShowGradeInput(false);
      setCurrentGrade('');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 fade-in">
      <div className="glass rounded-xl p-8 max-w-md w-full shadow-2xl">
        <div className="text-center">
          {isBlocked ? (
            // BLOCKED SCREEN
            <>
              <div className="text-6xl mb-4">🚫</div>
              <h2 className="text-2xl font-bold text-white mb-4">Access Restricted</h2>
              {blockedReason === 'under13' ? (
                <>
                  <p className="mb-4 text-white/80">
                    This application is designed for users <strong className="text-white">13 years and older</strong>.
                  </p>
                  <p className="mb-6 text-sm text-white/60">
                    If you are under 13, please ask a parent or guardian to help you,
                    or come back when you turn 13.
                  </p>
                </>
              ) : (
                <>
                  <p className="mb-4 text-white/80">
                    This application is designed for <strong className="text-white">high school students</strong> (grade 9+).
                  </p>
                  <p className="mb-6 text-sm text-white/60">
                    If you are in grades 6-8, please ask a parent or guardian to help you,
                    or try again if you are actually 13 or older.
                  </p>
                </>
              )}
              <button
                onClick={() => {
                  setIsBlocked(false);
                  setBlockedReason('');
                }}
                className="w-full px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-all duration-200 font-semibold"
              >
                Try Again
              </button>
            </>
          ) : (
            // NORMAL VERIFICATION SCREEN
            <>
              <div className="text-6xl mb-4">🔒</div>
              <h2 className="text-2xl font-bold text-white mb-4">Age Verification</h2>
              <p className="mb-4 text-white/70">
                This application collects educational data and requires age verification per FERPA regulations.
              </p>

              {!showGradeInput ? (
                <>
                  <p className="mb-6 text-sm text-white/60">How would you like to verify your age?</p>
                  <div className="space-y-3">
                    <button
                      onClick={() => handleAgeVerification(true)}
                      className="w-full px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-xl hover:from-green-600 hover:to-emerald-600 transition-all duration-200 font-semibold shadow-lg hover:shadow-green-500/50 active:scale-95"
                    >
                      I'm 13+ years old
                    </button>
                    <button
                      onClick={() => setShowGradeInput(true)}
                      className="w-full px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-xl hover:from-blue-600 hover:to-purple-600 transition-all duration-200 font-semibold shadow-lg hover:shadow-blue-500/50 active:scale-95"
                    >
                      I'm in grade 9 or above
                    </button>
                    <button
                      onClick={() => handleAgeVerification(false)}
                      className="w-full px-6 py-3 bg-white/10 hover:bg-white/20 text-white/70 rounded-xl transition-all duration-200 font-semibold border border-white/20"
                    >
                      I'm under 13
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="mb-4 text-white/80">What grade are you currently in?</p>
                  <div className="mb-4">
                    <select
                      value={currentGrade}
                      onChange={(e) => setCurrentGrade(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-white/10 border-2 border-white/20 text-white focus:border-white/40 focus:outline-none transition-all"
                    >
                      <option value="" className="bg-gray-800">Select your grade</option>
                      <option value="6" className="bg-gray-800">6th Grade</option>
                      <option value="7" className="bg-gray-800">7th Grade</option>
                      <option value="8" className="bg-gray-800">8th Grade</option>
                      <option value="9" className="bg-gray-800">9th Grade (Freshman)</option>
                      <option value="10" className="bg-gray-800">10th Grade (Sophomore)</option>
                      <option value="11" className="bg-gray-800">11th Grade (Junior)</option>
                      <option value="12" className="bg-gray-800">12th Grade (Senior)</option>
                    </select>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => setShowGradeInput(false)}
                      className="flex-1 px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-all duration-200 font-semibold border border-white/20"
                    >
                      Back
                    </button>
                    <button
                      onClick={handleGradeSubmit}
                      disabled={!currentGrade}
                      className={`flex-1 px-4 py-3 rounded-xl font-semibold transition-all duration-200 ${
                        currentGrade
                          ? 'bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white shadow-lg active:scale-95'
                          : 'bg-white/10 text-white/30 cursor-not-allowed'
                      }`}
                    >
                      Verify Grade
                    </button>
                  </div>
                </>
              )}

              <div className="mt-6 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl">
                <p className="text-xs text-yellow-200/90">
                  <strong>FERPA Notice:</strong> This application may collect educational records.
                  Students 13+ can provide consent; younger students need parental consent.
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default AgeVerificationModal;
