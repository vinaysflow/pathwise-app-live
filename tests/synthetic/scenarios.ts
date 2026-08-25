/**
 * Synthetic User-Flow Scenarios
 *
 * Minimum 94 scenarios per plan. All data is fake (synthetic: true).
 * Deterministic: fixed seeds, no real PII.
 */

import type {
  CounselorScenario,
  EssayScenario,
  SchoolListScenario,
  DeadlinesScenario,
  OnboardingScenario,
  SyntheticScenario,
} from './types';

function counselorId(g: number, path: string, i: number): string {
  return `counselor-g${g}-${path}-${i}`;
}
function essayId(i: number): string {
  return `essay-${i}`;
}
function schoolListId(i: number): string {
  return `schoollist-${i}`;
}
function deadlineId(i: number): string {
  return `deadlines-${i}`;
}
function onboardingId(g: number, depth: string, i: number): string {
  return `onboarding-g${g}-${depth}-${i}`;
}

/** Deterministic fake profile - never real PII */
function mockProfile(grade: number, major?: string, bucket?: string) {
  const budget =
    bucket === 'low_need' ? 15000 : bucket === 'high_need' ? 8000 : 45000;
  return {
    grade,
    major_interests: major ? [major] : ['Undecided'],
    budget,
    first_generation: false,
    international_status: false,
  };
}

const GRADES = [9, 10, 11, 12] as const;
const OUTCOME_PATHS = ['happy', 'unhappy', 'edge'] as const;
const MAJORS = ['STEM', 'business', 'humanities', 'arts', 'undecided'] as const;
const BUCKETS = ['low_need', 'medium_need', 'high_need', 'self_funded'] as const;
const PROFILE_DEPTHS = ['quick', 'detailed'] as const;

const counselorScenarios: CounselorScenario[] = [];
let idx = 0;
for (const grade of GRADES) {
  for (const path of OUTCOME_PATHS) {
    for (let i = 0; i < 4; i++) {
      counselorScenarios.push({
        id: counselorId(grade, path, i),
        synthetic: true,
        flowFamily: 'counselor',
        grade,
        outcomePath: path,
        profileDepth: i % 2 === 0 ? 'quick' : 'detailed',
        majorIntent: MAJORS[i % MAJORS.length],
        financialBucket: BUCKETS[i % BUCKETS.length],
        version: '1.0',
        expectSchoolPortfolio: grade >= 11,
        expectGrade: grade,
      });
      idx++;
    }
  }
}
// 4 grades * 3 paths * 4 = 48 counselor scenarios

const essayScenarios: EssayScenario[] = [];
const PROMPT_TYPES = [
  'personal_statement',
  'why_us',
  'supplement',
  'common_app',
  'other',
] as const;
for (let i = 0; i < 20; i++) {
  essayScenarios.push({
    id: essayId(i + 1),
    synthetic: true,
    flowFamily: 'essay',
    outcomePath: i % 3 === 0 ? 'happy' : i % 3 === 1 ? 'unhappy' : 'edge',
    profileDepth: PROFILE_DEPTHS[i % 2],
    tier: i % 2 === 0 ? 'free' : 'premium',
    promptType: PROMPT_TYPES[i % 5],
    mockEssayContent:
      'This is a deterministic fake essay for testing. It contains enough words to pass validation. No real student data.',
    mockPrompt: 'Why do you want to attend this college?',
    version: '1.0',
  });
}

