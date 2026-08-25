/**
 * Counselor Contract Types
 *
 * Shared type definitions for the Vidya counselor integration.
 * These types define the shape of data PathWiz sends to Vidya
 * when starting a counselor session.
 *
 * CONTRACT: These types must match the Zod schema in Vidya's
 * tutor.ts route (StartSessionSchema → clientContext).
 *
 * Variant: COLLEGE_US (PathWiz sends CounselorClientContext)
 */

// ============================================
// CLIENT CONTEXT (sent to Vidya per request)
// ============================================

/** Full context assembled by PathWiz and sent to Vidya */
export interface CounselorClientContext {
  studentContext: StudentContext;
  applicationState?: ApplicationState;
  behavioralSignals?: BehavioralSignals;
  schoolPortfolio?: SchoolPortfolioContext;

  // ── Enriched Context (V2 — all optional, existing callers unaffected) ──
  explorationContext?: ExplorationContext;
  matchingIntelligence?: MatchingIntelligence;
  /** Retrieval adapter enrichment (pgvector/snippets); optional, ignored if empty */
  retrievalSignals?: {
    schoolIds?: string[];
    promptIds?: string[];
    snippets?: Array<{ text: string; score: number }>;
  };
  goalProgress?: GoalProgress;
  scholarshipContext?: ScholarshipContext;
  narrativeContext?: NarrativeContext;
  graphSummary?: IdentityGraphSummary;
  microAssessment?: MicroAssessmentSummary;

  // ── Grade-Aware Context (V3 — underclassman support) ──
  underclassmanContext?: UnderclassmanContext;
  counselingPreferences?: CounselingPreferences;
  counselingStage?: string;
  /** Reverse-engineered snapshot for underclassmen (9-11): goals, gaps, next actions */
  reverseEngineeringSnapshot?: ReverseEngineeringSnapshot;

  // ── Profile evolution (Workstream 4) ──
  /** ISO timestamp of last profile update */
  profileUpdatedAt?: string;
  /** Summary of recent changes (when available) */
  profileDiffSummary?: string;
  /** Context freshness for stale-context safeguards */
  contextFreshness?: ContextFreshness;
}

/** Reverse-engineered snapshot: primary goal, gaps, next actions, risk flags */
export interface ReverseEngineeringSnapshot {
  primaryGoal?: string;
  topGaps: string[];
  nextActions: Array<{ action: string; timeWindow: string; whyItMatters: string }>;
  riskFlags: string[];
  confidence: 'high' | 'medium' | 'low';
}

/** Stale-context metadata — Vidya uses this to ask clarifying question when stale */
export interface ContextFreshness {
  lastProfileUpdateAt: string;
  ageHours: number;
  isStale: boolean;
  staleThresholdHours: number;
}

/** Student profile information */
export interface StudentContext {
  /** Student's grade level (6-12) */
  grade: 6 | 7 | 8 | 9 | 10 | 11 | 12;
  /** Human-readable grade level */
  gradeLevel: 'middle_school' | 'freshman' | 'sophomore' | 'junior' | 'senior';
  /** GPA range [min, max] or null if unknown */
  gpaRange: [number, number] | null;
  /** Test score ranges or null if not taken */
  testScoreRange: {
    sat?: [number, number];
    act?: [number, number];
  } | null;
  /** Which test the student is taking */
  testType: 'SAT' | 'ACT' | 'Neither' | null;
  /** US state of residence */
  state: string | null;
  /** Country of residency */
  residencyCountry: string;
  /** Areas of academic interest */
  majorInterests: string[];
  /** Annual budget for college or null */
  budget: number | null;
  /** Whether the student is first-generation college */
  firstGeneration: boolean;
  /** Whether the student is an international applicant */
  internationalStatus: boolean;
  /** Education system (e.g., "US", "IB", "A-Level") */
  educationSystem: string | null;
  /** Whether the student has a disability */
  disabilityStatus: boolean;
  /** Whether an IEP is currently active */
  iepActive: boolean;
  /** List of accommodations or null */
  accommodations: string[] | null;
}

/** Current state of the student's applications */
export interface ApplicationState {
  /** Total number of schools on the list */
  totalApplications: number;
  /** Number of applications submitted */
  submittedCount: number;
  /** Number of reach schools */
  reachCount: number;
  /** Number of match schools */
  matchCount: number;
  /** Number of safety schools */
  safetyCount: number;
  /** Portfolio balance score (0-100) */
  portfolioBalanceScore: number;
  /** Upcoming deadlines (nearest first) */
  upcomingDeadlines: Array<{
    school: string;
    date: string;
    type: string;
  }>;
  /** Essays currently being worked on */
  essaysInProgress: Array<{
    school: string;
    prompt: string;
    wordCount: number;
  }>;
}

