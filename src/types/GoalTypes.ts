/**
 * Goal-Oriented Planning Types
 * 
 * Includes confidence tracking and fallback support
 * Leverages existing ActionPlanItem structure from MicroAssessmentService
 */

import type { School } from './School.types';
import type { StudentProfile } from './StudentProfile.types';

/**
 * Main goal object with requirements, gaps, and action plan
 */
export interface StudentGoal {
  id: string;
  userId: string;
  
  // Goal Definition
  targetSchoolId?: string;
  targetSchoolName: string;
  targetMajor?: string | string[];
  priority: 'dream' | 'target' | 'safety';
  applicationDeadline?: string;
  
  // Goal Metadata
  gradeWhenSet: string; // '9th', '10th', '11th', '12th'
  country: 'US' | 'India';
  isLocked: boolean; // India: locked after 11th grade, US: always flexible
  isPrimary: boolean;
  
  // Requirements (calculated with confidence tracking)
  requirements?: RequirementsWithConfidence;
  
  // Gap Analysis (calculated with confidence tracking)
  gaps?: GapAnalysisWithConfidence;
  
  // Action Plan (confidence-aware)
  actionPlan?: ActionPlanWithConfidence;
  
  // Progress Tracking
  progress?: ProgressTracking;
  
  // Version tracking
  version: number;
  previousGoalId?: string;
  
  createdAt: string;
  updatedAt: string;
}

/**
 * Requirements with confidence tracking
 * Leverages SmartDataAggregator 5-tier fallback
 */
export interface RequirementsWithConfidence {
  academic: {
    targetGPA: number;
    targetSAT?: number;
    targetACT?: number;
    requiredAPs?: string[];
    requiredCourses?: string[];
  };
  testPrep?: {
    toeflTarget?: number; // India only
    ieltsTarget?: number; // India only
  };
  extracurricular?: {
    leadershipRequired?: boolean;
    researchRequired?: boolean;
    competitionRequired?: boolean;
  };
  confidence: number; // 0-100
  source: 'real' | 'inferred' | 'benchmark' | 'default';
  sourceDetails?: string;
  warnings?: string[];
  note?: string;
}

/**
 * Gap Analysis with confidence tracking
 * 3-tier fallback: real data → proxy data → forward-looking only
 */
export interface GapAnalysisWithConfidence {
  academic?: {
    gpaGap?: number | null;
    satGap?: number | null;
    apGap?: string[]; // Missing AP courses
  };
  testPrep?: {
    toeflGap?: number;
    ieltsGap?: number;
  };
  timeline: {
    monthsUntilDeadline: number;
    monthsUntilTest: number;
  };
  confidence: number; // 0-100
  source: 'real' | 'estimated' | 'none';
  message?: string; // For forward-looking only
}

/**
 * Action Plan with confidence-aware logic
 * Reuses ActionPlanItem structure from MicroAssessmentService
 */
export interface ActionPlanWithConfidence {
  items: ActionPlanItem[];
  confidence: number; // 0-100
  source: 'data-driven' | 'estimated' | 'roadmap' | 'default';
  note?: string;
}

/**
 * Action Plan Item
 * Reuses structure from MicroAssessmentService.ts
 * Extended with additional fields for goal-oriented planning
 */
export interface ActionPlanItem {
  id: string;
  category: 'academic' | 'test-prep' | 'extracurricular' | 'application' | 'financial';
  task: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  dueDate?: string;
  estimatedHours: number;
  gradeLevel: string; // When to do this (e.g., '9th', '10th', '11th')
  completed: boolean;
  completedDate?: string;
}

/**
 * Progress Tracking
 * Updates from StudentProfile changes
 */
export interface ProgressTracking {
  currentGPA?: number;
  currentSAT?: number;
  currentAPs?: string[];
  milestonesCompleted: string[];
  lastUpdated: string;
  completionPercentage: number; // 0-100
}
