/**
 * Scholarship Services
 *
 * Component #43: Scholarship Matcher & Tracker
 *
 * Features:
 * - Match scholarships to student profiles
 * - Track scholarship applications
 * - Curated database of 10+ high-value scholarships
 * - Eligibility checking across multiple criteria
 * - Match scoring and recommendations
 *
 * Usage:
 * ```typescript
 * import { useScholarships, SCHOLARSHIP_DATABASE } from '@/services/scholarships';
 *
 * function MyComponent() {
 *   const { matchScholarships, addApplication, statistics } = useScholarships();
 *
 *   const matches = matchScholarships(studentProfile);
 *   // ...
 * }
 * ```
 */

// Types
export type {
  Scholarship,
  ScholarshipEligibility,
  ScholarshipMatch,
  EligibilityCriterion,
  StudentProfile,
  ScholarshipApplication,
  ScholarshipStatistics
} from './types';

// Core services
export { ScholarshipMatcher } from './core/ScholarshipMatcher';
export { ScholarshipTracker } from './core/ScholarshipTracker';

// Data
export {
  SCHOLARSHIP_DATABASE,
  SCHOLARSHIP_DATABASE_STATS,
  getScholarshipsByCategory,
  getScholarshipsByDeadline,
  searchScholarships,
  getHighValueScholarships
} from './data/scholarshipDatabase';

// React hooks
export { useScholarships } from './hooks/useScholarships';