/** Behavioral signals from user activity */
export interface BehavioralSignals {
  /** ISO timestamp of last activity */
  lastActiveAt: string;
  /** Engagement level derived from activity patterns */
  engagementLevel: 'high' | 'medium' | 'low';
  /** Days since the student last edited an essay, or null */
  daysSinceLastEssayEdit: number | null;
}

// ============================================
// ODEE CAREER CONTEXT (for reference)
// ============================================

/**
 * Career context shape for ODEE (variant: CAREER_INDIA).
 * Defined here for reference — ODEE implements their own assembler.
 * These fields map to the ODEE ERD tables.
 */
export interface CareerContext {
  /** Career exploration stage */
  bucket: 'AWARENESS' | 'EXPLORATION' | 'NARROWING' | 'COMMITMENT';
  /** Primary career goal */
  careerGoal: string | null;
  /** RIASEC personality profile */
  riasecProfile: Record<string, number> | null;
  /** Stream hint (Science, Commerce, Arts) */
  streamHint: string | null;
  /** Gap analysis: skills vs requirements */
  gapAnalysis: {
    strengths?: string[];
    gaps?: string[];
    recommendations?: string[];
  } | null;
  /** Evidence summary from exploration activities */
  evidenceSummary: string | null;
  /** Recent active mode events */
  activeModeEvents: any[];
  /** Number of careers explored */
  careersExploredCount: number;
  /** Family context and expectations */
  familyContext: Record<string, any> | null;
}

// ============================================
// ENRICHED CONTEXT TYPES (V2)
// ============================================

/** Assessment results + exploration profile for underclassmen (9-10) */
export interface ExplorationContext {
  assessmentCompleted: boolean;
  riasecScores?: Record<string, number>;
  topInterests: string[];
  explorationProfile?: {
    strengthAreas: string[];
    growthAreas: string[];
    suggestedActivities: string[];
  };
}

/** Fit scores and explanations for schools on the student's list */
export interface MatchingIntelligence {
  topSchools: Array<{
    schoolName: string;
    schoolId: string;
    classification: 'reach' | 'match' | 'safety';
    fitScore: number;
    dimensions: Record<string, number>;
    dealBreakers: string[];
    explanation: string;
    medianEarnings10yr?: number;
  }>;
  portfolioBalanceScore: number;
  portfolioGrade: string;
}

/** Canonical portfolio view derived from user-added schools */
export interface SchoolPortfolioContext {
  tierApplied: 'free' | 'premium';
  totalSchools: number;
  detailedLimit: number;
  detailedSchools: Array<{
    schoolName: string;
    schoolId: string;
    classification: 'reach' | 'match' | 'safety';
    status: string;
    deadline?: string;
    deadlineType?: string;
    fitScore?: number;
    dimensions?: Record<string, number>;
    dealBreakers?: string[];
    explanation?: string;
    medianEarnings10yr?: number;
  }>;
  compressedRemainder?: {
    schoolCount: number;
    byClassification: {
      reach: number;
      match: number;
      safety: number;
    };
    byStatus: Record<string, number>;
    nearestDeadline?: {
      school: string;
      date: string;
      type: string;
    };
  };
}

/** Goals and gap analysis from the GoalService */
export interface GoalProgress {
  activeGoals: Array<{
    id: string;
    title: string;
    category: string;
    progress: number;
    nextAction: string;
    dueDate?: string;
  }>;
  completedGoalCount: number;
  stalledGoals: string[];
  overallProgress: number;
}

/** Matched scholarships and financial context */
export interface ScholarshipContext {
  matchedCount: number;
  totalPotentialAid: number;
  nearestDeadline?: string;
  topMatches: Array<{
    name: string;
    amount: number;
    deadline: string;
    matchScore: number;
  }>;
}

/** Positioning statement and narrative themes */
export interface NarrativeContext {
  positioningStatement?: string;
  themes: string[];
  interviewResponses?: Record<string, string>;
  gradeWhenCreated?: number;
}

/** Identity Graph V0 summary (behavioral profile) */
export interface IdentityGraphSummary {
  engagementScore: number;
  lastCounselorAt?: string;
  topicsDiscussed: string[];
  procrastinationSignals: string[];
  nudgePreference: 'gentle' | 'direct' | 'accountability';
  interactionCount: number;
}

/** Interaction signals returned by Vidya after each session */
export interface InteractionSignals {
  engagementQuality: 'high' | 'medium' | 'low';
  topicsCovered: string[];
  behavioralObservations: string[];
  messageCount: number;
}

