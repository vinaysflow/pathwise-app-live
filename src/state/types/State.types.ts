/**
 * State Types
 *
 * Core type definitions for centralized state management.
 * Consolidates 12 critical useState hooks into typed state slices.
 */

import type { School, MatchScores } from '../../services/matching/types';
import type { ClassificationCategory } from '../../services/classification/types';

// ===== STUDENT PROFILE STATE =====

/**
 * Student profile form data
 * Consolidated from formData useState hook
 */
export interface StudentProfile {
  // Academic Information
  gpa: number | null;
  satScore: number | null;
  actScore: number | null;
  classRank?: string;

  // Location & Demographics
  homeState: string;
  location?: string;

  // Academic Interests
  major: string;
  careerPath: string;

  // Preferences
  campusSize?: 'small' | 'medium' | 'large';
  classSize?: 'small' | 'medium' | 'large';
  locationPreference?: 'urban' | 'suburban' | 'rural';

  // Financial
  budget?: string;
  incomeLevel?: string;
  needFinancialAid?: boolean;

  // Activities (references to ActivityManagement service)
  ecDepth?: Array<{
    name: string;
    category: string;
    level?: string;
    achievement?: string;
    years?: number;
    hours?: string;
  }>;

  // Additional
  intendedMajor?: string;
  firstGen?: boolean;
  athlete?: boolean;
  legacy?: string[];
}

/**
 * Student state slice
 */
export interface StudentState {
  profile: StudentProfile | null;
  isComplete: boolean;
  lastUpdated: string | null;
  profileStep: number; // 1-4 for multi-step form
  validationErrors: Record<string, string>;
}

// ===== SCHOOLS & MATCHING STATE =====

/**
 * Matched schools by category
 */
export interface MatchedSchools {
  preferred: School[];
  match: School[];
  reach: School[];
  safety: School[];
}

/**
 * School match data
 */
export interface SchoolMatch {
  school: School;
  matchScore: number;
  scores: MatchScores;
  classification: ClassificationCategory;
}

/**
 * Schools state slice
 */
export interface SchoolsState {
  // Core data
  allSchools: School[]; // All schools from database (Supabase)
  matchedSchools: MatchedSchools;
  selectedSchool: School | null;

  // Search & Filter
  schoolSearch: string;
  filteredSchools: School[];

  // Computed data
  matchScores: Record<string, MatchScores>;
  classifications: Record<string, ClassificationCategory>;

  // UI state for schools
  showMorePreferred: boolean;
  showMoreMatch: boolean;
  showMoreReach: boolean;
  showMoreSafety: boolean;

  // Loading & errors
  isLoading: boolean;
  error: string | null;
}

// ===== USER & AUTHENTICATION STATE =====

/**
 * User object
 */
export interface User {
  id: string;
  email: string;
  name?: string;
  role: UserRole;
  createdAt: string;
}

/**
 * User role types
 */
export type UserRole = 'student' | 'parent' | 'counselor' | '';

/**
 * User state slice
 */
export interface UserState {
  // Authentication
  isAuthenticated: boolean;
  currentUser: User | null;
  userRole: UserRole;

  // Auth UI
  showAuthModal: boolean;
  authMode: 'signup' | 'login';
  authPromptShown: boolean;

  // Session
  sessionStarted: string | null;
  lastActivity: string | null;
}

// ===== APPLICATION FLOW STATE =====

/**
 * Application step/page navigation
 */
export type AppStep = 'role-selector' | 'profile' | 'results' | 'ai-assistant';

/**
 * Flow state slice
 */
export interface FlowState {
  // Navigation
  currentStep: AppStep;
  previousStep: AppStep | null;

  // Progress
  hasSeenInitialResults: boolean;
  isFirstAppAdd: boolean;

  // Tutorial
  showTutorial: boolean;
  tutorialStep: number;
}

// ===== ADDITIONAL DATA STATE =====

/**
 * Scholarship match data
 */
export interface ScholarshipMatch {
  id: string;
  name: string;
  amount: number;
  deadline: string;
  matchScore: number;
  requirements: string[];
}

/**
 * Essay analysis result
 */
export interface EssayAnalysis {
  id: string;
  topic: string;
  wordCount: number;
  feedback: string;
  score: number;
  suggestions: string[];
  analyzedAt: string;
}

/**
 * Application result tracking
 */
export interface ApplicationResult {
  id: string;
  schoolName: string;
  decision: 'accepted' | 'rejected' | 'waitlisted' | 'deferred' | 'pending';
  decisionDate?: string;
  financialAid?: number;
  notes?: string;
}

/**
 * Data state slice
 * For scholarships, essays, results
 */
export interface DataState {
  // Scholarships
  scholarshipMatches: ScholarshipMatch[];
  showMoreScholarships: boolean;

  // Essays
  essayAnalysis: EssayAnalysis | null;

  // Results
  applicationResults: ApplicationResult[];

  // Loading states
  loadingScholarships: boolean;
  loadingEssays: boolean;
  loadingResults: boolean;
}

// ===== GLOBAL UI STATE =====

/**
 * Toast notification
 */
export interface ToastNotification {
  show: boolean;
  message: string;
  type: 'success' | 'error' | 'info' | 'warning';
  duration?: number;
}

/**
 * Global UI state slice
 */
export interface GlobalUIState {
  // Loading
  loading: boolean;
  initializing: boolean;

  // Notifications
  toast: ToastNotification;

  // Dashboard
  showDashboard: boolean;
  showDashboardPanel: boolean;
  dashboardPanelJustOpened: boolean;
  showDashboardTooltip: boolean;

  // Modals & Panels
  showResultsTracker: boolean;
  showBetaSignup: boolean;

  // Tooltips
  tooltip5Schools: boolean;
}

// ===== ROOT STATE =====

/**
 * Root application state
 * Combines all state slices
 */
export interface RootState {
  student: StudentState;
  schools: SchoolsState;
  user: UserState;
  flow: FlowState;
  data: DataState;
  ui: GlobalUIState;
}

// ===== PARTIAL STATE TYPES =====

/**
 * Partial state for updates
 */
export type PartialStudentState = Partial<StudentState>;
export type PartialSchoolsState = Partial<SchoolsState>;
export type PartialUserState = Partial<UserState>;
export type PartialFlowState = Partial<FlowState>;
export type PartialDataState = Partial<DataState>;
export type PartialGlobalUIState = Partial<GlobalUIState>;

// ===== STATE PERSISTENCE =====

/**
 * Persisted state configuration
 * Which state slices should be saved to localStorage
 */
export interface PersistConfig {
  key: string;
  version: number;
  whitelist: Array<keyof RootState>;
  blacklist: Array<keyof RootState>;
}

/**
 * Serialized state for storage
 */
export interface SerializedState {
  state: Partial<RootState>;
  timestamp: string;
  version: number;
}
