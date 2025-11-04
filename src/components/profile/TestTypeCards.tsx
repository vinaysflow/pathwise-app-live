/**
 * Test Type Cards Component
 *
 * Gen Alpha-optimized test type selection using radio-style cards.
 * Students can choose between SAT, ACT, or Both.
 *
 * Based on alpha baseline patterns:
 * - Radio-style selection (single selection, can deselect)
 * - Visual-first card-based selection
 * - Gradient highlight (purple→pink) for selected state
 * - Smooth animations
 * - Mobile-optimized grid layout
 *
 * Usage:
 * <TestTypeCards
 *   value={formData.testType}
 *   onChange={(value) => handleChange('testType', value)}
 *   error={errors.testType}
 * />
 */

import React from 'react';

interface TestTypeCardsProps {
  value: string | null | undefined;
  onChange: (value: string | null) => void;
  disabled?: boolean;
  error?: string;
  helperText?: string;
}

interface TestType {
  value: string;
  label: string;
  description: string;
}

const TEST_TYPES: TestType[] = [
  {
    value: 'SAT',
    label: 'SAT',
    description: 'Reading, Writing & Math'
  },
  {
    value: 'ACT',
    label: 'ACT',
    description: 'English, Math, Reading & Science'
  },
  {
    value: 'Both',
    label: 'Both',
    description: 'Submit both tests'
  }
];

const TestTypeCards: React.FC<TestTypeCardsProps> = ({
  value,
  onChange,
  disabled = false,
  error,
  helperText
}) => {
  // Handle selection toggle (allow deselect)
  const handleClick = (testType: string) => {
    if (disabled) return;

    // Case-insensitive comparison
    const normalizedValue = value?.toUpperCase();
    const normalizedTestType = testType.toUpperCase();

    if (normalizedValue === normalizedTestType) {
      // Deselect if clicking already selected card
      onChange(null);
    } else {
      // Select new test type
      onChange(testType);
    }
  };

  // Check if a card is selected (case-insensitive)
  const isSelected = (testType: string): boolean => {
    if (!value) return false;
    return value.toUpperCase() === testType.toUpperCase();
  };

  return (
    <div>
      {/* Helper Text */}
      <div className="mb-3 text-white/60 text-sm">
        {helperText || 'Which test are you planning to take?'}
      </div>

      {/* Test Type Cards Grid */}
      <div
        data-testid="test-type-grid"
        role="group"
        aria-label="Select your test type"
        className={`
          grid grid-cols-2 sm:grid-cols-3 gap-3
          ${error ? 'border border-red-500/50 rounded-lg p-2' : ''}
        `}
      >
        {TEST_TYPES.map((testType) => {
          const selected = isSelected(testType.value);

          return (
            <button
              key={testType.value}
              type="button"
              onClick={() => handleClick(testType.value)}
              disabled={disabled}
              aria-label={`Select ${testType.label}`}
              aria-pressed={selected}
              className={`
                p-4 rounded-xl cursor-pointer
                transition-all duration-200
                text-center
                flex flex-col items-center justify-center
                min-h-[100px]
                ${
                  selected
                    ? 'bg-gradient-to-br from-purple-500 to-pink-500 scale-105 shadow-xl'
                    : 'bg-white/10 hover:bg-white/20 hover:scale-105'
                }
                ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
                ${!selected && !disabled ? 'hover:shadow-lg' : ''}
              `}
            >
              {/* Test Type Label */}
              <div className="text-white text-lg font-bold mb-1">
                {testType.label}
              </div>

              {/* Description */}
              <div className="text-white/70 text-xs">
                {testType.description}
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

export default TestTypeCards;
