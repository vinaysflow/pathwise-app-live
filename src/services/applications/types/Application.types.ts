/**
 * Application Types
 *
 * Core type definitions for the Application Tracker system.
 * Manages college application tracking with a 12-school limit.
 */

import type { ClassificationResult } from '../../classification';

// ===== CORE APPLICATION TYPES =====

/**
 * Application Status Enum
 * 8-state workflow for detailed application tracking
 */
export enum ApplicationStatus {
  NOT_STARTED = 'NOT_STARTED',
  RESEARCHING = 'RESEARCHING',
  IN_PROGRESS = 'IN_PROGRESS',
  READY_TO_SUBMIT = 'READY_TO_SUBMIT',
  SUBMITTED = 'SUBMITTED',
  UNDER_REVIEW = 'UNDER_REVIEW',
  DECISION_RECEIVED = 'DECISION_RECEIVED',
  COMPLETE = 'COMPLETE',
}

/**
 * Essay Status Enum
 * 3-state workflow for essay tracking
 */
export enum EssayStatus {
  NOT_STARTED = 'NOT_STARTED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
}

/**
 * Application Requirement
 * Represents a single required document or task
 */
export interface ApplicationRequirement {
  id: string;
  name: string;
  completed: boolean;
  required: boolean;
  completedDate?: string; // ISO date string
  notes?: string;
}

/**
 * Essay
 * Represents an essay for an application
 */
export interface Essay {
  id: string;
  type: 'personal' | 'supplemental';
  prompt: string;
  wordCountMin?: number;
  wordCountMax?: number;
  wordCount?: number;
  status: EssayStatus;
  draftCount: number;
  lastUpdated?: string; // ISO date string
  submittedDate?: string; // ISO date string
  content?: string; // Essay text (optional, may be stored elsewhere)
}

/**
 * Recommendation Letter
 * Tracks a letter of recommendation
 */
export interface Recommendation {
  id: string;
  recommenderName: string;
  recommenderTitle?: string;
  recommenderEmail?: string;
  requestedDate: string; // ISO date string
  submittedDate?: string; // ISO date string
  status: 'requested' | 'pending' | 'submitted';
  reminderSent: boolean;
  lastReminderDate?: string; // ISO date string
}

/**
 * Financial Aid Application
 * Tracks financial aid application status
 */
export interface FinancialAid {
  fafsaCompleted: boolean;
  fafsaSubmittedDate?: string; // ISO date string
  cssProfileRequired: boolean;
  cssProfileCompleted: boolean;
  cssProfileSubmittedDate?: string; // ISO date string
  schoolSpecificForms: Array<{
    name: string;
    completed: boolean;
    submittedDate?: string;
  }>;
}

/**
 * Application Deadline
 * Represents a deadline for an application
 */
export interface ApplicationDeadline {
  id: string;
  type: 'regular' | 'early-decision' | 'early-action' | 'priority' | 'rolling';
  date: string; // ISO date string
  label: string;
  isPrimary: boolean; // The main deadline for this application
}

/**
 * Application History Entry
 * Tracks changes to application status over time
 */
export interface ApplicationHistoryEntry {
  timestamp: string; // ISO date string
  previousStatus: ApplicationStatus;
  newStatus: ApplicationStatus;
  notes?: string;
}

/**
 * Application
 * Core application object
 */
export interface Application {
  // Identification
  id: string;
  schoolName: string;
  schoolId?: string; // Reference to school in database

  // Deadlines
  primaryDeadline: string; // ISO date string
  deadlines: ApplicationDeadline[];

  // Status & Progress
  status: ApplicationStatus;
  progress: number; // 0-100
  statusHistory: ApplicationHistoryEntry[];

  // Requirements & Documents
  requirements: ApplicationRequirement[];

  // Essays
  essays: Essay[];
  essayStatus: EssayStatus; // Overall essay status

  // Recommendations
  recommendations: Recommendation[];

  // Financial Aid
  financialAid: FinancialAid;

  // School Information (from matching/classification)
  matchPercentage: number; // Admission probability (0-100)
  classification: ClassificationResult;
  schoolData?: Record<string, unknown>; // Full school object reference

  // Metadata
  addedDate: string; // ISO date string
  lastUpdatedDate: string; // ISO date string
  submittedDate?: string; // ISO date string
  decisionDate?: string; // ISO date string
  decisionResult?: 'accepted' | 'rejected' | 'waitlisted' | 'deferred';

  // Notes
  notes?: string;
}

/**
 * Partial Application (for updates)
 */