/** Profile update suggestion returned by Vidya V2 analysis */
export interface ProfileUpdateSuggestion {
  fieldKey: string;
  currentValue: unknown;
  suggestedValue: unknown;
  confidence: number;
}

// ============================================
// GRADE-AWARE CONTEXT TYPES (V3)
// ============================================

/** Underclassman-specific context for grades 6-10 */
export interface UnderclassmanContext {
  // Grades 6-8 fields
  middleSchoolContext?: {
    studyHabits?: string[];
    interests?: string[];
    activitySampling?: string[];
  };
  // Grade 9 fields
  courseRigor?: { currentHonorsAP: number; availableNext: string[] };
  activityBreadth?: { count: number; categories: string[] };
  // Grade 10 fields
  psatStatus?: 'not-taken' | 'registered' | 'completed';
  psatScore?: number;
  activityDepth?: { activities: string[]; leadershipRoles: number };
  collegePreferences?: { size?: string; location?: string; vibe?: string };
}

/** Microassessment summary (schema-only; data may arrive later) */
export interface MicroAssessmentSummary {
  grade: 6 | 7 | 8 | 9 | 10 | 11 | 12;
  overallScore?: number;
  strengths?: string[];
  weaknesses?: string[];
  academicReadiness?: { score?: number; recommendations?: string[] };
  testPrep?: { score?: number; recommendations?: string[] };
  activities?: { score?: number; recommendations?: string[] };
  careerMajor?: { score?: number; recommendations?: string[] };
  collegeReadiness?: { score?: number; recommendations?: string[] };
}

/** Counseling tone and framing preferences derived from gradeMessaging */
export interface CounselingPreferences {
  tone: 'encouraging' | 'realistic-optimistic' | 'strategic';
  showAlternatives: boolean;
  emphasizeTimeline: boolean;
  yearsRemaining: number;
}

// ============================================
// SESSION REQUEST / RESPONSE TYPES
// ============================================

/** Request body for starting a counselor session */
export interface CounselorSessionStartRequest {
  subject: 'COUNSELING';
  language: 'EN';
  problemText: string;
  clientContext: CounselorClientContext;
  clientUserId: string;
  variant: 'COLLEGE_US';
}

/** Response from starting a counselor session */
export interface CounselorSessionStartResponse {
  success: boolean;
  session: {
    id: string;
    subject: string;
    language: string;
  };
  messages: Array<{
    id: string;
    role: 'user' | 'assistant';
    content: string;
    metadata?: CounselorMessageMetadata;
    timestamp: string;
  }>;
}

/** Response from sending a counselor message */
export interface CounselorSendMessageResponse {
  success: boolean;
  message: {
    id: string;
    role: 'assistant';
    content: string;
    language: string;
    metadata?: CounselorMessageMetadata;
    timestamp: string;
  };
}

/** Metadata on counselor assistant messages */
export interface CounselorMessageMetadata {
  questionType?: string;
  hintLevel?: number;
  counselorIntent?: string;
  counselorUrgency?: string;
  counselorSuggestedFocus?: string;
  interactionSignals?: InteractionSignals;
  profileUpdateSuggestion?: ProfileUpdateSuggestion;
}

// ============================================
// MOCK DATA (for local development)
// ============================================

/**
 * Returns a mock CounselorClientContext for local development.
 * Use when VITE_USE_MOCK_COUNSELOR_CONTEXT=true.
 */
export function getMockCounselorContext(): CounselorClientContext {
  return {
    studentContext: {
      grade: 11,
      gradeLevel: 'junior',
      gpaRange: [3.5, 4.0],
      testScoreRange: { sat: [1350, 1450] },
      testType: 'SAT',
      state: 'California',
      residencyCountry: 'US',
      majorInterests: ['Computer Science', 'Data Science'],
      budget: 50000,
      firstGeneration: false,
      internationalStatus: false,
      educationSystem: 'US',
      disabilityStatus: false,
      iepActive: false,
      accommodations: null,
    },
    applicationState: {
      totalApplications: 8,
      submittedCount: 0,
      reachCount: 3,
      matchCount: 3,
      safetyCount: 2,
      portfolioBalanceScore: 72,
      upcomingDeadlines: [
        { school: 'Stanford University', date: '2026-01-02', type: 'Regular Decision' },
        { school: 'UC Berkeley', date: '2025-11-30', type: 'Regular Decision' },
      ],
      essaysInProgress: [
        { school: 'Common App', prompt: 'Personal Statement', wordCount: 320 },
        { school: 'Stanford', prompt: 'What matters to you?', wordCount: 0 },
      ],
    },
    behavioralSignals: {
      lastActiveAt: new Date().toISOString(),
      engagementLevel: 'medium',
      daysSinceLastEssayEdit: 3,
    },
  };
}
