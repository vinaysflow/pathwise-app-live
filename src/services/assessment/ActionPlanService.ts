/**
 * ActionPlanService — pure computation service
 *
 * Takes assessment results (MicroAssessmentResult shape) and produces an
 * ActionPlan object suitable for persisting to user_action_plans and
 * rendering in the GuidanceCard dashboard component.
 */

// ── Interfaces ──────────────────────────────────────────────────────────

export interface AssessmentInput {
  grade?: string | number;
  overallScore?: number;
  academicReadiness?: { score?: number; [k: string]: unknown };
  testPrep?: { score?: number; [k: string]: unknown };
  activities?: { score?: number; [k: string]: unknown };
  careerMajor?: { score?: number; [k: string]: unknown };
  strengths?: string[];
  weaknesses?: string[];
  actionPlan?: Array<{
    task?: string;
    category?: string;
    description?: string;
    [k: string]: unknown;
  }>;
}

export interface ActionItem {
  id: string;
  title: string;
  description: string;
  category: 'academic' | 'test_prep' | 'activities' | 'essays' | 'applications';
  urgency: 'this_week' | 'this_month' | 'this_semester';
  completed: boolean;
}

export interface ActionPlan {
  plan_title: string;
  plan_summary: string;
  priority_actions: ActionItem[];
  overall_score: number;
}

// ── Category normalizer ─────────────────────────────────────────────────

const CATEGORY_MAP: Record<string, ActionItem['category']> = {
  academic: 'academic',
  'test-prep': 'test_prep',
  test_prep: 'test_prep',
  activities: 'activities',
  career: 'applications',
  'college-readiness': 'applications',
  essays: 'essays',
  applications: 'applications',
};

function normalizeCategory(raw?: string): ActionItem['category'] {
  if (!raw) return 'academic';
  return CATEGORY_MAP[raw.toLowerCase()] ?? 'academic';
}

// ── Service ─────────────────────────────────────────────────────────────

export class ActionPlanService {
  static generate(assessment: AssessmentInput): ActionPlan {
    const rawGrade = String(assessment.grade ?? '9');
    const grade = parseInt(rawGrade.replace(/th$/i, ''), 10) || 9;

    const overallScore = assessment.overallScore ?? 50;
    const academicScore = assessment.academicReadiness?.score ?? 50;
    const testPrepScore = assessment.testPrep?.score ?? 50;
    const activityScore = assessment.activities?.score ?? 50;

    let seq = 0;
    const nextId = () => `ap_${++seq}`;
    const actions: ActionItem[] = [];

    // 1. Pull up to 3 action items directly from the assessment result
    if (Array.isArray(assessment.actionPlan)) {
      assessment.actionPlan.slice(0, 3).forEach((item) => {
        const title =
          typeof item === 'string'
            ? item
            : (item.task ?? String(item));
        actions.push({
          id: nextId(),
          title,
          description:
            typeof item === 'object' ? (item.description ?? '') : '',
          category: normalizeCategory(
            typeof item === 'object' ? item.category : undefined,
          ),
          urgency: 'this_month',
          completed: false,
        });
      });
    }

    // 2. Grade-specific guidance actions
    if (grade <= 9) {
      if (activityScore < 60) {
        actions.push({
          id: nextId(),
          title: 'Explore 2–3 extracurricular activities',
          description:
            'Try different clubs, sports, or volunteer opportunities this semester.',
          category: 'activities',
          urgency: 'this_semester',
          completed: false,
        });
      }
      if (academicScore < 60) {
        actions.push({
          id: nextId(),
          title: 'Build strong study habits early',
          description:
            'Set up a consistent study schedule and aim for 3.5+ GPA.',
          category: 'academic',
          urgency: 'this_month',
          completed: false,
        });
      }
    }

    if (grade === 10) {
      if (testPrepScore < 60) {
        actions.push({
          id: nextId(),
          title: 'Take a diagnostic SAT/ACT practice test',
          description:
            'Establish a baseline score and create a prep timeline.',
          category: 'test_prep',
          urgency: 'this_month',
          completed: false,
        });
      }
      if (activityScore < 60) {
        actions.push({
          id: nextId(),
          title: 'Seek a leadership role in an existing activity',
          description:
            'Run for an officer position or start a new initiative.',
          category: 'activities',
          urgency: 'this_semester',
          completed: false,
        });
      }
    }

    if (grade >= 11) {
      if (testPrepScore < 70) {
        actions.push({
          id: nextId(),
          title: 'Intensify SAT/ACT preparation',
          description:
            'Dedicate 8–10 hours/week to test prep. Consider a tutor if score gap exceeds 150 points.',
          category: 'test_prep',
          urgency: 'this_week',
          completed: false,
        });
      }
      if (academicScore < 70) {
        actions.push({
          id: nextId(),
          title: 'Prioritize GPA — every point matters senior year',
          description:
            'Colleges see your 11th-grade transcript; finish strong.',
          category: 'academic',
          urgency: 'this_week',
          completed: false,
        });
      }
      actions.push({
        id: nextId(),
        title: 'Begin college essay brainstorming',
        description:
          'Draft 2–3 personal narratives you can refine over summer.',
        category: 'essays',
        urgency: 'this_month',
        completed: false,
      });
    }

    // 3. Weakness-driven actions (fill remaining slots up to 8)
    if (
      Array.isArray(assessment.weaknesses) &&
      assessment.weaknesses.length > 0 &&
      actions.length < 8
    ) {
      assessment.weaknesses.slice(0, 2).forEach((w) => {
        if (actions.length >= 8) return;
        actions.push({
          id: nextId(),
          title: `Address: ${w}`,
          description: 'Focus on this area to improve your overall readiness.',
          category: 'academic',
          urgency: 'this_semester',
          completed: false,
        });
      });
    }

    // 4. Build summary
    let scoreLabel: string;
    if (overallScore >= 80) scoreLabel = 'Excellent';
    else if (overallScore >= 60) scoreLabel = 'Good';
    else if (overallScore >= 40) scoreLabel = 'Fair';
    else scoreLabel = 'Needs Attention';

    const plan_summary = `Your overall readiness score is ${overallScore}/100 (${scoreLabel}). ` +
      `${actions.length} priority actions identified for Grade ${grade}.`;

    const plan_title =
      grade >= 11
        ? 'Your College Application Action Plan'
        : 'Your College Readiness Action Plan';

    return {
      plan_title,
      plan_summary,
      priority_actions: actions,
      overall_score: overallScore,
    };
  }
}