export type PartialApplication = Partial<Omit<Application, 'id' | 'addedDate'>>;

// ===== VALIDATION TYPES =====

/**
 * Validation Result
 * Result of application validation
 */
export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
}

/**
 * Validation Error
 * An error that prevents the application from being valid
 */
export interface ValidationError {
  field: string;
  message: string;
  code: string;
}

/**
 * Validation Warning
 * A warning that doesn't prevent validity but should be noted
 */
export interface ValidationWarning {
  field: string;
  message: string;
  code: string;
}

// ===== STATISTICS TYPES =====

/**
 * Application Statistics
 * Overall statistics for all applications
 */
export interface ApplicationStatistics {
  total: number;
  byStatus: Record<ApplicationStatus, number>;
  byClassification: {
    safety: number;
    match: number;
    possible: number;
    reach: number;
  };
  averageMatchPercentage: number;
  averageProgress: number;
  submitted: number;
  pending: number;
  completionRate: number; // Percentage of complete applications
  essaysCompleted: number;
  essayCompletionRate: number;
  upcomingDeadlines: number; // Next 30 days
  overdueDeadlines: number;
}

/**
 * Application Summary
 * Brief summary of an application
 */
export interface ApplicationSummary {
  id: string;
  schoolName: string;
  status: ApplicationStatus;
  progress: number;
  deadline: string;
  daysUntilDeadline: number;
  matchPercentage: number;
  classification: ClassificationResult;
}

// ===== QUERY TYPES =====

/**
 * Application Query Filters
 * Filters for querying applications
 */
export interface ApplicationQueryFilters {
  status?: ApplicationStatus | ApplicationStatus[];
  classification?: string | string[];
  minMatchPercentage?: number;
  maxMatchPercentage?: number;
  deadlineBefore?: string; // ISO date string
  deadlineAfter?: string; // ISO date string
  hasOverdueDeadlines?: boolean;
  search?: string; // Search school name
}

/**
 * Application Sort Options
 */
export type ApplicationSortField =
  | 'schoolName'
  | 'deadline'
  | 'status'
  | 'progress'
  | 'matchPercentage'
  | 'addedDate'
  | 'lastUpdatedDate';

export type ApplicationSortDirection = 'asc' | 'desc';

export interface ApplicationSortOptions {
  field: ApplicationSortField;
  direction: ApplicationSortDirection;
}

// ===== ERROR TYPES =====

/**
 * Application Error
 * Custom error for application operations
 */
export class ApplicationError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: unknown
  ) {
    super(message);
    this.name = 'ApplicationError';
  }
}

// ===== ERROR CODES =====

export const ApplicationErrorCodes = {
  // Limit errors
  MAX_APPLICATIONS_REACHED: 'MAX_APPLICATIONS_REACHED',
  CANNOT_ADD_APPLICATION: 'CANNOT_ADD_APPLICATION',

  // Validation errors
  INVALID_APPLICATION_DATA: 'INVALID_APPLICATION_DATA',
  DUPLICATE_APPLICATION: 'DUPLICATE_APPLICATION',
  MISSING_REQUIRED_FIELD: 'MISSING_REQUIRED_FIELD',

  // Operation errors
  APPLICATION_NOT_FOUND: 'APPLICATION_NOT_FOUND',
  INVALID_STATUS_TRANSITION: 'INVALID_STATUS_TRANSITION',
  UPDATE_FAILED: 'UPDATE_FAILED',
  DELETE_FAILED: 'DELETE_FAILED',

  // Deadline errors
  INVALID_DEADLINE: 'INVALID_DEADLINE',
  DEADLINE_PASSED: 'DEADLINE_PASSED',

  // Storage errors
  EXPORT_FAILED: 'EXPORT_FAILED',
  IMPORT_FAILED: 'IMPORT_FAILED',
  PARSE_ERROR: 'PARSE_ERROR',
} as const;

export type ApplicationErrorCode =
  (typeof ApplicationErrorCodes)[keyof typeof ApplicationErrorCodes];

// ===== EXPORT TYPES =====

/**
 * Application Export Data
 * Format for exporting applications
 */
export interface ApplicationExportData {
  version: string; // Export format version
  exportDate: string; // ISO date string
  applicationCount: number;
  applications: Application[];
  metadata?: Record<string, unknown>;
}

/**
 * Application Import Result
 * Result of importing applications
 */
export interface ApplicationImportResult {
  success: boolean;
  imported: number;
  failed: number;
  errors: Array<{
    index: number;
    error: string;
  }>;
  applications: Application[];
}
