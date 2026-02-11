/**
 * Shared School Type Definitions
 * 
 * SINGLE SOURCE OF TRUTH for School type across all services, pages, and components.
 * 
 * Previously these types lived in src/components/school/types/School.types.ts
 * and were re-exported here. Now this file IS the canonical source, and
 * the component file re-exports from here for backward compatibility.
 */

// ============================================
// Domain Types (moved from components/school/types/School.types.ts)
// ============================================

/**
 * School classification category (match tier)
 */
export interface SchoolClassification {
  /** Display label (e.g., "Reach", "Match", "Safety") */
  label: string;

  /** Emoji or icon */
  icon: string;

  /** Tailwind CSS gradient classes for badge */
  color: string;
}

/**
 * Prediction metadata for admission probability
 */
export interface PredictionData {
  /** Whether prediction is based on real historical data */
  isDataDriven: boolean;

  /** Short insight text explaining the prediction */
  insight?: string;
}

/**
 * Action step for student (can be text or link)
 */
export interface NextStep {
  /** Type of step */
  type: 'text' | 'link';

  /** Display text */
  text: string;

  /** URL (only for link type) */
  url?: string;
}

/**
 * Career outcome data
 */
export interface CareerOutcome {
  /** Median salary after graduation */
  medianSalary?: number;

  /** Median starting salary (legacy field used by matching services) */
  medianStartingSalary?: number;

  /** Employment rate */
  employmentRate?: number;

  /** Top career paths */
  topCareers?: string[];
}

/**
 * Demographics data
 */
export interface Demographics {
  /** Percentage of students receiving Pell Grants */
  pellGrantRecipients?: number;

  /** Percentage of first-generation students */
  firstGeneration?: number;

  /** Geographic diversity */
  geographicDiversity?: number;
}

/**
 * Average net price by family income bracket
 */
export interface NetPriceByIncome {
  /** For families earning $0-30k */
  '0-30k'?: number;

  /** For families earning $30-48k */
  '30-48k'?: number;

  /** For families earning $48-75k */
  '48-75k'?: number;

  /** For families earning $75-110k */
  '75-110k'?: number;

  /** For families earning $110k+ */
  '110k+'?: number;
}

/**
 * Complete school data structure
 */
export interface School {
  // Basic Info
  /** School name */
  name: string;

  /** Location (city, state) */
  location: string;

  /** School type (Public/Private) */
  type?: 'Public' | 'Private';

  /** Geographic region */
  region?: string;

  /** Urban/Suburban/Rural */
  urbanType?: string;

  /** Official website URL */
  website?: string;

  /** Virtual tour URL */
  tour?: string;

  // Admission Stats
  /** Acceptance rate (0-100) */
  acceptanceRate?: number;

  /** Calculated admission probability for this student (0-100) */
  admissionProbability?: number;

  /** GPA 25th percentile */
  gpa25?: number;

  /** GPA 75th percentile */
  gpa75?: number;

  /** SAT 25th percentile */
  sat25?: number;

  /** SAT 75th percentile */
  sat75?: number;

  /** ACT 25th percentile */
  act25?: number;

  /** ACT 75th percentile */
  act75?: number;

  /** Test-optional policy */
  testOptional?: boolean;

  /** Yield rate (percentage of admitted students who enroll) */
  yieldRate?: number;

  // Financial Info
  /** Base tuition (deprecated - use tuitionInState/tuitionOutState) */
  tuition?: number;

  /** In-state tuition */
  tuitionInState?: number;

  /** Out-of-state tuition */
  tuitionOutState?: number;

  /** State code for in-state comparison */
  stateCode?: string;

  /** Total cost of attendance */
  totalCostOfAttendance?: number;

  /** Average net price after aid */
  averageNetPrice?: number;

  /** Net price by income bracket */
  averageNetPriceByIncome?: NetPriceByIncome;

  /** Need-blind admissions policy */
  needBlindAdmissions?: boolean;

  /** Merit aid available */
  meritAidAvailable?: boolean;

  // Academic Info
  /** Overall ranking */
  ranking?: number;

  /** School size (enrollment) */
  size?: number | string;

  /** Academic strengths/programs */
  strengths?: string[];

  /** Program distribution data (legacy JSONB or list) */
  programs?: Record<string, number> | string[] | string | null;

  /** Campus culture description */
  culture?: string[];

  /** Special features */
  features?: string[];

  /** Student-faculty ratio */
  studentFacultyRatio?: string;

  // Outcomes
  /** Four-year graduation rate */
  fourYearGraduationRate?: number;

  /** Six-year graduation rate */
  sixYearGraduationRate?: number;

  /** First-year retention rate */
  retentionRate?: number;

  /** Percentage of students living on campus */
  percentLiveOnCampus?: number;

  /** Career outcomes data */
  careerOutcomes?: CareerOutcome;

  /** Demographics data */
  demographics?: Demographics;

  // Legacy/alternate field names used by scoring services
  /** Acceptance rate percentage (0-100) */
  acceptance_rate?: number;
  gpa_25?: number;
  gpa_75?: number;
  gpa_25th?: number;
  gpa_75th?: number;
  sat_25th?: number;
  sat_75th?: number;
  sat_25th_inferred?: number;
  sat_75th_inferred?: number;
  act_25th?: number;
  act_75th?: number;
  avg_net_price?: number;
  average_net_price_by_income?: NetPriceByIncome;
  tuition_in_state?: number;
  tuition_out_of_state?: number;
  tuition_out_state?: number;

