/**
 * GPA Slider Component
 *
 * Gen Alpha-optimized GPA input using a color-coded slider.
 * Replaces traditional number input with visual feedback.
 *
 * Color Zones:
 * - 0.0-2.0: Red (needs improvement)
 * - 2.0-3.0: Yellow (good)
 * - 3.0-3.5: Green (great)
 * - 3.5-4.0: Purple (excellent)
 *
 * Usage:
 * <GPASlider
 *   value={formData.gpa}
 *   onChange={(value) => handleChange('gpa', value)}
 *   error={errors.gpa}
 * />
 */

import React from 'react';

interface GPASliderProps {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  error?: string;
  helperText?: string;
}

// Get zone based on GPA value
function getZone(gpa: number): {
  color: string;
  label: string;
  className: string;
} {
  if (gpa < 2.0) {
    return {
      color: 'red',
      label: 'Needs Improvement',
      className: 'bg-red-500'
    };
  } else if (gpa < 3.0) {
    return {
      color: 'yellow',
      label: 'Good',
      className: 'bg-yellow-500'
    };
  } else if (gpa < 3.5) {
    return {
      color: 'green',
      label: 'Great',
      className: 'bg-green-500'
    };
  } else {
    return {
      color: 'purple',
      label: 'Excellent',
      className: 'bg-purple-500'
    };
  }
}

const GPASlider: React.FC<GPASliderProps> = ({
  value,
  onChange,
  disabled = false,
  error,
  helperText
}) => {
  const zone = getZone(value);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!disabled) {
      const newValue = parseFloat(e.target.value);
      onChange(newValue);
    }
  };

  return (
    <div
      data-testid="gpa-slider-wrapper"
      className={`
        p-6 rounded-xl
        bg-white/5 backdrop-blur-sm
        border transition-all
        ${error ? 'border-red-500/50' : 'border-white/10'}
      `}
    >
      {/* GPA Value Display */}
      <div className="text-center mb-6">
        <div className="text-white/70 text-sm font-medium mb-2">GPA</div>
        <div className="text-5xl font-bold text-white mb-2">
          {value.toFixed(1)}
        </div>

        {/* Zone Indicator */}
        <div className="flex items-center justify-center gap-2">
          <div
            data-testid="gpa-zone-indicator"
            className={`w-3 h-3 rounded-full ${zone.className}`}
          />
          <span className="text-white/80 text-sm font-medium">
            {zone.label}
          </span>
        </div>
      </div>

      {/* Slider */}
      <div className="relative">
        {/* Gradient Track Background */}
        <div
          data-testid="gpa-slider-track"
          className="absolute inset-0 h-2 rounded-full bg-gradient-to-r from-red-500 via-yellow-500 via-green-500 to-purple-500 opacity-30 pointer-events-none"
          style={{ top: '50%', transform: 'translateY(-50%)' }}
        />

        {/* Slider Input - Touch-optimized with 48px height */}
        <input
          type="range"
          min="0"
          max="4"
          step="0.01"
          value={value}
          onChange={handleChange}
          disabled={disabled}
          role="slider"
          aria-label="GPA slider"
          aria-valuemin={0}
          aria-valuemax={4}
          aria-valuenow={value}
          aria-valuetext={`${value.toFixed(1)} - ${zone.label}`}
          className={`
            w-full h-12 appearance-none cursor-pointer
            bg-transparent
            rounded-full
            transition-all duration-200
            ${disabled ? 'opacity-50 cursor-not-allowed' : ''}

            [&::-webkit-slider-thumb]:appearance-none
            [&::-webkit-slider-thumb]:w-8
            [&::-webkit-slider-thumb]:h-8
            [&::-webkit-slider-thumb]:rounded-full
            [&::-webkit-slider-thumb]:${zone.className}
            [&::-webkit-slider-thumb]:shadow-lg
            [&::-webkit-slider-thumb]:cursor-pointer
            [&::-webkit-slider-thumb]:transition-transform
            [&::-webkit-slider-thumb]:hover:scale-110
            [&::-webkit-slider-thumb]:active:scale-95

            [&::-moz-range-thumb]:appearance-none
            [&::-moz-range-thumb]:w-8
            [&::-moz-range-thumb]:h-8
            [&::-moz-range-thumb]:rounded-full
            [&::-moz-range-thumb]:${zone.className}
            [&::-moz-range-thumb]:shadow-lg
            [&::-moz-range-thumb]:cursor-pointer
            [&::-moz-range-thumb]:border-0

            [&::-webkit-slider-runnable-track]:w-full
            [&::-webkit-slider-runnable-track]:h-2
            [&::-webkit-slider-runnable-track]:rounded-full
            [&::-webkit-slider-runnable-track]:bg-white/10

            [&::-moz-range-track]:w-full
            [&::-moz-range-track]:h-2
            [&::-moz-range-track]:rounded-full
            [&::-moz-range-track]:bg-white/10
          `}
        />
      </div>

      {/* Scale Labels */}
      <div className="flex justify-between mt-2 text-white/50 text-xs">
        <span>0.0</span>
        <span>4.0</span>
      </div>

      {/* Helper Text or Error */}
      {error && (
        <div className="mt-3 text-red-400 text-sm" role="alert">
          {error}
        </div>
      )}
      {helperText && !error && (
        <div className="mt-3 text-white/50 text-sm">
          {helperText}
        </div>
      )}
    </div>
  );
};

export default GPASlider;
