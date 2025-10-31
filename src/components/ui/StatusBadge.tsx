/**
 * StatusBadge Component
 *
 * Reusable badge component for status, classification, and labels
 * Supports multiple variants, sizes, and optional icons
 */

import React from 'react';
import type { StatusBadgeProps } from './StatusBadge.types';
import { BADGE_VARIANTS, BADGE_SIZES } from './StatusBadge.types';

/**
 * StatusBadge Component
 */
export const StatusBadge: React.FC<StatusBadgeProps> = ({
  variant,
  label,
  icon,
  size = 'medium',
  className = ''
}) => {
  const variantStyles = BADGE_VARIANTS[variant];
  const sizeStyles = BADGE_SIZES[size];

  return (
    <div
      className={`
        inline-flex items-center gap-1
        bg-gradient-to-br ${variantStyles.gradient}
        ${variantStyles.text}
        ${sizeStyles.padding}
        ${sizeStyles.text}
        rounded-xl font-bold shadow-xl
        transition-all hover:scale-105
        ${className}
      `}
      role="status"
      aria-label={`${variant} badge: ${label}`}
    >
      {icon && (
        <span className={sizeStyles.iconSize} aria-hidden="true">
          {icon}
        </span>
      )}
      <span>{label}</span>
    </div>
  );
};
