/**
 * Section Header Component
 *
 * Adds visual hierarchy to form sections with icons, titles, and descriptions.
 * Improves scannability for Gen Alpha users who need clear visual structure.
 *
 * Features:
 * - Icon support (emoji or custom)
 * - Color variants for different section types
 * - Size variants
 * - Optional divider line
 * - Responsive design
 * - Full accessibility
 *
 * Usage:
 * <SectionHeader
 *   title="Academic Information"
 *   icon="📚"
 *   description="Tell us about your academic background"
 *   variant="primary"
 * />
 */

import React from 'react';

type SectionHeaderVariant = 'default' | 'primary' | 'secondary' | 'success';
type SectionHeaderSize = 'small' | 'medium' | 'large';

interface SectionHeaderProps {
  title: string;
  icon?: string;
  description?: string;
  variant?: SectionHeaderVariant;
  size?: SectionHeaderSize;
  showDivider?: boolean;
  className?: string;
  ariaLabel?: string;
}

const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  icon,
  description,
  variant = 'default',
  size = 'medium',
  showDivider = false,
  className = '',
  ariaLabel
}) => {
  // Variant-based styling
  const variantClasses = {
    default: 'text-white',
    primary: 'text-purple-400',
    secondary: 'text-blue-400',
    success: 'text-green-400'
  };

  // Size-based styling
  const sizeClasses = {
    small: 'text-lg',
    medium: 'text-2xl',
    large: 'text-3xl'
  };

  const iconSizeClasses = {
    small: 'text-2xl',
    medium: 'text-3xl',
    large: 'text-4xl'
  };

  return (
    <div
      data-testid="section-header"
      className={`mb-6 ${className}`}
      aria-label={ariaLabel}
    >
      {/* Title and Icon Container */}
      <div className="flex items-center gap-3 mb-2">
        {/* Icon */}
        {icon && (
          <span
            data-testid="section-icon"
            className={`${iconSizeClasses[size]} mr-2`}
            role="img"
            aria-hidden="true"
          >
            {icon}
          </span>
        )}

        {/* Title */}
        <h3
          className={`${sizeClasses[size]} ${variantClasses[variant]} font-bold`}
        >
          {title}
        </h3>
      </div>

      {/* Description */}
      {description && (
        <p className="text-white/70 text-base ml-0 mb-2">
          {description}
        </p>
      )}

      {/* Divider */}
      {showDivider && (
        <div
          data-testid="section-divider"
          className="h-px bg-white/20 mt-4"
        />
      )}
    </div>
  );
};

export default SectionHeader;
