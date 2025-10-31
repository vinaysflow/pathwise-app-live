/**
 * ScattergramChart Types
 *
 * Type definitions for the ScattergramChart component
 */

/**
 * Admission decision types
 */
export type AdmissionDecision = 'accepted' | 'rejected' | 'waitlisted';

/**
 * Single applicant outcome data point
 */
export interface Outcome {
  /** School name */
  school: string;
  /** Admission decision */
  decision: AdmissionDecision;
  /** SAT score (800-1600) */
  sat: number;
  /** GPA (0.0-5.0) */
  gpa: number;
}

/**
 * User profile data for positioning on chart
 */
export interface UserProfile {
  /** User's SAT score */
  sat: number;
  /** User's GPA */
  gpa: number;
}

/**
 * School information for chart title
 */
export interface School {
  /** School name */
  name: string;
}

/**
 * ScattergramChart Component Props
 */
export interface ScattergramChartProps {
  /** School information */
  school: School;
  /** User profile data */
  userProfile: UserProfile;
  /** Historical outcome data points */
  outcomes: Outcome[];
  /** Minimum required data points (default: 10) */
  minDataPoints?: number;
}

/**
 * Chart dataset colors
 */
export const CHART_COLORS = {
  accepted: {
    background: 'rgba(34, 197, 94, 0.6)',
    border: 'rgba(34, 197, 94, 1)'
  },
  rejected: {
    background: 'rgba(239, 68, 68, 0.6)',
    border: 'rgba(239, 68, 68, 1)'
  },
  waitlisted: {
    background: 'rgba(168, 85, 247, 0.6)',
    border: 'rgba(168, 85, 247, 1)'
  },
  user: {
    background: 'rgba(59, 130, 246, 1)',
    border: 'rgba(59, 130, 246, 1)'
  }
} as const;

/**
 * Chart axis ranges
 */
export const CHART_RANGES = {
  sat: { min: 800, max: 1600 },
  gpa: { min: 2.0, max: 5.0 }
} as const;

/**
 * Default minimum data points required
 */
export const DEFAULT_MIN_DATA_POINTS = 10;
