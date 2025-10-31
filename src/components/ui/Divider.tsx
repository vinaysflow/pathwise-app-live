/**
 * Divider Component
 *
 * Horizontal divider line with optional label
 */

import React from 'react';

export type DividerSpacing = 'sm' | 'md' | 'lg';

export interface DividerProps {
  /** Optional label text */
  label?: string;
  /** Spacing around divider */
  spacing?: DividerSpacing;
  /** Additional CSS classes */
  className?: string;
}

const DIVIDER_SPACING = {
  sm: 'my-2',
  md: 'my-4',
  lg: 'my-8'
} as const;

/**
 * Divider component
 *
 * Displays a horizontal divider line with optional label
 *
 * @example
 * <Divider />
 * <Divider label="OR" />
 * <Divider label="AND" spacing="lg" />
 */
export const Divider: React.FC<DividerProps> = ({
  label,
  spacing = 'md',
  className = ''
}) => {
  if (label) {
    return (
      <div className={`${DIVIDER_SPACING[spacing]} ${className}`} role="separator">
        <div className="relative flex items-center">
          <div className="flex-grow border-t border-white/20"></div>
          <span className="flex-shrink mx-4 text-white/60 text-sm font-medium">
            {label}
          </span>
          <div className="flex-grow border-t border-white/20"></div>
        </div>
      </div>
    );
  }

  return (
    <hr
      className={`border-white/20 ${DIVIDER_SPACING[spacing]} ${className}`}
      role="separator"
    />
  );
};
