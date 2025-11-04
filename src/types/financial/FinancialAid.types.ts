/**
 * Financial Aid Types
 *
 * Type definitions for financial aid planning, EFC calculation,
 * FAFSA/CSS Profile tracking, and aid package comparison.
 *
 * Component #44: Financial Aid System
 */

/**
 * Financial Profile
 *
 * Stores user's financial information for aid calculations
 */
export interface FinancialProfile {
  id: string;
  userId: string;
  annualIncome: number;
  householdSize: number;
  numInCollege: number;
  assets: number;
  parentAssets: number;
  calculatedEFC: number;
  fafsaStatus: 'not_started' | 'in_progress' | 'submitted' | 'completed';
  fafsaSubmittedDate?: Date;
  cssStatus: 'not_started' | 'in_progress' | 'submitted' | 'completed';
  cssSubmittedDate?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Financial Aid Package
 *
 * Aid offer from a specific school
 */
export interface FinancialAidPackage {
  id: string;
  userId: string;
  schoolId: string;
  schoolName?: string;
  totalAid: number;
  grants: number;
  scholarships: number;
  workStudy: number;
  loans: number;
  netPrice: number;
  packageDate: Date;
  accepted: boolean;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Financial Document
 *
 * Document required for financial aid (tax returns, W-2s, etc.)
 */
export interface FinancialDocument {
  id: string;
  userId: string;
  documentType: string;
  documentName: string;
  fileUrl?: string;
  fileSize?: number;
  uploadDate: Date;
  status: 'pending' | 'uploaded' | 'verified' | 'rejected';
  notes?: string;
  createdAt: Date;
}

/**
 * Financial Deadline
 *
 * Financial aid deadline for a specific school
 */
export interface FinancialDeadline {
  id: string;
  userId: string;
  schoolId: string;
  schoolName?: string;
  deadlineType: 'fafsa' | 'css_profile' | 'financial_aid' | 'verification';
  deadlineDate: Date;
  completed: boolean;
  completedDate?: Date;
  notes?: string;
  reminderSent: boolean;
  createdAt: Date;
}

/**
 * EFC Calculation
 *
 * Expected Family Contribution calculation result
 */
export interface EFCCalculation {
  parentIncome: number;
  studentIncome: number;
  parentAssets: number;
  studentAssets: number;
  householdSize: number;
  numInCollege: number;
  estimatedEFC: number;
  methodology: 'federal' | 'institutional';
}

/**
 * Net Price Estimate
 *
 * Estimated net price for a specific school
 */
export interface NetPriceEstimate {
  schoolId: string;
  schoolName: string;
  totalCost: number;
  estimatedGrants: number;
  estimatedScholarships: number;
  estimatedWorkStudy: number;
  estimatedLoans: number;
  netPrice: number;
  assumptions: string[];
}

/**
 * Aid Package Comparison
 *
 * Side-by-side comparison of aid packages
 */
export interface AidPackageComparison {
  packages: FinancialAidPackage[];
  bestNetPrice: string; // school ID
  mostGrants: string; // school ID
  leastLoans: string; // school ID
}

/**
 * Document Types
 */
export const DOCUMENT_TYPES = {
  TAX_RETURN: 'Tax Return',
  W2: 'W-2 Form',
  BANK_STATEMENT: 'Bank Statement',
  INVESTMENT_STATEMENT: 'Investment Statement',
  FAFSA_CONFIRMATION: 'FAFSA Confirmation',
  CSS_CONFIRMATION: 'CSS Profile Confirmation',
  VERIFICATION_WORKSHEET: 'Verification Worksheet',
  OTHER: 'Other'
} as const;

/**
 * Deadline Types
 */
export const DEADLINE_TYPES = {
  FAFSA: 'fafsa',
  CSS_PROFILE: 'css_profile',
  FINANCIAL_AID: 'financial_aid',
  VERIFICATION: 'verification'
} as const;

/**
 * FAFSA/CSS Profile Status
 */
export const APPLICATION_STATUS = {
  NOT_STARTED: 'not_started',
  IN_PROGRESS: 'in_progress',
  SUBMITTED: 'submitted',
  COMPLETED: 'completed'
} as const;
