/**
 * ScholarshipCard Types
 *
 * TypeScript type definitions for ScholarshipCard component
 */

export type EffortLevel = 'very_low' | 'low' | 'medium' | 'high' | 'very_high';

export interface Scholarship {
  /** Scholarship name/title */
  name: string;

  /** Award amount in dollars */
  amount: number;

  /** Whether scholarship can be renewed annually */
  renewable?: boolean;

  /** Total value if renewable (amount × years) */
  totalValue?: number;

  /** Category tags (e.g., 'Academic', 'STEM', 'Need-based') */
  categories?: string[];

  /** Requirements user needs to provide more info about */
  missingRequirements?: string[];

  /** Potential qualification issues */
  mayNotQualify?: string[];

  /** Return on investment ($/hr of application time) */
  roi?: number;

  /** Application effort level */
  effort: EffortLevel;

  /** Deadline date (ISO string or Date) */
  deadline: string | Date;

  /** Days until deadline */
  daysUntilDeadline: number;

  /** Match score percentage (0-100) */
  matchScore: number;

  /** Application URL */
  url: string;
}

export interface ScholarshipCardProps {
  /** Scholarship data to display */
  scholarship: Scholarship;
}

/**
 * Effort level color mappings
 * Used by getEffortColor helper function
 */
export const EFFORT_COLORS: Record<EffortLevel, string> = {
  very_low: 'text-green-400 bg-green-500/20',
  low: 'text-green-400 bg-green-500/20',
  medium: 'text-yellow-400 bg-yellow-500/20',
  high: 'text-orange-400 bg-orange-500/20',
  very_high: 'text-red-400 bg-red-500/20'
};

/**
 * Match score thresholds for color coding
 */
export const MATCH_SCORE_THRESHOLDS = {
  HIGH: 80,
  MEDIUM: 60
} as const;

/**
 * Deadline urgency threshold (days)
 */
export const URGENT_DEADLINE_DAYS = 30;
