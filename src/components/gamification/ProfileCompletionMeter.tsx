/**
 * Profile Completion Meter Component
 *
 * Gen Alpha-optimized gamification component that shows profile completion progress.
 * Features motivational messaging and visual progress tracking.
 *
 * Based on gamification psychology:
 * - Visual progress indicators drive completion
 * - Milestone celebrations increase engagement
 * - Real-time feedback motivates continuation
 * - Gradient styling provides visual satisfaction
 *
 * Usage:
 * <ProfileCompletionMeter
 *   data={formData}
 *   compact={false}
 * />
 */

import React from 'react';
import type { ProfileFormData } from '../../types/ProfileForm.types';

interface ProfileCompletionMeterProps {
  data: ProfileFormData;
  compact?: boolean;
}

// Calculate completion percentage based on filled fields
function calculateCompletion(data: ProfileFormData | undefined): number {
  if (!data) return 0;

  // Helper to check if a field is filled
  const isFilled = (value: any): boolean => {
    if (value === null || value === undefined || value === '') return false;
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === 'number') return value > 0;
    return true;
  };

  // Basic fields that are always counted
  const basicFields = [
    data.full_name,
    data.grade,
    data.careerPath,
    data.major,
    data.gpa,
    data.testType,
    data.location,
    data.collegeSize,
    data.setting
  ];

  let filledCount = basicFields.filter(isFilled).length;
  let totalCount = basicFields.length;

  // Add conditional SAT/ACT fields
  if (data.testType === 'SAT' || data.testType === 'Both') {
    totalCount++;
    if (isFilled(data.satScore)) filledCount++;
  }
  if (data.testType === 'ACT' || data.testType === 'Both') {
    totalCount++;
    if (isFilled(data.actScore)) filledCount++;
  }

  return Math.round((filledCount / totalCount) * 100);
}

// Get motivational message based on completion percentage
function getMotivationalMessage(percentage: number): string {
  if (percentage === 0) {
    return "Let's begin your journey!";
  } else if (percentage < 25) {
    return "Just getting started - keep going!";
  } else if (percentage < 50) {
    return "Making progress - keep going!";
  } else if (percentage < 75) {
    return "Halfway there - you're doing amazing!";
  } else if (percentage < 100) {
    return "Almost done - final stretch!";
  } else {
    return "Profile complete! 🎉";
  }
}

// Get gradient color based on completion level
function getGradientClass(percentage: number): string {
  if (percentage < 25) {
    return 'from-red-500 to-orange-500';
  } else if (percentage < 50) {
    return 'from-orange-500 to-yellow-500';
  } else if (percentage < 75) {
    return 'from-yellow-500 to-green-500';
  } else if (percentage < 100) {
    return 'from-green-500 to-blue-500';
  } else {
    return 'from-purple-500 to-pink-500';
  }
}

const ProfileCompletionMeter: React.FC<ProfileCompletionMeterProps> = ({
  data,
  compact = false
}) => {
  const percentage = calculateCompletion(data);
  const message = getMotivationalMessage(percentage);
  const gradientClass = getGradientClass(percentage);

  return (
    <div
      data-testid="completion-meter"
      className={`
        ${compact ? 'p-3' : 'p-4'}
        rounded-xl
        bg-white/5 backdrop-blur-sm
        border border-white/10
        transition-all duration-300
      `}
    >
      {/* Percentage Display */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-white text-sm font-medium">
          Profile Completion
        </span>
        <span className="text-white text-lg font-bold">
          {percentage}%
        </span>
      </div>

      {/* Progress Bar Container */}
      <div
        className="relative w-full h-3 bg-white/10 rounded-full overflow-hidden"
        role="progressbar"
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Profile completion: ${percentage}%`}
        data-testid="progress-bar"
      >
        {/* Animated Progress Fill */}
        <div
          data-testid="progress-bar-fill"
          className={`
            absolute top-0 left-0 h-full
            bg-gradient-to-r ${gradientClass}
            transition-all duration-500 ease-out
            shadow-lg
          `}
          style={{ width: `${percentage}%` }}
        />
      </div>

      {/* Motivational Message */}
      {!compact && (
        <div
          data-testid="motivation-text"
          className="mt-2 text-white/70 text-xs text-center"
        >
          {message}
        </div>
      )}
    </div>
  );
};

export default ProfileCompletionMeter;
