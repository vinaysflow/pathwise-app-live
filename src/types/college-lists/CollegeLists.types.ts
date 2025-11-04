/**
 * College Lists Types
 *
 * Type definitions for college list management including lists,
 * list schools, comparisons, and preferences.
 *
 * Component #46: College Lists System
 */

/**
 * College List
 *
 * Container for organizing schools by category or custom grouping
 */
export interface CollegeList {
  id: string;
  userId: string;
  name: string;
  description?: string;
  listType?: 'reach' | 'match' | 'safety' | 'preferred' | 'custom';
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * List School
 *
 * A school within a list with metadata and tracking
 */
export interface ListSchool {
  id: string;
  listId: string;
  userId: string;
  schoolId: string;
  schoolName: string;
  category?: 'reach' | 'match' | 'safety';
  applicationStatus: 'not_started' | 'in_progress' | 'submitted' | 'accepted' | 'rejected' | 'deferred' | 'waitlisted';
  priority: number; // 0-5 star rating
  interestLevel: number; // 0-10 scale
  notes?: string;
  tags?: string[]; // ['early_action', 'scholarship', 'visited', etc.]
  deadline?: Date;
  decisionDate?: Date;
  addedDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * School Comparison
 *
 * Side-by-side comparison of multiple schools
 */
export interface SchoolComparison {
  id: string;
  userId: string;
  comparisonName: string;
  schoolIds: string[];
  comparisonCriteria?: Record<string, any>;
  notes?: string;
  createdAt: Date;
}

/**
 * List Preferences
 *
 * User preferences for list management and categorization
 */
export interface ListPreferences {
  id: string;
  userId: string;
  defaultReachThreshold: number; // Default: 0.30 (<30% = reach)
  defaultMatchThreshold: number; // Default: 0.50 (30-50% = match)
  defaultSafetyThreshold: number; // Default: 1.00 (>50% = safety)
  autoCategorize: boolean;
  showStats: boolean;
  preferredListView: 'grid' | 'list' | 'kanban';
  createdAt: Date;
  updatedAt: Date;
}

/**
 * List Statistics
 *
 * Aggregate statistics for a college list
 */
export interface ListStats {
  totalSchools: number;
  reachCount: number;
  matchCount: number;
  safetyCount: number;
  notStartedCount: number;
  inProgressCount: number;
  submittedCount: number;
  acceptedCount: number;
  rejectedCount: number;
  deferredCount: number;
  waitlistedCount: number;
  averageAcceptanceRate?: number;
  upcomingDeadlines: Date[];
  recentDecisions: Date[];
}

/**
 * School Category Recommendation
 *
 * Automatic categorization based on student profile
 */
export interface CategoryRecommendation {
  schoolId: string;
  schoolName: string;
  acceptanceRate: number;
  recommendedCategory: 'reach' | 'match' | 'safety';
  confidence: number; // 0-1 scale
  reasoning: string;
}

/**
 * List Balance Recommendation
 *
 * Recommendations for balancing college list
 */
export interface ListBalanceRecommendation {
  isBalanced: boolean;
  reachCount: number;
  matchCount: number;
  safetyCount: number;
  recommendedReach: number; // Ideal count
  recommendedMatch: number;
  recommendedSafety: number;
  suggestions: string[];
}

/**
 * Application Pipeline View
 *
 * Summary of application progress across all schools
 */
export interface ApplicationPipeline {
  userId: string;
  totalSchools: number;
  byStatus: {
    notStarted: ListSchool[];
    inProgress: ListSchool[];
    submitted: ListSchool[];
    accepted: ListSchool[];
    rejected: ListSchool[];
    deferred: ListSchool[];
    waitlisted: ListSchool[];
  };
  upcomingDeadlines: Array<{
    school: ListSchool;
    deadline: Date;
    daysUntil: number;
  }>;
  completionPercentage: number;
}

/**
 * School Card Data
 *
 * Aggregated data for displaying a school card
 */
export interface SchoolCardData extends ListSchool {
  schoolData?: {
    location?: string;
    acceptanceRate?: number;
    size?: number;
    type?: string;
    ranking?: number;
  };
  applicationData?: {
    essaysCount?: number;
    essaysCompleted?: number;
    supplementsCount?: number;
    supplementsCompleted?: number;
  };
  financialData?: {
    estimatedNetPrice?: number;
    aidPackageReceived?: boolean;
  };
}

/**
 * List Type Constants
 */
export const LIST_TYPES = {
  REACH: 'reach',
  MATCH: 'match',
  SAFETY: 'safety',
  PREFERRED: 'preferred',
  CUSTOM: 'custom'
} as const;

/**
 * Application Status Constants
 */
export const APPLICATION_STATUS = {
  NOT_STARTED: 'not_started',
  IN_PROGRESS: 'in_progress',
  SUBMITTED: 'submitted',
  ACCEPTED: 'accepted',
  REJECTED: 'rejected',
  DEFERRED: 'deferred',
  WAITLISTED: 'waitlisted'
} as const;

/**
 * Category Constants
 */
export const SCHOOL_CATEGORY = {
  REACH: 'reach',
  MATCH: 'match',
  SAFETY: 'safety'
} as const;

/**
 * List View Constants
 */
export const LIST_VIEW = {
  GRID: 'grid',
  LIST: 'list',
  KANBAN: 'kanban'
} as const;

/**
 * Common Tags
 */
export const COMMON_TAGS = [
  'early_action',
  'early_decision',
  'regular_decision',
  'rolling_admission',
  'visited',
  'scholarship',
  'legacy',
  'in_state',
  'out_of_state',
  'international',
  'dream_school',
  'backup'
] as const;

/**
 * Database to TypeScript type transformer
 */
export const transformCollegeListFromDB = (dbList: any): CollegeList => ({
  id: dbList.id,
  userId: dbList.user_id,
  name: dbList.name,
  description: dbList.description,
  listType: dbList.list_type,
  isActive: dbList.is_active,
  sortOrder: dbList.sort_order,
  createdAt: new Date(dbList.created_at),
  updatedAt: new Date(dbList.updated_at)
});

export const transformListSchoolFromDB = (dbSchool: any): ListSchool => ({
  id: dbSchool.id,
  listId: dbSchool.list_id,
  userId: dbSchool.user_id,
  schoolId: dbSchool.school_id,
  schoolName: dbSchool.school_name,
  category: dbSchool.category,
  applicationStatus: dbSchool.application_status,
  priority: dbSchool.priority,
  interestLevel: dbSchool.interest_level,
  notes: dbSchool.notes,
  tags: dbSchool.tags,
  deadline: dbSchool.deadline ? new Date(dbSchool.deadline) : undefined,
  decisionDate: dbSchool.decision_date ? new Date(dbSchool.decision_date) : undefined,
  addedDate: new Date(dbSchool.added_date),
  createdAt: new Date(dbSchool.created_at),
  updatedAt: new Date(dbSchool.updated_at)
});

export const transformSchoolComparisonFromDB = (dbComparison: any): SchoolComparison => ({
  id: dbComparison.id,
  userId: dbComparison.user_id,
  comparisonName: dbComparison.comparison_name,
  schoolIds: dbComparison.school_ids,
  comparisonCriteria: dbComparison.comparison_criteria,
  notes: dbComparison.notes,
  createdAt: new Date(dbComparison.created_at)
});

export const transformListPreferencesFromDB = (dbPrefs: any): ListPreferences => ({
  id: dbPrefs.id,
  userId: dbPrefs.user_id,
  defaultReachThreshold: parseFloat(dbPrefs.default_reach_threshold),
  defaultMatchThreshold: parseFloat(dbPrefs.default_match_threshold),
  defaultSafetyThreshold: parseFloat(dbPrefs.default_safety_threshold),
  autoCategorize: dbPrefs.auto_categorize,
  showStats: dbPrefs.show_stats,
  preferredListView: dbPrefs.preferred_list_view,
  createdAt: new Date(dbPrefs.created_at),
  updatedAt: new Date(dbPrefs.updated_at)
});
