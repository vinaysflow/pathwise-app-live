/**
 * Synthetic Scenario Types
 *
 * PII policy: all data is fake. No real names, addresses, or student records.
 * Every record must have synthetic: true.
 */

export type FlowFamily =
  | 'counselor'
  | 'essay'
  | 'schoolList'
  | 'deadlines'
  | 'onboarding';

export type OutcomePath = 'happy' | 'unhappy' | 'edge';

export type ProfileDepth = 'quick' | 'detailed';

export type MajorIntent =
  | 'STEM'
  | 'business'
  | 'humanities'
  | 'arts'
  | 'undecided';

export type FinancialBucket =
  | 'low_need'
  | 'medium_need'
  | 'high_need'
  | 'self_funded';

export interface SyntheticScenarioBase {
  id: string;
  synthetic: true;
  flowFamily: FlowFamily;
  outcomePath: OutcomePath;
  version: string;
}

export interface CounselorScenario extends SyntheticScenarioBase {
  flowFamily: 'counselor';
  grade: 9 | 10 | 11 | 12;
  profileDepth: ProfileDepth;
  majorIntent?: MajorIntent;
  financialBucket?: FinancialBucket;
  /** Mock profile override for replay */
  mockProfile?: Record<string, unknown>;
  /** Expected shape assertions */
  expectSchoolPortfolio?: boolean;
  expectGrade?: number;
}

export interface EssayScenario extends SyntheticScenarioBase {
  flowFamily: 'essay';
  profileDepth: ProfileDepth;
  tier: 'free' | 'premium';
  promptType: 'personal_statement' | 'why_us' | 'supplement' | 'common_app' | 'other';
  mockEssayContent?: string;
  mockPrompt?: string;
}

export interface SchoolListScenario extends SyntheticScenarioBase {
  flowFamily: 'schoolList';
  tier: 'free' | 'premium';
  schoolCount: number;
  scenarioVariant: 'add_remove' | 'reorder' | 'empty' | 'full' | 'limit';
}

export interface DeadlinesScenario extends SyntheticScenarioBase {
  flowFamily: 'deadlines';
  channel: 'push' | 'email' | 'in_app';
  preferenceCombo: string;
  scenarioVariant: 'near_deadline' | 'far_deadline' | 'dedupe' | 'multi_school';
}

export interface OnboardingScenario extends SyntheticScenarioBase {
  flowFamily: 'onboarding';
  grade: 9 | 10 | 11 | 12;
  profileDepth: ProfileDepth;
}

export type SyntheticScenario =
  | CounselorScenario
  | EssayScenario
  | SchoolListScenario
  | DeadlinesScenario
  | OnboardingScenario;
