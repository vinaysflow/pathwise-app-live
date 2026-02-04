/**
 * Scholarship Types
 * Scholarship database and matching system
 */

export interface Scholarship {
  id: string;
  name: string;
  organization: string;
  amount: number;
  amountType: 'fixed' | 'variable' | 'range';
  amountMax?: number;
  deadline: Date;
  isRenewable: boolean;
  renewableYears?: number;
  url: string;
  description: string;
  eligibility: ScholarshipEligibility;
  requirements: string[];
  applicationProcess: string[];
  tags: string[];
}

export interface ScholarshipEligibility {
  minGPA?: number;
  minSAT?: number;
  minACT?: number;
  majors?: string[];
  states?: string[];
  ethnicities?: string[];
  genders?: string[];
  firstGeneration?: boolean;
  financialNeed?: boolean;
  classYear?: ('freshman' | 'sophomore' | 'junior' | 'senior')[];
  citizenship?: string[];
  other?: string[];
}

export interface ScholarshipMatch {
  scholarship: Scholarship;
  matchScore: number;
  matchPercentage: number;
  eligibilityMet: boolean;
  eligibleCriteria: EligibilityCriterion[];
  ineligibleCriteria: EligibilityCriterion[];
  recommended: boolean;
}

export interface EligibilityCriterion {
  criterion: string;
  status: 'met' | 'not-met' | 'unknown';
  message: string;
}

export interface ScholarshipApplication {
  id: string;
  scholarshipId: string;
  status: 'interested' | 'applying' | 'submitted' | 'awarded' | 'declined' | 'rejected';
  appliedDate?: Date;
  submittedDate?: Date;
  resultDate?: Date;
  awardAmount?: number;
  notes?: string;
}

export interface ScholarshipStatistics {
  totalScholarships: number;
  eligibleScholarships: number;
  appliedScholarships: number;
  awardedScholarships: number;
  totalAwardAmount: number;
  deadlinesUpcoming: number;
  deadlinesOverdue: number;
}

export type ScholarshipCategory =
  | 'academic'
  | 'merit'
  | 'need-based'
  | 'athletic'
  | 'community-service'
  | 'leadership'
  | 'stem'
  | 'arts'
  | 'minority'
  | 'first-generation'
  | 'regional'
  | 'major-specific'
  | 'other';

// Import shared StudentProfile type
import type { StudentProfile as SharedStudentProfile } from '../../../types/StudentProfile.types';

// Re-export shared type for backward compatibility
export type { SharedStudentProfile as StudentProfile };
