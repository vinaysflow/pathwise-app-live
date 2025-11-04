/**
 * Major Selection Cards Component
 *
 * Gen Alpha-optimized major selection using multi-select cards.
 * Conditionally displays majors based on selected career path.
 *
 * Based on alpha baseline patterns:
 * - Multi-select functionality (can choose multiple majors)
 * - Conditional rendering based on career path
 * - Visual-first card-based selection
 * - Gradient highlight (blue→cyan) for selected state
 * - Smooth animations
 * - Mobile-optimized grid layout
 *
 * Usage:
 * <MajorSelectionCards
 *   value={formData.major}
 *   onChange={(value) => handleChange('major', value)}
 *   careerPath={formData.careerPath}
 *   error={errors.major}
 * />
 */

import React from 'react';

interface MajorSelectionCardsProps {
  value: string[];
  onChange: (value: string[]) => void;
  careerPath: string | null;
  disabled?: boolean;
  error?: string;
  maxSelections?: number;
  clearOnCareerChange?: boolean;
}

// Major options by career path
const MAJOR_OPTIONS: Record<string, string[]> = {
  'pre-med': [
    'Biology',
    'Chemistry',
    'Biochemistry',
    'Neuroscience',
    'Public Health',
    'Biomedical Engineering'
  ],
  'pre-law': [
    'Political Science',
    'Philosophy',
    'History',
    'Economics',
    'English',
    'Criminal Justice'
  ],
  'engineering': [
    'Computer Science',
    'Mechanical Engineering',
    'Electrical Engineering',
    'Civil Engineering',
    'Chemical Engineering',
    'Aerospace Engineering'
  ],
  'business': [
    'Business Administration',
    'Finance',
    'Marketing',
    'Accounting',
    'Economics',
    'Management'
  ],
  'liberal-arts': [
    'English',
    'History',
    'Psychology',
    'Sociology',
    'Anthropology',
    'Art History'
  ],
  'undecided': []
};

const MajorSelectionCards: React.FC<MajorSelectionCardsProps> = ({
  value,
  onChange,
  careerPath,
  disabled = false,
  error,
  maxSelections,
  clearOnCareerChange = false
}) => {
  // Don't render if no career path selected
  if (!careerPath) {
    return null;
  }

  // Get majors for selected career path
  const availableMajors = MAJOR_OPTIONS[careerPath] || [];

  // Handle selection toggle
  const handleToggle = (major: string) => {
    if (disabled) return;

    const isSelected = value.includes(major);

    if (isSelected) {
      // Remove from selection
      onChange(value.filter((m) => m !== major));
    } else {
      // Check max selections limit
      if (maxSelections && value.length >= maxSelections) {
        return; // Don't add if max reached
      }
      // Add to selection
      onChange([...value, major]);
    }
  };

  // Show message for undecided
  if (careerPath === 'undecided') {
    return (
      <div className="text-center py-8 px-4 bg-white/5 rounded-xl border border-white/10">
        <p className="text-white/70 text-base">
          💡 No worries! You can explore all majors later. For now, you can skip this step.
        </p>
      </div>
    );
  }

  const maxReached = maxSelections && value.length >= maxSelections;

  return (
    <div>
      {/* Helper Text */}
      <div className="mb-3 text-white/60 text-sm">
        Select all majors that apply (you can choose multiple)
      </div>

      {/* Major Cards Grid */}
      <div
        data-testid="major-grid"
        role="group"
        aria-label="Select one or more majors"
        className={`
          grid grid-cols-2 sm:grid-cols-3 gap-3
          ${error ? 'border border-red-500/50 rounded-lg p-2' : ''}
        `}
      >
        {availableMajors.map((major) => {
          const isSelected = value.includes(major);

          return (
            <button
              key={major}
              type="button"
              onClick={() => handleToggle(major)}
              disabled={disabled}
              aria-label={`Select ${major}`}
              aria-pressed={isSelected}
              className={`
                p-3 rounded-xl cursor-pointer
                transition-all duration-200
                text-center
                flex items-center justify-center
                min-h-[60px]
                ${
                  isSelected
                    ? 'bg-gradient-to-br from-blue-500 to-cyan-500 scale-105 shadow-xl'
                    : 'bg-white/10 hover:bg-white/20 hover:scale-105'
                }
                ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
                ${!isSelected && !disabled ? 'hover:shadow-lg' : ''}
              `}
            >
              {/* Major Name */}
              <div className="text-white text-sm font-medium">
                {major}
              </div>
            </button>
          );
        })}
      </div>

      {/* Max Selections Warning */}
      {maxReached && (
        <div className="mt-2 text-amber-400 text-sm flex items-center gap-2">
          <span>⚠️</span>
          <span>Maximum of {maxSelections} majors selected</span>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="mt-2 text-red-400 text-sm" role="alert">
          {error}
        </div>
      )}

      {/* Selection Count */}
      {value.length > 0 && !error && (
        <div className="mt-2 text-white/50 text-sm">
          {value.length} major{value.length !== 1 ? 's' : ''} selected
        </div>
      )}
    </div>
  );
};

export default MajorSelectionCards;
