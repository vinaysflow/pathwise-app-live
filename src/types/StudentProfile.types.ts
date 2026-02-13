/**
 * Shared Student Profile Type Definitions
 * 
 * SINGLE SOURCE OF TRUTH for StudentProfile across all services.
 * 
 * This type consolidates all StudentProfile definitions from:
 * - matching/types/MatchingAlgorithm.types.ts (comprehensive)
 * - classification/types/Classification.types.ts (minimal)
 * - scholarships/types/Scholarship.types.ts
 * - state/types/State.types.ts
 * 
 * All services should import from this file to ensure consistency.
 */

/**
 * Campus size categories
 */
export type CampusSize = 'small' | 'medium' | 'large';

/**
 * Class size preferences
 */
export type ClassSize = 'small' | 'medium' | 'large';

/**
 * Income bracket ranges used for financial aid calculations
 */
export type IncomeBracket = '0-30k' | '30k-48k' | '48k-75k' | '75k-110k' | '110k+';

/**
 * Student Profile - Comprehensive Type
 * 
 * This is the single source of truth for student profile data.
 * All services should use this type to ensure field name consistency.
 * 
 * Field naming conventions:
 * - Use camelCase
 * - Be explicit (e.g., 'major' not 'intendedMajors')
 * - Use consistent names across all services
 */
export interface StudentProfile {
  // ============================================
  // Academic Information (REQUIRED for matching)
  // ============================================
  
  /** SAT score (400-1600) */
  satScore?: number;
  
  /** ACT score (1-36) - will be converted to SAT equivalent if needed */
  actScore?: number;
  
  /** GPA on 4.0 scale */
  gpa?: number;
  
  /** GPA range (for quick profile) */
  gpa_min?: number;
  gpa_max?: number;
  
  /** SAT range (for quick profile) */
  sat_min?: number;
  sat_max?: number;

  /** GPA range object (for quick profile - alternative format) */
  gpa_range?: { min: number; max: number; display: string } | null;

  /** Test score range object (for quick profile - alternative format) */
  test_score_range?: { min: number | null; max: number | null; display: string } | null;
  
  /** Class rank (optional) */
  classRank?: number | string;
  
  /** Class size (for rank calculations) */
  classSize?: number;

  // ============================================
  // Financial Information
  // ============================================
  
  /** Annual budget for college (can be string like "75k-110k" or number) */
  budget?: string | number;
  
  /** Family income (can be string like "75k-110k" or number) */
  familyIncome?: string | number;
  
  /** Home state for in-state tuition calculations */
  homeState?: string;
  
  /** State (alternative field name - will be mapped to homeState) */
  state?: string;
  
  /** Financial need level */
  financialNeedLevel?: string;
  financial_need_level?: string; // Legacy support

  // ============================================
  // Program/Major Information
  // ============================================
  
  /** Intended major(s) - can be array or single string */
  major?: string | string[];
  
  /** Intended majors (alternative field name - will be mapped to major) */
  intendedMajors?: string | string[];
  intended_majors?: string | string[]; // Legacy support
  
  /** Interests (alternative field name - will be mapped to major) */
  interests?: string | string[];
  
  /** Career path */
  careerPath?: string;
  career_path?: string; // Legacy support
  
  /** Career earnings goal (annual salary target after graduation) */
  careerEarningsGoal?: number;

  // ============================================
  // Campus Preferences
  // ============================================
  
  /** Preferred campus size */
  preferredSize?: CampusSize;
  
  /** School size preference (alternative field name - will be mapped to preferredSize) */
  schoolSizePreference?: CampusSize;
  school_size_preference?: CampusSize; // Legacy support
  
  /** Preferred class size */
  preferredClassSize?: ClassSize;
  
  /** Location preference */
  locationPreference?: 'urban' | 'suburban' | 'rural';
  location_preference?: 'urban' | 'suburban' | 'rural'; // Legacy support

  // ============================================
  // Demographics & Background
  // ============================================
  
  /** First generation college student */
  firstGeneration?: boolean;
  firstGen?: boolean; // Alternative
  first_generation?: boolean; // Legacy support
  
  /** Demographic information */
  demographics?: string;
  
  /** Full name */
  fullName?: string;
  full_name?: string; // Legacy support
  
  /** Grade level */
  grade?: string;
  
  /** Graduation year */
  graduationYear?: number;
  graduation_year?: number; // Legacy support
  
  /** High school name */
  highSchool?: string;
  high_school?: string; // Legacy support

  // ============================================
  // Extracurricular Activities
  // ============================================
  
  /** Extracurricular activities with depth */
  ecDepth?: Array<{ 
    name: string; 
    category?: string;
    level?: string;
    achievement?: string;
    years?: number;
    hours?: string;
    [key: string]: any 
  }>;
  
  /** Extracurricular activities for holistic matching */
  extracurriculars?: Array<{
    name: string;
    category?: string;
    hasLeadershipRole?: boolean;
    leadershipTitle?: string;
    yearsOfParticipation?: number;
    hoursPerWeek?: number;
    weeksPerYear?: number;
    awardsReceived?: string[];
    description?: string;
  }>;
  
  /** Awards */
  awards?: string[];

  // ============================================
  // Application Status
  // ============================================
  
  /** Schools the student is applying to or has applied to */
  selectedSchools?: Array<{
    id: string;
    name: string;
    state?: string;
  }>;
  
  /** Applications in progress */
  applications?: Array<{
    school_id: string;
    school_name: string;
    status: string;
  }>;

  // ============================================
  // Additional Fields (for compatibility)
  // ============================================
  
