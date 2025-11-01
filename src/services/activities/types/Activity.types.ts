/**
 * Activity Types
 *
 * Core type definitions for the Activity Tracking system.
 * Manages extracurricular activities with impact scoring.
 */

// ===== ACTIVITY CATEGORY ENUM =====

/**
 * Activity Category Enum
 * Categories for organizing extracurricular activities
 */
export enum ActivityCategory {
  SPORTS = 'Sports',
  STUDENT_GOVERNMENT = 'Student Government',
  ACADEMIC_CLUBS = 'Academic Clubs',
  RESEARCH = 'Research',
  WORK_EXPERIENCE = 'Work Experience',
  COMMUNITY_SERVICE = 'Community Service',
  MUSIC_ARTS = 'Music/Arts',
  ENTREPRENEURSHIP = 'Entrepreneurship',
  DEBATE = 'Debate',
  WRITING = 'Writing',
  STEM_COMPETITIONS = 'STEM Competitions',
  ROBOTICS = 'Robotics',
  FILM_MEDIA = 'Film/Media',
  BUSINESS = 'Business',
  FAITH_BASED = 'Faith-Based Activities',
  OUTDOOR_ACTIVITIES = 'Outdoor Activities',
  INTERNATIONAL_EXPERIENCE = 'International Experience',
  HEALTHCARE_ACTIVITIES = 'Healthcare Activities',
  OTHER = 'Other',
}

// ===== SPORTS-SPECIFIC TYPES =====

export type SportsLevel = 'Varsity' | 'Team Captain' | 'All-State' | 'Recruited';
export type SportsAchievement = 'School' | 'Regional' | 'State' | 'National';

export interface SportsDetails {
  level?: SportsLevel;
  achievement?: SportsAchievement;
  sport?: string; // e.g., "Basketball", "Track & Field"
}

// ===== STUDENT GOVERNMENT TYPES =====

export type StudentGovLevel = 'Class Rep' | 'Secretary' | 'VP' | 'President';
export type StudentGovScope = 'Class' | 'Grade' | 'School-wide' | 'District';

export interface StudentGovDetails {
  level?: StudentGovLevel;
  scope?: StudentGovScope;
}

// ===== ACADEMIC CLUBS TYPES =====

export type AcademicClubLevel = 'Member' | 'Officer' | 'President';
export type AcademicClubAchievement = 'School' | 'Regional' | 'State' | 'National';

export interface AcademicClubDetails {
  level?: AcademicClubLevel;
  achievement?: AcademicClubAchievement;
  clubName?: string; // e.g., "Math Olympiad", "Science Bowl"
}

// ===== RESEARCH TYPES =====

export type ResearchDuration = '1 semester' | '1 year' | '2 years' | '3+ years';
export type ResearchAchievement = 'School project' | 'Published' | 'Award winner' | 'National recognition';

export interface ResearchDetails {
  duration?: ResearchDuration;
  achievement?: ResearchAchievement;
  topic?: string;
  mentor?: string;
}

// ===== WORK EXPERIENCE TYPES =====

export type WorkHours = '10 hrs' | '20 hrs' | '30+ hrs';

export interface WorkExperienceDetails {
  hours?: WorkHours;
  position?: string;
  employer?: string;
}

// ===== COMMUNITY SERVICE TYPES =====

export type CommunityServiceRole = 'Volunteer' | 'Organizer' | 'Founder';
export type CommunityServiceHours = '50+ hrs' | '100+ hrs' | '200+ hrs' | '500+ hrs';
export type CommunityServiceImpact = 'Local' | 'Regional' | 'Organization founded';

export interface CommunityServiceDetails {
  role?: CommunityServiceRole;
  hours?: CommunityServiceHours;
  impact?: CommunityServiceImpact;
  organization?: string;
}

// ===== MUSIC/ARTS TYPES =====

export type MusicArtsLevel = 'Participant' | 'Section leader' | 'Principal/Lead';
export type MusicArtsAchievement = 'School' | 'Regional' | 'State' | 'National' | 'Portfolio';

export interface MusicArtsDetails {
  level?: MusicArtsLevel;
  achievement?: MusicArtsAchievement;
  instrument?: string; // For music
  medium?: string; // For arts: "Painting", "Sculpture", etc.
}

// ===== ENTREPRENEURSHIP TYPES =====

export type EntrepreneurshipRole = 'Founder' | 'Co-founder' | 'Key team member';
export type EntrepreneurshipAchievement = 'Revenue generated' | 'Customers/users' | 'Award/Recognition' | 'Investment';

export interface EntrepreneurshipDetails {
  role?: EntrepreneurshipRole;
  achievement?: EntrepreneurshipAchievement;
  businessName?: string;
  description?: string;
}

// ===== DEBATE TYPES =====

