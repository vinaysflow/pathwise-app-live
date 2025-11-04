/**
 * Enhanced Progress Bar Component
 *
 * Gen Alpha-optimized progress indicator with:
 * - Step counter ("Step 2 of 3")
 * - Percentage completion ("67% Complete")
 * - Animated gradient progress bar
 * - Milestone markers (33%, 67%, 100%)
 * - Motivational messaging
 *
 * Usage:
 * <EnhancedProgressBar currentStep={2} totalSteps={3} />
 */

import React from 'react';

interface EnhancedProgressBarProps {
  currentStep: number;
  totalSteps: number;
  customMessages?: { [key: number]: string };
  showPercentage?: boolean;
  showMilestones?: boolean;
}

const DEFAULT_MESSAGES: { [key: number]: string } = {
  1: "Great start! Let's do this 🚀",
  2: "Halfway there! Keep going 💪",
  3: "Final step! Almost done 🎉"
};

const EnhancedProgressBar: React.FC<EnhancedProgressBarProps> = ({
  currentStep,
  totalSteps,
  customMessages,
  showPercentage = true,
  showMilestones = true
}) => {
  // Calculate percentage
  const percentage = Math.round((currentStep / totalSteps) * 100);

  // Get motivational message
  const messages = customMessages || DEFAULT_MESSAGES;
  const motivationalMessage = messages[currentStep] || `Step ${currentStep} of ${totalSteps}`;

  // Generate milestone markers
  const milestones = Array.from({ length: totalSteps }, (_, i) => {
    const milestoneStep = i + 1;
    const milestonePercentage = Math.round((milestoneStep / totalSteps) * 100);
    const isCompleted = currentStep > milestoneStep;
    const isActive = currentStep === milestoneStep;

    return {
      step: milestoneStep,
      percentage: milestonePercentage,
      isCompleted,
      isActive
    };
  });

  return (
    <div className="w-full">
      {/* Step Counter and Percentage */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-white/90">
          Step {currentStep} of {totalSteps}
        </span>
        {showPercentage && (
          <span className="text-sm font-medium text-white/90">
            {percentage}% Complete
          </span>
        )}
      </div>

      {/* Progress Bar Container */}
      <div
        className="relative w-full h-3 bg-white/10 rounded-full overflow-hidden backdrop-blur-sm"
        role="progressbar"
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Profile completion progress: Step ${currentStep} of ${totalSteps}, ${percentage}% complete`}
        data-testid="progress-bar"
      >
        {/* Progress Fill */}
        <div
          className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-300 ease-out"
          style={{ width: `${percentage}%` }}
          data-testid="progress-fill"
        />

        {/* Milestone Markers */}
        {showMilestones && (
          <div className="absolute inset-0 flex items-center justify-between px-1">
            {milestones.map((milestone) => (
              <div
                key={milestone.step}
                className={`
                  w-2 h-2 rounded-full transition-all duration-200
                  ${milestone.isCompleted
                    ? 'bg-white scale-110 completed'
                    : milestone.isActive
                    ? 'bg-white/90 scale-125 active'
                    : 'bg-white/30'
                  }
                `}
                style={{
                  position: 'absolute',
                  left: `${milestone.percentage}%`,
                  transform: 'translateX(-50%)'
                }}
                data-testid="milestone-marker"
              />
            ))}
          </div>
        )}
      </div>

      {/* Motivational Message */}
      <div
        className="mt-2 text-center text-sm text-white/80 font-medium"
        data-testid="motivational-message"
      >
        {motivationalMessage}
      </div>
    </div>
  );
};

export default EnhancedProgressBar;
