/**
 * Current State Step
 * 
 * Handles 3 scenarios:
 * 1. Has Real GPA: Show current GPA, SAT/ACT scores
 * 2. Has Proxy Data: Show middle school grades → estimated GPA, practice test scores
 * 3. No Data: Show "Skip" option, forward to forward-looking roadmap
 */

import React, { useState, useEffect } from 'react';
import { GoalReengineeringService } from '../../services/goals/GoalReengineeringService';
import type { StudentProfile } from '../../types/StudentProfile.types';

interface CurrentStateStepProps {
  profile: StudentProfile;
  onComplete: (stateData: {
    hasRealData: boolean;
    hasProxyData: boolean;
    gpa?: number;
    sat?: number;
    middleSchoolGrades?: StudentProfile['middleSchoolGrades'];
    practiceTestScore?: number;
  }) => void;
  onBack: () => void;
}

export default function CurrentStateStep({
  profile,
  onComplete,
  onBack
}: CurrentStateStepProps) {
  const [hasRealData, setHasRealData] = useState(false);
  const [hasProxyData, setHasProxyData] = useState(false);
  const [gpa, setGpa] = useState<number | undefined>(profile.gpa);
  const [sat, setSat] = useState<number | undefined>(profile.satScore);
  const [middleSchoolGrades, setMiddleSchoolGrades] = useState<StudentProfile['middleSchoolGrades']>(
    profile.middleSchoolGrades
  );
  const [practiceTestScore, setPracticeTestScore] = useState<number | undefined>(
    profile.practiceTestScore
  );
  const [skipCurrentState, setSkipCurrentState] = useState(false);

  // Validate profile on mount
  useEffect(() => {
    // Check for real data
    const hasRealGPA = !!profile.gpa;
    const hasRealTest = !!(profile.satScore || profile.actScore);
    const hasRealData = hasRealGPA || hasRealTest;
    
    // Check for proxy data
    const hasProxyGrades = !!profile.middleSchoolGrades;
    const hasProxyTest = !!profile.practiceTestScore;
    const hasProxyData = hasProxyGrades || hasProxyTest;
    
    setHasRealData(hasRealData);
    setHasProxyData(hasProxyData);
    
    // Pre-fill if we have data
    if (hasRealData) {
      setGpa(profile.gpa);
      setSat(profile.satScore || (profile.actScore ? 1200 : undefined)); // Rough conversion
    }
  }, [profile]);

  const handleSubmit = () => {
    if (skipCurrentState) {
      // No data - forward-looking roadmap only
      onComplete({
        hasRealData: false,
        hasProxyData: false
      });
    } else if (hasRealData || gpa || sat) {
      // Real data
      onComplete({
        hasRealData: true,
        hasProxyData: false,
        gpa,
        sat
      });
    } else if (hasProxyData || middleSchoolGrades || practiceTestScore) {
      // Proxy data
      onComplete({
        hasRealData: false,
        hasProxyData: true,
        middleSchoolGrades,
        practiceTestScore
      });
    } else {
      // No data
      onComplete({
        hasRealData: false,
        hasProxyData: false
      });
    }
  };

  const middleSchoolGradeOptions: Array<{ value: StudentProfile['middleSchoolGrades']; label: string }> = [
    { value: 'mostly-as', label: 'Mostly A\'s' },
    { value: 'mix-ab', label: 'Mix of A\'s and B\'s' },
    { value: 'mostly-bs', label: 'Mostly B\'s' },
    { value: 'mix-bc', label: 'Mix of B\'s and C\'s' },
    { value: 'other', label: 'Other' },
  ];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold mb-4">Your Current Academic Standing</h2>

      {/* Real Data Section */}
      {(hasRealData || gpa || sat) && (
        <div className="p-4 bg-green-500/20 border border-green-500/30 rounded-lg">
          <h3 className="font-medium text-green-200 mb-3">Current Academic Data</h3>
          
          <div className="space-y-3">
            <div>
              <label className="block text-white/90 mb-1 text-sm">Current GPA</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="4.0"
                value={gpa || ''}
                onChange={(e) => setGpa(e.target.value ? parseFloat(e.target.value) : undefined)}
                placeholder="e.g., 3.5"
                className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>

            <div>
              <label className="block text-white/90 mb-1 text-sm">SAT Score (or leave blank)</label>
              <input
                type="number"
                min="400"
                max="1600"
                value={sat || ''}
                onChange={(e) => setSat(e.target.value ? parseInt(e.target.value) : undefined)}
                placeholder="e.g., 1200"
                className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>
          </div>
        </div>
      )}

      {/* Proxy Data Section */}
      {(!hasRealData || !gpa) && (
        <div className="p-4 bg-yellow-500/20 border border-yellow-500/30 rounded-lg">
          <h3 className="font-medium text-yellow-200 mb-3">
            {hasRealData ? 'Additional Information (Optional)' : 'Estimated Data (If you don\'t have a GPA yet)'}
          </h3>
          
          <div className="space-y-3">
            <div>
              <label className="block text-white/90 mb-1 text-sm">
                Middle School Grades Pattern
              </label>
              <select
                value={middleSchoolGrades || ''}
                onChange={(e) => setMiddleSchoolGrades(e.target.value as StudentProfile['middleSchoolGrades'])}
                className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-yellow-500"
              >
                <option value="">Select pattern...</option>
                {middleSchoolGradeOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {middleSchoolGrades && (
                <p className="mt-1 text-xs text-yellow-200">
                  Estimated GPA: ~{(() => {
                    const estimates: Record<string, number> = {
                      'mostly-as': 3.7,
                      'mix-ab': 3.5,
                      'mostly-bs': 3.2,
                      'mix-bc': 2.9,
                      'other': 3.0,
                    };
                    return estimates[middleSchoolGrades]?.toFixed(1) || 'N/A';
                  })()}
                </p>
              )}
            </div>

            <div>
              <label className="block text-white/90 mb-1 text-sm">Practice Test Score (PSAT, practice SAT/ACT)</label>
              <input
                type="number"
                min="400"
                max="1600"
                value={practiceTestScore || ''}
                onChange={(e) => setPracticeTestScore(e.target.value ? parseInt(e.target.value) : undefined)}
                placeholder="e.g., 1100"
                className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-yellow-500"
              />
            </div>
          </div>
        </div>
      )}

      {/* Skip Option */}
      {!hasRealData && !hasProxyData && (
        <div className="p-4 bg-blue-500/20 border border-blue-500/30 rounded-lg">
          <label className="flex items-center space-x-2 cursor-pointer">
            <input
              type="checkbox"
              checked={skipCurrentState}
              onChange={(e) => setSkipCurrentState(e.target.checked)}
              className="w-5 h-5"
            />
            <span className="text-blue-200">
              I don't have academic data yet - show me a forward-looking roadmap
            </span>
          </label>
        </div>
      )}

      {/* Actions */}
      <div className="flex justify-between pt-4">
        <button
          onClick={onBack}
          className="px-6 py-3 bg-white/10 hover:bg-white/20 rounded-xl text-white transition-colors"
        >
          Back
        </button>
        <button
          onClick={handleSubmit}
          className="px-6 py-3 bg-blue-500 hover:bg-blue-600 rounded-xl text-white font-medium transition-colors"
        >
          Continue
        </button>
      </div>
    </div>
  );
}