  // Admissions Preferences
  /** Whether demonstrated interest is tracked */
  demonstratedInterestTracked?: boolean;

  /** CDS Section C7: Level of importance of demonstrated interest.
   *  ~25% of schools rate this "important" or higher. */
  demonstratedInterestImportance?: 'very_important' | 'important' | 'considered' | 'not_considered' | 'unknown';
  /** Snake-case alias for V2 scorers */
  demonstrated_interest_importance?: 'very_important' | 'important' | 'considered' | 'not_considered' | 'unknown';

  // Metadata
  /** Data source */
  dataSource?: string;

  /** Last updated date */
  lastUpdated?: string;

  /** Data completeness score (0-100) */
  dataCompleteness?: number;

  // Match Results (added by matching algorithm)
  /** Match classification */
  classification?: SchoolClassification;

  /** Prediction metadata */
  prediction?: PredictionData;

  /** AI-generated explanation */
  smartExplanation?: string;

  /** Personalized reasons why this school is a good fit */
  personalizedReasons?: string[];

  /** Recommended next steps */
  nextSteps?: NextStep[];

  // --- Classification Explainability (added at match time) ---

  /** Human-readable reason for reach/match/safety classification */
  classificationReason?: string;

  /** Deal-breaker issues that forced Reach classification */
  classificationDealBreakers?: string[];

  /** Non-critical warnings about this school */
  classificationWarnings?: string[];

  /** Per-dimension fit scores with reasons and actionable advice */
  dimensionScores?: Array<{
    dimension: string;
    score: number;
    reason: string;
    actionable?: string;
    confidence: string;
  }>;
}

/**
 * Student percentiles relative to school's admitted student body
 */
export interface StudentPercentiles {
  /** GPA percentile (0-100) */
  gpaPercentile: number | null;

  /** SAT percentile (0-100) */
  satPercentile: number | null;

  /** Overall percentile (average of GPA and SAT) */
  overallPercentile: number | null;
}

/**
 * Minimal student data for percentile calculations
 */
export interface StudentData {
  /** Student GPA */
  gpa: number;

  /** Student SAT score */
  satScore: number;
}

/**
 * Form data structure (simplified)
 */
export interface FormData {
  /** Student GPA */
  gpa?: string;

  /** SAT score */
  satScore?: string;

  /** ACT score */
  actScore?: string;

  /** Home state for in-state tuition */
  homeState?: string;

  /** Intended major */
  major?: string;

  /** Intended major (can be array) */
  actualMajor?: string[];

  /** Family income bracket */
  familyIncome?: string;

  /** First generation college student */
  firstGeneration?: boolean;

  /** Demographics */
  demographics?: string;

  /** Extracurricular activities with depth */
  ecDepth?: Array<{ name: string; [key: string]: any }>;
}

/**
 * Smart insights data structure
 */
export interface SmartInsights {
  /** Explanation text */
  explanation: string;

  /** Personalized reasons */
  reasons: string[];

  /** Next steps */
  steps: NextStep[];
}

// Re-export for convenience
export type { School as SchoolType };

// ============================================
// Types unique to this file (were already here)
// ============================================

/**
 * Minimal School type (for classification)
 * 
 * Classification only needs basic admission stats.
 */
export interface MinimalSchool {
  /** School name */
  name: string;
  
  /** Acceptance rate as percentage (0-100) */
  acceptanceRate?: number;
  
  /** 25th percentile GPA */
  gpa25?: number;
  
  /** 75th percentile GPA */
  gpa75?: number;
  
  /** 25th percentile SAT */
  sat25?: number;
  
  /** 75th percentile SAT */
  sat75?: number;
  
  // Shorthand versions (legacy support)
  /** Shorthand for acceptanceRate */
  ar?: number;
  
  /** Shorthand for gpa25 */
  g25?: number;
  
  /** Shorthand for gpa75 */
  g75?: number;
  
  /** Shorthand for sat25 */
  s25?: number;
  
  /** Shorthand for sat75 */
  s75?: number;
}

/**
 * Helper function to normalize School field names
 * 
 * Maps shorthand/legacy field names to canonical names:
 * - ar → acceptanceRate
 * - g25 → gpa25
 * - g75 → gpa75
 * - s25 → sat25
 * - s75 → sat75
 */
export function normalizeSchool(school: any): any {
  if (!school) return {};
  
  const normalized = { ...school };
  
  // Map shorthand to full names
  if (school.ar !== undefined && school.acceptanceRate === undefined) {
    normalized.acceptanceRate = school.ar;
  }
  if (school.g25 !== undefined && school.gpa25 === undefined) {
    normalized.gpa25 = school.g25;
  }
  if (school.g75 !== undefined && school.gpa75 === undefined) {
    normalized.gpa75 = school.g75;
  }
  if (school.s25 !== undefined && school.sat25 === undefined) {
    normalized.sat25 = school.s25;
  }
  if (school.s75 !== undefined && school.sat75 === undefined) {
    normalized.sat75 = school.s75;
  }
  
  return normalized;
}
