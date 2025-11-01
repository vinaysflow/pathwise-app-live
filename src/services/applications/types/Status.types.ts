/**
 * Status Types
 *
 * Type definitions for application status management and workflow.
 */

import type { ApplicationStatus } from './Application.types';

// ===== STATUS WORKFLOW TYPES =====

/**
 * Status Transition Rule
 * Defines valid transitions between statuses
 */
export interface StatusTransitionRule {
  from: ApplicationStatus;
  to: ApplicationStatus;
  allowed: boolean;
  requiresData?: string[]; // Required fields for transition
  validationRules?: string[]; // Validation rules to check
}

/**
 * Status Workflow Map
 * Map of all valid status transitions
 */
export type StatusWorkflowMap = Record<
  ApplicationStatus,
  ApplicationStatus[]
>;

/**
 * Status Transition Result
 * Result of attempting a status transition
 */
export interface StatusTransitionResult {
  success: boolean;
  previousStatus: ApplicationStatus;
  newStatus: ApplicationStatus;
  timestamp: string; // ISO date string
  errors?: string[];
  warnings?: string[];
}

// ===== STATUS HISTORY TYPES =====

/**
 * Status History Entry (Extended)
 * Detailed status change record
 */
export interface StatusHistoryEntryExtended {
  id: string;
  timestamp: string; // ISO date string
  previousStatus: ApplicationStatus;
  newStatus: ApplicationStatus;
  duration: number; // Milliseconds in previous status
  notes?: string;
  triggeredBy?: 'user' | 'system' | 'automation';
}

/**
 * Status Duration
 * Time spent in a particular status
 */
export interface StatusDuration {
  status: ApplicationStatus;
  duration: number; // Milliseconds
  startDate: string; // ISO date string
  endDate?: string; // ISO date string (undefined if current status)
}

// ===== STATUS STATISTICS =====

/**
 * Status Statistics
 * Statistics about application statuses
 */
export interface StatusStatistics {
  total: number;
  byStatus: Record<ApplicationStatus, number>;
  averageDurationPerStatus: Record<ApplicationStatus, number>; // Milliseconds
  mostCommonStatus: ApplicationStatus;
  transitionCount: number;
  averageTransitionsPerApplication: number;
}

// ===== STATUS DISPLAY TYPES =====

/**
 * Status Display Config
 * Display configuration for each status
 */
export interface StatusDisplayConfig {
  status: ApplicationStatus;
  label: string;
  shortLabel: string;
  color: string;
  bgColor: string;
  icon: string;
  description: string;
  order: number; // Display order
}

/**
 * Status Display Map
 * Map of status to display config
 */
export type StatusDisplayMap = Record<ApplicationStatus, StatusDisplayConfig>;

// ===== STATUS VALIDATION TYPES =====

/**
 * Status Validation Rule
 * Rules for validating a status
 */
export interface StatusValidationRule {
  status: ApplicationStatus;
  requiredFields: string[];
  minimumProgress?: number; // Minimum progress percentage
  requiredRequirements?: string[]; // Required requirement names
  customValidation?: (application: unknown) => boolean;
}

/**
 * Status Validation Result
 * Result of validating status requirements
 */
export interface StatusValidationResult {
  valid: boolean;
  status: ApplicationStatus;
  errors: string[];
  warnings: string[];
  missingRequiredFields: string[];
  missingRequirements: string[];
  progressTooLow: boolean;
  currentProgress?: number;
  requiredProgress?: number;
}
