/**
 * Scholarship Type Definitions
 *
 * Type definitions for scholarship database and matching system
 */

/**
 * Scholarship eligibility criteria
 */
export interface ScholarshipEligibility {
  /** Minimum GPA requirement (0 = no requirement) */
  gpa: number;

  /** Target demographics (e.g., 'urm', 'first-gen', 'all') */
  demographics: string[];

  /** Eligible majors (e.g., 'engineering', 'computer-science', 'all') */
  majors: string[];

  /** Income requirement ('low', 'medium', 'high', 'any') */
  income: 'low' | 'medium' | 'high' | 'any';
}

/**
 * Complete scholarship definition
 */
export interface Scholarship {
  /** Unique identifier */
  id: string;

  /** Full scholarship name */
  name: string;

  /** Award amount in USD */
  amount: number;

  /** Application deadline (ISO date format) */
  deadline: string;

  /** Whether scholarship can be renewed */
  renewable: boolean;

  /** Number of years renewable (if renewable) */
  yearsRenewable: number;

  /** Application effort level */
  effort: 'low' | 'medium' | 'high';

  /** Estimated hours to complete application */
  estimatedHours: number;

  /** Eligibility criteria */
  eligibility: ScholarshipEligibility;

  /** Category tags */
  categories: string[];

  /** Application URL */
  url: string;

  /** Scholarship type */
  type: 'national' | 'state' | 'school-specific';

  /** State restrictions (if state-specific) */
  stateRestrictions?: string[];

  /** School restrictions (if school-specific) */
  schoolRestrictions?: string[];

  /** Whether automatically considered with admission application */
  automaticConsideration?: boolean;
}

/**
 * Scholarship match result with scoring details
 */
export interface ScholarshipMatch extends Scholarship {
  /** Match score (0-100%) */
  matchScore: number;

  /** List of missing requirements */
  missingRequirements: string[];

  /** List of criteria student may not meet */
  mayNotQualify: string[];

  /** Days until deadline (negative if expired) */
  daysUntilDeadline: number;

  /** Return on investment ($ per hour) */
  roi: number;

  /** Total value including renewals */
  totalValue: number;

  /** Matched schools (if school-specific) */
  schoolMatches: any[];

  /** Whether scholarship is school-specific */
  isSchoolSpecific: boolean;

  /** Whether scholarship is state-specific */
  isStateSpecific: boolean;
}

/**
 * Student profile for scholarship matching
 */
export interface StudentProfile {
  /** Student GPA (0-4.0 or string) */
  gpa: number | string;

  /** Intended major(s) */
  actualMajor?: string | string[];

  /** Home state */
  homeState?: string;

  /** Family income bracket */
  familyIncome?: string;

  /** First generation college student */
  firstGeneration?: boolean;

  /** Demographics information */
  demographics?: string;
}

/**
 * Match calculation result
 */
export interface MatchResult {
  /** Match score (0-100%) */
  score: number;

  /** List of missing requirements */
  missingRequirements: string[];

  /** List of criteria student may not meet */
  mayNotQualify: string[];

  /** Days until deadline */
  daysUntilDeadline: number;
}