const schoolListScenarios: SchoolListScenario[] = [
  { id: schoolListId(1), synthetic: true, flowFamily: 'schoolList', outcomePath: 'happy', version: '1.0', tier: 'free', schoolCount: 4, scenarioVariant: 'add_remove' },
  { id: schoolListId(2), synthetic: true, flowFamily: 'schoolList', outcomePath: 'happy', version: '1.0', tier: 'premium', schoolCount: 8, scenarioVariant: 'add_remove' },
  { id: schoolListId(3), synthetic: true, flowFamily: 'schoolList', outcomePath: 'happy', version: '1.0', tier: 'free', schoolCount: 5, scenarioVariant: 'full' },
  { id: schoolListId(4), synthetic: true, flowFamily: 'schoolList', outcomePath: 'unhappy', version: '1.0', tier: 'free', schoolCount: 0, scenarioVariant: 'empty' },
  { id: schoolListId(5), synthetic: true, flowFamily: 'schoolList', outcomePath: 'edge', version: '1.0', tier: 'premium', schoolCount: 12, scenarioVariant: 'limit' },
  { id: schoolListId(6), synthetic: true, flowFamily: 'schoolList', outcomePath: 'happy', version: '1.0', tier: 'free', schoolCount: 3, scenarioVariant: 'reorder' },
  { id: schoolListId(7), synthetic: true, flowFamily: 'schoolList', outcomePath: 'edge', version: '1.0', tier: 'free', schoolCount: 5, scenarioVariant: 'full' },
  { id: schoolListId(8), synthetic: true, flowFamily: 'schoolList', outcomePath: 'unhappy', version: '1.0', tier: 'premium', schoolCount: 1, scenarioVariant: 'empty' },
];

const deadlinesScenarios: DeadlinesScenario[] = [
  { id: deadlineId(1), synthetic: true, flowFamily: 'deadlines', outcomePath: 'happy', version: '1.0', channel: 'push', preferenceCombo: 'all_on', scenarioVariant: 'near_deadline' },
  { id: deadlineId(2), synthetic: true, flowFamily: 'deadlines', outcomePath: 'happy', version: '1.0', channel: 'email', preferenceCombo: 'email_only', scenarioVariant: 'near_deadline' },
  { id: deadlineId(3), synthetic: true, flowFamily: 'deadlines', outcomePath: 'happy', version: '1.0', channel: 'in_app', preferenceCombo: 'in_app_only', scenarioVariant: 'far_deadline' },
  { id: deadlineId(4), synthetic: true, flowFamily: 'deadlines', outcomePath: 'edge', version: '1.0', channel: 'push', preferenceCombo: 'push_email', scenarioVariant: 'dedupe' },
  { id: deadlineId(5), synthetic: true, flowFamily: 'deadlines', outcomePath: 'happy', version: '1.0', channel: 'push', preferenceCombo: 'all_on', scenarioVariant: 'multi_school' },
  { id: deadlineId(6), synthetic: true, flowFamily: 'deadlines', outcomePath: 'unhappy', version: '1.0', channel: 'email', preferenceCombo: 'off', scenarioVariant: 'near_deadline' },
  { id: deadlineId(7), synthetic: true, flowFamily: 'deadlines', outcomePath: 'edge', version: '1.0', channel: 'in_app', preferenceCombo: 'in_app_only', scenarioVariant: 'dedupe' },
  { id: deadlineId(8), synthetic: true, flowFamily: 'deadlines', outcomePath: 'happy', version: '1.0', channel: 'email', preferenceCombo: 'email_push', scenarioVariant: 'multi_school' },
  { id: deadlineId(9), synthetic: true, flowFamily: 'deadlines', outcomePath: 'unhappy', version: '1.0', channel: 'push', preferenceCombo: 'off', scenarioVariant: 'far_deadline' },
  { id: deadlineId(10), synthetic: true, flowFamily: 'deadlines', outcomePath: 'edge', version: '1.0', channel: 'push', preferenceCombo: 'push_only', scenarioVariant: 'multi_school' },
];

const onboardingScenarios: OnboardingScenario[] = [];
for (const grade of GRADES) {
  for (const depth of PROFILE_DEPTHS) {
    onboardingScenarios.push({
      id: onboardingId(grade, depth, 0),
      synthetic: true,
      flowFamily: 'onboarding',
      grade,
      outcomePath: 'happy',
      profileDepth: depth,
      version: '1.0',
    });
  }
}
// 4 grades * 2 depths = 8 onboarding scenarios

export const ALL_SCENARIOS: SyntheticScenario[] = [
  ...counselorScenarios,
  ...essayScenarios,
  ...schoolListScenarios,
  ...deadlinesScenarios,
  ...onboardingScenarios,
];

export const SCENARIO_COUNT = ALL_SCENARIOS.length;

export function getScenariosByFlowFamily(
  flowFamily: SyntheticScenario['flowFamily']
): SyntheticScenario[] {
  return ALL_SCENARIOS.filter((s) => s.flowFamily === flowFamily);
}
