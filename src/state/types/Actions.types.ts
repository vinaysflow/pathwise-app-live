/**
 * Action Types
 *
 * Type-safe action definitions for state updates.
 * All state changes go through these actions.
 */

import type {
  School,
  MatchScores,
  ClassificationCategory,
  User,
  UserRole,
  AppStep,
  ScholarshipMatch,
  EssayAnalysis,
  ApplicationResult,
  ToastNotification,
} from './State.types';
import type { StudentProfile } from '../../types/StudentProfile.types';

// ===== STUDENT ACTIONS =====

export type StudentAction =
  | { type: 'student/setProfile'; payload: StudentProfile }
  | { type: 'student/updateField'; payload: { field: keyof StudentProfile; value: any } }
  | { type: 'student/clearProfile' }
  | { type: 'student/setProfileStep'; payload: number }
  | { type: 'student/setValidationError'; payload: { field: string; error: string } }
  | { type: 'student/clearValidationErrors' }
  | { type: 'student/setComplete'; payload: boolean };

// ===== SCHOOLS ACTIONS =====

export type SchoolsAction =
  | { type: 'schools/setAllSchools'; payload: School[] }
  | { type: 'schools/setMatchedSchools'; payload: { preferred: School[]; match: School[]; reach: School[]; safety: School[] } }
  | { type: 'schools/setSelectedSchool'; payload: School | null }
  | { type: 'schools/setSchoolSearch'; payload: string }
  | { type: 'schools/setFilteredSchools'; payload: School[] }
  | { type: 'schools/setMatchScore'; payload: { schoolId: string; scores: MatchScores } }
  | { type: 'schools/setClassification'; payload: { schoolId: string; classification: ClassificationCategory } }
  | { type: 'schools/toggleShowMore'; payload: 'preferred' | 'match' | 'reach' | 'safety' }
  | { type: 'schools/setLoading'; payload: boolean }
  | { type: 'schools/setError'; payload: string | null }
  | { type: 'schools/clearMatches' };

// ===== USER ACTIONS =====

export type UserAction =
  | { type: 'user/setAuthenticated'; payload: boolean }
  | { type: 'user/setCurrentUser'; payload: User | null }
  | { type: 'user/setUserRole'; payload: UserRole }
  | { type: 'user/setShowAuthModal'; payload: boolean }
  | { type: 'user/setAuthMode'; payload: 'signup' | 'login' }
  | { type: 'user/setAuthPromptShown'; payload: boolean }
  | { type: 'user/logout' }
  | { type: 'user/updateActivity' };

// ===== FLOW ACTIONS =====

export type FlowAction =
  | { type: 'flow/setCurrentStep'; payload: AppStep }
  | { type: 'flow/goBack' }
  | { type: 'flow/setHasSeenResults'; payload: boolean }
  | { type: 'flow/setIsFirstAppAdd'; payload: boolean }
  | { type: 'flow/setShowTutorial'; payload: boolean }
  | { type: 'flow/setTutorialStep'; payload: number }
  | { type: 'flow/nextTutorialStep' }
  | { type: 'flow/prevTutorialStep' }
  | { type: 'flow/resetFlow' };

// ===== DATA ACTIONS =====

export type DataAction =
  | { type: 'data/setScholarships'; payload: ScholarshipMatch[] }
  | { type: 'data/toggleShowMoreScholarships' }
  | { type: 'data/setEssayAnalysis'; payload: EssayAnalysis | null }
  | { type: 'data/addApplicationResult'; payload: ApplicationResult }
  | { type: 'data/updateApplicationResult'; payload: { id: string; updates: Partial<ApplicationResult> } }
  | { type: 'data/removeApplicationResult'; payload: string }
  | { type: 'data/setLoadingScholarships'; payload: boolean }
  | { type: 'data/setLoadingEssays'; payload: boolean }
  | { type: 'data/setLoadingResults'; payload: boolean };

// ===== GLOBAL UI ACTIONS =====

export type GlobalUIAction =
  | { type: 'ui/setLoading'; payload: boolean }
  | { type: 'ui/setInitializing'; payload: boolean }
  | { type: 'ui/showToast'; payload: { message: string; type: ToastNotification['type']; duration?: number } }
  | { type: 'ui/hideToast' }
  | { type: 'ui/setShowDashboard'; payload: boolean }
  | { type: 'ui/setShowDashboardPanel'; payload: boolean }
  | { type: 'ui/setDashboardPanelJustOpened'; payload: boolean }
  | { type: 'ui/setShowDashboardTooltip'; payload: boolean }
  | { type: 'ui/setShowResultsTracker'; payload: boolean }
  | { type: 'ui/setShowBetaSignup'; payload: boolean }
  | { type: 'ui/setTooltip5Schools'; payload: boolean };

// ===== ROOT ACTION TYPE =====

/**
 * Union of all action types
 */
export type StateAction =
  | StudentAction
  | SchoolsAction
  | UserAction
  | FlowAction
  | DataAction
  | GlobalUIAction;

// ===== ACTION CREATORS =====

/**
 * Type-safe action creator helper
 */
export type ActionCreator<T extends StateAction> = T;

/**
 * Dispatch function type
 */
export type StateDispatch = (action: StateAction) => void;
