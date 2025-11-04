/**
 * Career Path Cards Component
 *
 * Gen Alpha-optimized career path selection using emoji cards
 * instead of traditional dropdown. Replaces dropdown in Step1BasicInfo.
 *
 * Based on alpha baseline patterns:
 * - Visual-first with emoji icons
 * - Card-based selection
 * - Gradient highlight for selected state
 * - Smooth animations
 * - Mobile-optimized grid layout
 *
 * Usage:
 * <CareerPathCards
 *   value={formData.careerPath}
 *   onChange={(value) => handleChange('careerPath', value)}
 *   error={errors.careerPath}
 * />
 */

import React from 'react';

interface CareerPath {
  value: string;
  label: string;
  emoji: string;
}

interface CareerPathCardsProps {
  value: string | null;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: string;
  customPaths?: CareerPath[];
}

const DEFAULT_CAREER_PATHS: CareerPath[] = [
  { value: 'pre-med', label: 'Pre-Med', emoji: '⚕️' },
  { value: 'pre-law', label: 'Pre-Law', emoji: '⚖️' },
  { value: 'engineering', label: 'Engineering', emoji: '🏗️' },
  { value: 'business', label: 'Business', emoji: '💼' },
  { value: 'liberal-arts', label: 'Liberal Arts', emoji: '📚' },
  { value: 'undecided', label: 'Undecided', emoji: '🤔' }
];

const CareerPathCards: React.FC<CareerPathCardsProps> = ({
  value,
  onChange,
  disabled = false,
  error,
  customPaths
}) => {
  const careerPaths = customPaths || DEFAULT_CAREER_PATHS;

  const handleSelect = (pathValue: string) => {
    if (!disabled) {
      onChange(pathValue);
    }
  };

  return (
    <div>
      <div
        data-testid="career-path-grid"
        className={`
          grid grid-cols-2 sm:grid-cols-3 gap-3
          ${error ? 'border border-red-500/50 rounded-lg p-2' : ''}
        `}
      >
        {careerPaths.map((path) => {
          const isSelected = value === path.value;

          return (
            <button
              key={path.value}
              type="button"
              onClick={() => handleSelect(path.value)}
              disabled={disabled}
              aria-label={`Select ${path.label}`}
              aria-pressed={isSelected}
              className={`
                p-4 rounded-xl cursor-pointer
                transition-all duration-200
                text-center
                flex flex-col items-center justify-center
                min-h-[80px]
                ${
                  isSelected
                    ? 'bg-gradient-to-br from-purple-500 to-pink-500 scale-105 shadow-xl'
                    : 'bg-white/10 hover:bg-white/20 hover:scale-105'
                }
                ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
                ${!isSelected && !disabled ? 'hover:shadow-lg' : ''}
              `}
            >
              {/* Emoji */}
              <div className="text-3xl mb-2" role="img" aria-hidden="true">
                {path.emoji}
              </div>

              {/* Label */}
              <div className="text-white text-sm font-medium">
                {path.label}
              </div>
            </button>
          );
        })}
      </div>

      {/* Error Message */}
      {error && (
        <div className="mt-2 text-red-400 text-sm" role="alert">
          {error}
        </div>
      )}
    </div>
  );
};

export default CareerPathCards;
