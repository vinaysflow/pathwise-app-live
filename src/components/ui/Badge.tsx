/**
 * Badge Component
 *
 * Colored badge for status/tags
 */

import React from 'react';

export type BadgeSize = 'sm' | 'md' | 'lg';
export type BadgeColor = 'blue' | 'green' | 'red' | 'yellow' | 'purple' | 'gray';

export interface BadgeProps {
  /** Badge text */
  label: string;
  /** Badge size */
  size?: BadgeSize;
  /** Badge color */
  color?: BadgeColor;
  /** Additional CSS classes */
  className?: string;
}

const BADGE_SIZES = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-3 py-1 text-sm',
  lg: 'px-4 py-1.5 text-base'
} as const;

const BADGE_COLORS = {
  blue: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  green: 'bg-green-500/20 text-green-300 border-green-500/30',
  red: 'bg-red-500/20 text-red-300 border-red-500/30',
  yellow: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  purple: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  gray: 'bg-gray-500/20 text-gray-300 border-gray-500/30'
} as const;

/**
 * Badge component
 *
 * Displays a colored badge for status or tags
 *
 * @example
 * <Badge label="Active" color="green" />
 * <Badge label="Pending" color="yellow" size="sm" />
 */
export const Badge: React.FC<BadgeProps> = ({
  label,
  size = 'md',
  color = 'blue',
  className = ''
}) => {
  return (
    <span
      className={`
        inline-flex items-center justify-center
        rounded-full border font-medium
        ${BADGE_SIZES[size]}
        ${BADGE_COLORS[color]}
        ${className}
      `}
      role="status"
    >
      {label}
    </span>
  );
};