  /** Profile completeness flag */
  profile_complete?: boolean;
  
  // ============================================
  // Goal-Oriented Planning (NEW)
  // ============================================
  
  /** User's academic goals */
  goals?: import('./GoalTypes').StudentGoal[];
  
  /** Primary goal ID (main focus goal) */
  primaryGoalId?: string;
  
  /** Whether goal setting is complete */
  goalSettingComplete?: boolean;
  
  // ============================================
  // Proxy data for 9th graders (with fallback support)
  // ============================================
  
  /** Middle school grades pattern (for GPA estimation) */
  middleSchoolGrades?: 'mostly-as' | 'mix-ab' | 'mostly-bs' | 'mix-bc' | 'other';
  
  /** Estimated GPA range (for 9th graders without real GPA) */
  estimatedGPARange?: { min: number; max: number; confidence: number };
  
  /** Current courses being taken */
  currentCourses?: string[];
  
  /** Whether student has honors/AP courses */
  hasHonorsAP?: boolean;
  
  /** Practice test score (PSAT, practice SAT/ACT) */
  practiceTestScore?: number;
  
  /** Type of practice test taken */
  practiceTestType?: 'SAT' | 'ACT' | 'PSAT';
  
  /** Any additional fields (for extensibility) */
  [key: string]: any;
}

/**
 * Minimal Student Profile (for classification)
 * 
 * Classification only needs basic academic info.
 * This is a subset of the full StudentProfile.
 */
export type MinimalStudentProfile = Pick<StudentProfile, 'gpa' | 'satScore' | 'actScore'>;

/**
 * Helper function to normalize StudentProfile field names
 * 
 * Maps alternative field names to canonical names:
 * - state → homeState
 * - interests → major
 * - intendedMajors → major
 * - schoolSizePreference → preferredSize
 * - firstGen → firstGeneration
 */
export function normalizeStudentProfile(profile: any): StudentProfile {
  if (!profile) return {};
  
  const normalized: StudentProfile = { ...profile };
  
  // Map state to homeState
  if (profile.state && !profile.homeState) {
    normalized.homeState = profile.state;
  }
  
  // Map interests/intendedMajors to major
  if (profile.interests && !profile.major) {
    normalized.major = profile.interests;
  }
  if (profile.intendedMajors && !profile.major) {
    normalized.major = profile.intendedMajors;
  }
  if (profile.intended_majors && !profile.major) {
    normalized.major = profile.intended_majors;
  }
  
  // Map schoolSizePreference to preferredSize
  if (profile.schoolSizePreference && !profile.preferredSize) {
    normalized.preferredSize = profile.schoolSizePreference;
  }
  if (profile.school_size_preference && !profile.preferredSize) {
    normalized.preferredSize = profile.school_size_preference;
  }
  
  // Map firstGen to firstGeneration
  if (profile.firstGen !== undefined && profile.firstGeneration === undefined) {
    normalized.firstGeneration = profile.firstGen;
  }
  if (profile.first_generation !== undefined && profile.firstGeneration === undefined) {
    normalized.firstGeneration = profile.first_generation;
  }
  
  // Map full_name to fullName
  if (profile.full_name && !profile.fullName) {
    normalized.fullName = profile.full_name;
  }
  
  // Map graduation_year to graduationYear
  if (profile.graduation_year && !profile.graduationYear) {
    normalized.graduationYear = profile.graduation_year;
  }
  
  // Map high_school to highSchool
  if (profile.high_school && !profile.highSchool) {
    normalized.highSchool = profile.high_school;
  }
  
  // Map family_income to familyIncome
  if (profile.family_income !== undefined && normalized.familyIncome === undefined) {
    normalized.familyIncome = profile.family_income;
  }

  // Map location_preference to locationPreference
  if (profile.location_preference && !profile.locationPreference) {
    normalized.locationPreference = profile.location_preference;
  }

  // Map financial_need_level to financialNeedLevel
  if (profile.financial_need_level && !profile.financialNeedLevel) {
    normalized.financialNeedLevel = profile.financial_need_level;
  }

  // Handle gpa_range and test_score_range objects (from QuickProfilePage)
  if (profile.gpa_range && typeof profile.gpa_range === 'object') {
    // Extract min/max from range object and set individual fields
    if (!normalized.gpa_min && profile.gpa_range.min != null) {
      normalized.gpa_min = profile.gpa_range.min;
    }
    if (!normalized.gpa_max && profile.gpa_range.max != null) {
      normalized.gpa_max = profile.gpa_range.max;
    }
    if (!normalized.gpa) {
      // Calculate midpoint for main gpa field
      // Use != null (loose) so both null and undefined are caught —
      // prevents (null + null) / 2 = 0 for "No GPA yet" students.
      const { min, max } = profile.gpa_range;
      if (min != null && max != null) {
        normalized.gpa = (min + max) / 2;
      }
    }
  }

  if (profile.test_score_range && typeof profile.test_score_range === 'object') {
    // Extract min/max from range object and set individual fields
    if (!normalized.sat_min && profile.test_score_range.min !== undefined && profile.test_score_range.min !== null) {
      normalized.sat_min = profile.test_score_range.min;
    }
    if (!normalized.sat_max && profile.test_score_range.max !== undefined && profile.test_score_range.max !== null) {
      normalized.sat_max = profile.test_score_range.max;
    }
    if (!normalized.satScore) {
      // Calculate midpoint for main satScore field
      const { min, max } = profile.test_score_range;
      if (min !== undefined && min !== null && max !== undefined && max !== null) {
        normalized.satScore = (min + max) / 2;
      }
    }
  }

  return normalized;
}
