/**
 * Financial Type Definitions
 *
 * Types for cost comparison, EFC calculation, and financial aid
 */

/**
 * Family financial profile for EFC calculation
 */
export interface FamilyProfile {
  /** Annual family income */
  income: number;

  /** Number of people in household */
  size: number;

  /** Total family assets (savings, investments, etc.) */
  assets?: number;

  /** Number of family members in college */
  numInCollege?: number;
}

/**
 * Student academic profile for merit aid calculation
 */
export interface StudentProfile {
  /** Student GPA (0.0-4.0) */
  gpa: string | number;

  /** SAT score (400-1600) */
  sat?: string | number;

  /** ACT score (1-36) */
  act?: string | number;

  /** First generation college student */
  firstGeneration?: boolean;
}

/**
 * School basic information for cost calculation
 */
export interface SchoolCost {
  /** School name */
  name: string;

  /** Annual tuition */
  tuition: number;

  /** State code (for in-state calculations) */
  stateCode?: string;

  /** In-state tuition */
  tuitionInState?: number;

  /** Out-of-state tuition */
  tuitionOutState?: number;
}

/**
 * Financial aid breakdown
 */
export interface FinancialAidBreakdown {
  /** Need-based grants */
  grants: number;

  /** Merit scholarships */
  scholarships: number;

  /** Federal work-study */
  workStudy: number;

  /** Student loans */
  loans: number;
}

/**
 * Complete financial calculation result
 */
export interface FinancialCalculation {
  /** Total cost of attendance (sticker price) */
  totalCost: number;

  /** Expected Family Contribution */
  efc: number;

  /** Need-based institutional aid */
  needBasedAid: number;

  /** Merit-based aid */
  meritAid: number;

  /** Work-study amount */
  workStudy: number;

  /** Net price (what family actually pays) */
  netPrice: number;

  /** Detailed aid breakdown */
  breakdown: FinancialAidBreakdown;
}

/**
 * Cost comparison row data (per school)
 */
export interface CostComparisonRow extends FinancialCalculation {
  /** School name */
  school: string;

  /** Estimated 4-year total cost */
  fourYearCost: number;
}

/**
 * Props for CostComparisonTable component
 */
export interface CostComparisonTableProps {
  /** Array of schools to compare */
  schools: SchoolCost[];

  /** Student academic profile */
  studentProfile: StudentProfile;

  /** Family financial profile */
  familyProfile: FamilyProfile;

  /** Number of top schools to highlight as "Best Value" (default: 3) */
  highlightTopCount?: number;

  /** Annual cost increase rate for 4-year calculation (default: 0.03 = 3%) */
  annualIncreaseRate?: number;
}
