/**
 * Recommendations Types
 *
 * Type definitions for recommendation management including recommenders,
 * recommendations tracking, requirements, and email templates.
 *
 * Component #45: Recommendations System
 */

/**
 * Recommender
 *
 * A person who writes recommendation letters (teacher, counselor, etc.)
 */
export interface Recommender {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: 'teacher' | 'counselor' | 'other';
  subject?: string;
  title?: string;
  relationship?: string;
  yearsKnown?: number;
  phone?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Recommendation
 *
 * A specific recommendation letter for a school
 */
export interface Recommendation {
  id: string;
  userId: string;
  schoolId: string;
  schoolName?: string;
  recommenderId: string;
  recommenderName?: string;
  recommenderEmail?: string;
  recommendationType: 'teacher' | 'counselor' | 'additional';
  status: 'not_requested' | 'requested' | 'in_progress' | 'submitted' | 'waived';
  requestedDate?: Date;
  deadline?: Date;
  submittedDate?: Date;
  submissionMethod?: 'common_app' | 'coalition' | 'direct' | 'naviance';
  waived: boolean;
  notes?: string;
  reminderSent: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Recommendation Requirement
 *
 * Requirements for recommendations at a specific school
 */
export interface RecommendationRequirement {
  id: string;
  schoolId: string;
  schoolName?: string;
  teacherRecsRequired: number;
  counselorRecRequired: boolean;
  additionalRecsAllowed: number;
  subjectRequirements?: string[];
  notes?: string;
  createdAt: Date;
}

/**
 * Recommendation Template
 *
 * Email template for requesting recommendations
 */
export interface RecommendationTemplate {
  id: string;
  userId: string;
  templateName: string;
  subject: string;
  body: string;
  templateType: 'initial_request' | 'reminder' | 'thank_you';
  isDefault: boolean;
  createdAt: Date;
}

/**
 * Recommendation Request
 *
 * Data for requesting a recommendation
 */
export interface RecommendationRequest {
  recommenderId: string;
  schoolIds: string[];
  deadline: Date;
  message?: string;
  includeResume?: boolean;
  includeTranscript?: boolean;
}

/**
 * Recommendation Progress
 *
 * Progress tracking for a specific school
 */
export interface RecommendationProgress {
  schoolId: string;
  schoolName: string;
  teacherRecsRequired: number;
  teacherRecsSubmitted: number;
  counselorRecRequired: boolean;
  counselorRecSubmitted: boolean;
  additionalRecs: number;
  allComplete: boolean;
  upcomingDeadlines: Date[];
}

/**
 * Recommender Role Types
 */
export const RECOMMENDER_ROLES = {
  TEACHER: 'teacher',
  COUNSELOR: 'counselor',
  OTHER: 'other'
} as const;

/**
 * Recommendation Types
 */
export const RECOMMENDATION_TYPES = {
  TEACHER: 'teacher',
  COUNSELOR: 'counselor',
  ADDITIONAL: 'additional'
} as const;

/**
 * Recommendation Status
 */
export const RECOMMENDATION_STATUS = {
  NOT_REQUESTED: 'not_requested',
  REQUESTED: 'requested',
  IN_PROGRESS: 'in_progress',
  SUBMITTED: 'submitted',
  WAIVED: 'waived'
} as const;

/**
 * Submission Methods
 */
export const SUBMISSION_METHODS = {
  COMMON_APP: 'common_app',
  COALITION: 'coalition',
  DIRECT: 'direct',
  NAVIANCE: 'naviance'
} as const;

/**
 * Template Types
 */
export const TEMPLATE_TYPES = {
  INITIAL_REQUEST: 'initial_request',
  REMINDER: 'reminder',
  THANK_YOU: 'thank_you'
} as const;
