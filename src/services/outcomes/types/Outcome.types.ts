/**
 * Outcome Tracking Types
 *
 * Types for collecting admission outcome data to improve predictions.
 */

/**
 * Admission decision types
 */
export type AdmissionDecision = 'accepted' | 'rejected' | 'waitlisted' | 'deferred';

/**
 * Outcome report for a single school application
 */
export interface OutcomeReport {
  id: string;
  userId: string;
  schoolId: string;
  schoolName: string;
  applicationId?: string;
  decision: AdmissionDecision;
  decisionDate: string; // ISO date string
  scholarshipAmount?: number;
  financialAidAmount?: number;
  notes?: string;
  profileSnapshot: ProfileSnapshot;
  createdAt: string; // ISO date string
  updatedAt: string; // ISO date string
}

/**
 * Snapshot of student profile at time of application
 */
export interface ProfileSnapshot {
  gpa?: number;
  satScore?: number;
  actScore?: number;
  major?: string | string[];
  homeState?: string;
  firstGeneration?: boolean;
  extracurriculars?: any[];
  // Add other relevant fields as needed
}

/**
 * School outcome statistics (aggregated)
 */
export interface SchoolOutcomeStats {
  schoolId: string;
  schoolName: string;
  totalReports: number;
  accepted: number;
  rejected: number;
  waitlisted: number;
  deferred: number;
  acceptanceRate: number; // Calculated from reports
  averageGPA?: number;
  averageSAT?: number;
  lastUpdated: string; // ISO date string
}