export type DebateLevel = 'Member' | 'Captain' | 'State Qualifier' | 'National';

export interface DebateDetails {
  level?: DebateLevel;
  awards?: string[];
}

// ===== CORE ACTIVITY INTERFACE =====

/**
 * Activity
 * Represents a single extracurricular activity
 */
export interface Activity {
  // Identification
  id: string;
  name: string; // Display name of the activity
  category: ActivityCategory;

  // Time commitment
  hoursPerWeek?: number; // Hours spent per week (1-40+)
  weeksPerYear?: number; // Weeks active per year (1-52)
  yearsOfParticipation?: number; // Number of years (1-4)

  // Leadership & Recognition
  hasLeadershipRole: boolean;
  leadershipTitle?: string; // e.g., "President", "Captain", "Founder"
  awardsReceived?: string[]; // List of awards/recognition

  // Impact & Description
  description?: string; // Activity description
  impactNarrative?: string; // Story of impact made
  peopleImpacted?: number; // Estimated number of people affected

  // Category-specific details (union of all detail types)
  details?: SportsDetails | StudentGovDetails | AcademicClubDetails | ResearchDetails | WorkExperienceDetails | CommunityServiceDetails | MusicArtsDetails | EntrepreneurshipDetails | DebateDetails;

  // Metadata
  createdDate: string; // ISO date string
  lastUpdatedDate: string; // ISO date string
}

/**
 * PartialActivity
 * Partial activity for updates
 */
export type PartialActivity = Partial<Omit<Activity, 'id' | 'createdDate'>>;

/**
 * ActivityInput
 * Required fields for creating a new activity
 */
export interface ActivityInput {
  name: string;
  category: ActivityCategory;
  hoursPerWeek?: number;
  weeksPerYear?: number;
  yearsOfParticipation?: number;
  hasLeadershipRole?: boolean;
  leadershipTitle?: string;
  description?: string;
  details?: any;
}

// ===== ACTIVITY STATISTICS =====

/**
 * ActivityStatistics
 * Summary statistics for activities
 */
export interface ActivityStatistics {
  totalActivities: number;
  activitiesWithLeadership: number;
  averageHoursPerWeek: number;
  totalYearsOfInvolvement: number;
  categoriesRepresented: ActivityCategory[];
  categoryBreakdown: Record<ActivityCategory, number>;
  depthScore: number; // 0-100: Deep involvement in few activities
  breadthScore: number; // 0-100: Variety of activities
  overallImpactScore: number; // Combined score
}

/**
 * ActivityQuery Options
 */
export interface ActivityQueryOptions {
  category?: ActivityCategory;
  hasLeadership?: boolean;
  minHoursPerWeek?: number;
  minYearsOfParticipation?: number;
  searchTerm?: string;
}

/**
 * ActivitySortOptions
 */
export type ActivitySortBy = 'name' | 'hours' | 'years' | 'impact' | 'date';
export type ActivitySortOrder = 'asc' | 'desc';

export interface ActivitySortOptions {
  sortBy: ActivitySortBy;
  order: ActivitySortOrder;
}

/**
 * Activity Summary
 * Brief summary for display
 */
export interface ActivitySummary {
  id: string;
  name: string;
  category: ActivityCategory;
  timeCommitment: string; // e.g., "10 hrs/week for 3 years"
  leadership: string; // e.g., "President" or "None"
  impactScore: number;
}

/**
 * Activity Validation Result
 */
export interface ActivityValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Activity Export Data
 */
export interface ActivityExportData {
  activities: Activity[];
  statistics: ActivityStatistics;
  exportDate: string;
  version: string;
}

/**
 * Activity Import Result
 */
export interface ActivityImportResult {
  success: boolean;
  importedCount: number;
  skippedCount: number;
  errors: string[];
}

// ===== IMPACT SCORING TYPES =====

/**
 * Impact Score Breakdown
 * Detailed breakdown of impact scoring
 */
export interface ImpactScoreBreakdown {
  activityId: string;
  activityName: string;

  // Score components
  commitmentScore: number; // Based on hours × weeks × years
  leadershipScore: number; // Based on leadership role
  achievementScore: number; // Based on awards/recognition
  impactScore: number; // Based on people impacted
  categoryMultiplier: number; // Category-specific multiplier

  // Total
  totalScore: number;

  // Context
  explanation: string;
}

/**
 * Depth vs Breadth Analysis
 */
export interface DepthBreadthAnalysis {
  depthScore: number; // 0-100
  breadthScore: number; // 0-100
  depthActivities: Activity[]; // Activities showing deep commitment
  breadthCategories: ActivityCategory[]; // Categories represented
  recommendation: string; // Advice for improvement
  balance: 'depth-heavy' | 'breadth-heavy' | 'balanced';
}
