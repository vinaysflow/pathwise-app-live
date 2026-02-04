/**
 * Shared School Type Definitions
 * 
 * SINGLE SOURCE OF TRUTH for School type across all services.
 * 
 * This re-exports the comprehensive School type from components
 * and adds any additional fields needed by services.
 */

// Re-export the comprehensive School type from components
export type { School } from '../components/school/types/School.types';
export type { NetPriceByIncome } from '../components/school/types/School.types';

// Re-export for convenience
export type { School as SchoolType } from '../components/school/types/School.types';

/**
 * Minimal School type (for classification)
 * 
 * Classification only needs basic admission stats.
 */
export interface MinimalSchool {
  /** School name */
  name: string;
  
  /** Acceptance rate as percentage (0-100) */
  acceptanceRate?: number;
  
  /** 25th percentile GPA */
  gpa25?: number;
  
  /** 75th percentile GPA */
  gpa75?: number;
  
  /** 25th percentile SAT */
  sat25?: number;
  
  /** 75th percentile SAT */
  sat75?: number;
  
  // Shorthand versions (legacy support)
  /** Shorthand for acceptanceRate */
  ar?: number;
  
  /** Shorthand for gpa25 */
  g25?: number;
  
  /** Shorthand for gpa75 */
  g75?: number;
  
  /** Shorthand for sat25 */
  s25?: number;
  
  /** Shorthand for sat75 */
  s75?: number;
}

/**
 * Helper function to normalize School field names
 * 
 * Maps shorthand/legacy field names to canonical names:
 * - ar → acceptanceRate
 * - g25 → gpa25
 * - g75 → gpa75
 * - s25 → sat25
 * - s75 → sat75
 */
export function normalizeSchool(school: any): any {
  if (!school) return {};
  
  const normalized = { ...school };
  
  // Map shorthand to full names
  if (school.ar !== undefined && school.acceptanceRate === undefined) {
    normalized.acceptanceRate = school.ar;
  }
  if (school.g25 !== undefined && school.gpa25 === undefined) {
    normalized.gpa25 = school.g25;
  }
  if (school.g75 !== undefined && school.gpa75 === undefined) {
    normalized.gpa75 = school.g75;
  }
  if (school.s25 !== undefined && school.sat25 === undefined) {
    normalized.sat25 = school.s25;
  }
  if (school.s75 !== undefined && school.sat75 === undefined) {
    normalized.sat75 = school.s75;
  }
  
  return normalized;
}
