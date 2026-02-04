/**
 * SchoolCard Types
 *
 * TypeScript type definitions for SchoolCard component
 */

export type SchoolClassification = 'safety' | 'match' | 'reach';

export interface ClassificationBadge {
  label: string;
  icon: string;
  color: string;
}

export interface SchoolPrediction {
  isDataDriven: boolean;
  insight?: string;
}

export interface NextStep {
  type?: 'link';
  text: string;
  url?: string;
}

export interface School {
  // Basic Info
  name: string;
  location: string;
  stateCode?: string;
  type?: 'Public' | 'Private';

  // Classification
  classification?: ClassificationBadge;

  // Academic Data
  admissionProbability?: number;
  acceptanceRate?: number;
  ar?: number; // Alternative name for acceptanceRate
  gpa25?: number;
  gpa75?: number;
  sat25?: number;
  sat75?: number;

  // Financial
  tuitionInState?: number;
  tuitionOutState?: number;

  // Predictions
  prediction?: SchoolPrediction;

  // Smart Analysis
  smartExplanation?: string;
  personalizedReasons?: string[];
  nextSteps?: NextStep[];
}

export interface StudentData {
  homeState?: string;
  gpa?: string | number;
  satScore?: string | number;
  actScore?: string | number;
  major?: string;
}

export interface Percentiles {
  gpaPercentile?: number;
  satPercentile?: number;
  overallPercentile?: number;
}

export interface SchoolCardProps {
  /** School data to display */
  school: School;

  /** Student data for comparisons */
  studentData: StudentData;

  /** Optional: Get scholarship count for this school */
  getScholarshipsCount?: (schoolName: string, studentData: StudentData) => number;

  /** Optional: Compute percentiles for student at this school */
  computePercentiles?: (student: { gpa: number; satScore: number }, school: School) => Percentiles;

  /** Optional: Called when card is clicked */
  onCardClick?: (school: School) => void;

  /** Optional: Called when "Add to Applications" is clicked */
  onAddToApplications?: (school: School, insights: any) => void;

  /** Optional: Generate insights for the modal */
  generateInsights?: (school: School, major: string) => any;

  /** Optional: First card gets special class for onboarding */
  isFirst?: boolean;

  /** Optional: Student major for earnings lookup */
  studentMajor?: string;

  /** Optional: Prefetched earnings data */
  prefetchedEarnings?: {
    medianEarnings1yr?: number;
    medianEarnings4yr?: number;
    medianEarnings5yr?: number;
    isLoading?: boolean;
  } | null;
}

/**
 * Classification badge configurations
 */
export const CLASSIFICATION_BADGES: Record<SchoolClassification, ClassificationBadge> = {
  safety: {
    label: 'Safety',
    icon: '🛡️',
    color: 'from-green-500 to-emerald-600'
  },
  match: {
    label: 'Match',
    icon: '🎯',
    color: 'from-blue-500 to-indigo-600'
  },
  reach: {
    label: 'Reach',
    icon: '🚀',
    color: 'from-purple-500 to-pink-600'
  }
};
