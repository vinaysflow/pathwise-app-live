/**
 * StatusBadge Type Definitions
 *
 * Types for reusable status badge component
 */

/**
 * Badge variant types
 */
export type BadgeVariant =
  | 'success'
  | 'error'
  | 'warning'
  | 'info'
  | 'reach'
  | 'match'
  | 'safety'
  | 'preferred';

/**
 * Badge size options
 */
export type BadgeSize = 'small' | 'medium' | 'large';

/**
 * StatusBadge component props
 */
export interface StatusBadgeProps {
  /** Badge variant (determines color scheme) */
  variant: BadgeVariant;

  /** Badge label text */
  label: string;

  /** Optional icon (emoji or text) */
  icon?: string;

  /** Badge size (default: 'medium') */
  size?: BadgeSize;

  /** Optional custom CSS classes */
  className?: string;
}

/**
 * Variant style configurations
 */
export const BADGE_VARIANTS: Record<
  BadgeVariant,
  { gradient: string; text: string; border: string }
> = {
  success: {
    gradient: 'from-green-500 to-emerald-600',
    text: 'text-white',
    border: 'border-green-600'
  },
  error: {
    gradient: 'from-red-500 to-rose-600',
    text: 'text-white',
    border: 'border-red-600'
  },
  warning: {
    gradient: 'from-orange-500 to-amber-600',
    text: 'text-white',
    border: 'border-orange-600'
  },
  info: {
    gradient: 'from-blue-500 to-cyan-600',
    text: 'text-white',
    border: 'border-blue-600'
  },
  reach: {
    gradient: 'from-purple-500 to-pink-600',
    text: 'text-white',
    border: 'border-purple-600'
  },
  match: {
    gradient: 'from-yellow-500 to-orange-500',
    text: 'text-white',
    border: 'border-yellow-600'
  },
  safety: {
    gradient: 'from-green-500 to-teal-600',
    text: 'text-white',
    border: 'border-green-600'
  },
  preferred: {
    gradient: 'from-blue-500 to-indigo-600',
    text: 'text-white',
    border: 'border-blue-600'
  }
};

/**
 * Size style configurations
 */
export const BADGE_SIZES: Record<
  BadgeSize,
  { padding: string; text: string; iconSize: string }
> = {
  small: {
    padding: 'px-2 py-1',
    text: 'text-xs',
    iconSize: 'text-xs'
  },
  medium: {
    padding: 'px-3 py-2',
    text: 'text-sm',
    iconSize: 'text-sm'
  },
  large: {
    padding: 'px-4 py-2',
    text: 'text-base',
    iconSize: 'text-base'
  }
};
