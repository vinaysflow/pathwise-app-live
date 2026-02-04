import type { School } from './School.types';

export interface ValidationResult {
  school: School;
  major: string;
  classification: 'reach' | 'match' | 'safety';
  message: GradeAwareMessage;
  gaps: GapAnalysis;
  alternatives: School[];
  firstAction: ActionItem;
  yearsToImprove?: number;
  actionPlan?: ActionPlan;
  india?: IndiaValidationFactors;
}

export interface GradeAwareMessage {
  headline: string;
  subtext: string;
  tone: 'encouraging' | 'realistic-optimistic' | 'strategic';
  showAlternatives: boolean;
  emphasizeTimeline: boolean;
}

export interface GapAnalysis {
  academic?: {
    currentGpa?: number;
    targetGpa?: number;
    gpaGap?: number;
    currentSat?: number;
    targetSat?: number;
    satGap?: number;
    currentAct?: number;
    targetAct?: number;
    actGap?: number;
  };
  activities?: {
    currentStrength: number;
    targetStrength: number;
    gap: number;
    recommendations: string[];
  };
  overall: {
    readiness: number; // 0-100 percentage
    confidence: 'high' | 'medium' | 'low';
  };
}

export interface ActionItem {
  id: string;
  title: string;
  description: string;
  category: 'academic' | 'testing' | 'activities' | 'essays' | 'applications' | 'financial';
  priority: 'high' | 'medium' | 'low';
  dueDate?: string;
  completed?: boolean;
}

export interface ActionPlan {
  milestones: ActionItem[];
  timeline: {
    start: string;
    end: string;
  };
  weeklyHours?: number;
}

export interface IndiaValidationFactors {
  // Credential conversion
  boardSystem: 'CBSE' | 'ICSE' | 'State Board' | 'IB' | 'IGCSE';
  gpaConversionConfidence: 'high' | 'medium' | 'low';
  convertedGPA: number;
  originalPercentage?: number;

  // English proficiency
  toeflRequired: boolean;
  toeflMinimum: number;
  currentToeflScore: number | null;
  toeflGap: number;
  ieltsAlternative?: {
    minimum: number;
    currentScore: number | null;
    gap: number;
  };

  // Financial readiness
  estimatedTotalCost: number; // 4-year total in USD
  estimatedYearlyCost: number;
  financialAidAvailable: boolean;
  needBlindForInternational: boolean;
  meetsFullNeed: boolean;
  documentsNeeded: string[];
  documentsCompleted: string[];

  // School-specific international factors
  internationalAcceptanceRate: number | null;
  internationalStudentPercent: number | null;
  requiresCredentialEvaluation: boolean;
  acceptedCredentialServices: string[]; // ['WES', 'ECE', etc.]
  internationalFriendlyScore: number; // 1-10

  // Timeline factors
  visaTimelineCompatible: boolean;
  i20ProcessingTime?: string;
  recommendedApplicationRound: 'early' | 'regular' | 'either';

  // Additional requirements
  interviewRequired: boolean;
  interviewFormat?: 'in-person' | 'virtual' | 'alumni';
  additionalEssaysRequired: boolean;
  cssProfileRequired: boolean;
}

export interface GradeMessaging {
  choiceHeadline: string;
  choiceSubtext: string;
  goalDrivenLabel: string;
  goalDrivenDesc: string;
  explorationLabel: string;
  explorationDesc: string;
  validationTone: 'encouraging' | 'realistic-optimistic' | 'strategic';
  showAlternatives: boolean;
  emphasizeTimeline: boolean;
  yearsRemaining: number;
}
