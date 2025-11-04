/**
 * Timeline and Calendar Types
 * Supports application timeline tracking and milestone management
 */

export type MilestoneType =
  | 'test'           // SAT, ACT, AP exams
  | 'application'    // Application deadlines
  | 'decision'       // Decision release dates
  | 'financial'      // FAFSA, CSS Profile
  | 'visit'          // Campus visits
  | 'custom';        // User-defined

export type UrgencyLevel = 'critical' | 'high' | 'medium' | 'low';

export interface Milestone {
  id: string;
  type: MilestoneType;
  title: string;
  description?: string;
  date: Date;
  deadline?: Date;
  completed: boolean;
  completedDate?: Date;
  schoolId?: string;        // Link to specific school
  applicationId?: string;   // Link to application
  notes?: string;
  reminders?: Date[];       // Reminder dates
}

export interface TimelineEvent {
  id: string;
  milestone: Milestone;
  daysUntil: number;
  daysOverdue?: number;
  isOverdue: boolean;
  isToday: boolean;
  urgencyLevel: UrgencyLevel;
  urgencyMessage: string;
}

export interface CalendarMonth {
  year: number;
  month: number;
  days: CalendarDay[];
}

export interface CalendarDay {
  date: Date;
  dayOfMonth: number;
  isToday: boolean;
  isWeekend: boolean;
  milestones: Milestone[];
  hasDeadline: boolean;
}

/**
 * Standard college application milestones
 */
export const STANDARD_MILESTONES = {
  // Testing
  SAT_REGISTRATION: 'SAT Registration Deadline',
  SAT_TEST_DATE: 'SAT Test Date',
  ACT_REGISTRATION: 'ACT Registration Deadline',
  ACT_TEST_DATE: 'ACT Test Date',
  AP_REGISTRATION: 'AP Exam Registration',
  AP_TEST_DATE: 'AP Exam Date',

  // Financial Aid
  FAFSA_OPENS: 'FAFSA Opens (October 1)',
  FAFSA_PRIORITY: 'FAFSA Priority Deadline',
  CSS_PROFILE: 'CSS Profile Deadline',

  // Applications
  EARLY_DECISION: 'Early Decision Deadline (Nov 1)',
  EARLY_ACTION: 'Early Action Deadline (Nov 1)',
  REGULAR_DECISION: 'Regular Decision Deadline (Jan 1)',
  ROLLING_ADMISSION: 'Rolling Admission',

  // Decisions
  ED_DECISION: 'Early Decision Results (Mid-December)',
  EA_DECISION: 'Early Action Results (Mid-December)',
  RD_DECISION: 'Regular Decision Results (Late March)',

  // Post-Decision
  DEPOSIT_DEADLINE: 'Enrollment Deposit Deadline (May 1)',
  HOUSING_DEPOSIT: 'Housing Deposit Deadline',

  // Other
  CAMPUS_VISIT: 'Campus Visit',
  SCHOLARSHIP_DEADLINE: 'Scholarship Application Deadline',
  RECOMMENDATION_REQUEST: 'Request Teacher Recommendation',
} as const;

export const MILESTONE_COLORS: Record<MilestoneType, string> = {
  test: '#3b82f6',        // Blue
  application: '#ef4444', // Red
  decision: '#10b981',    // Green
  financial: '#f59e0b',   // Orange
  visit: '#8b5cf6',       // Purple
  custom: '#6b7280',      // Gray
};

export interface TimelineStatistics {
  totalMilestones: number;
  completedMilestones: number;
  upcomingMilestones: number;
  overdueMilestones: number;
  criticalMilestones: number;
  nextDeadline?: TimelineEvent;
  completionRate: number;
}
