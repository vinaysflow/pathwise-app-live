/**
 * useVidProactiveEngagement
 *
 * Pure function hook that evaluates 13 trigger rules against the current
 * student context and returns the highest-priority proactive prompt for Vid.
 *
 * No side effects, no service calls. Context data in, prompt or null out.
 */

import { useMemo } from 'react';

// ============================================
// TYPES
// ============================================

export interface ProactiveContext {
  schoolsAdded?: Array<{ name: string; addedAt?: string }>;
  essaysInProgress?: Array<{ school: string; lastEditedAt?: string; wordCount: number }>;
  upcomingDeadlines?: Array<{ school: string; date: string; type: string }>;
  portfolioBalanceScore?: number;
  assessmentCompleted?: boolean;
  stalledGoals?: string[];
  isFirstVisit?: boolean;
  profileUpdated?: boolean;
  newScholarshipMatches?: number;
  currentGrade?: string;
  previousGrade?: string;
  daysSinceLastVisit?: number;
  fafsaDeadlineApproaching?: boolean;
  hasSubmittedApplications?: boolean;
}

export interface ProactivePrompt {
  trigger: string;
  message: string;
  priority: number;
}

// ============================================
// HELPERS
// ============================================

function daysAgo(dateStr: string | undefined): number {
  if (!dateStr) return Infinity;
  const diff = Date.now() - new Date(dateStr).getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

function daysUntil(dateStr: string): number {
  const diff = new Date(dateStr).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

// ============================================
// TRIGGER EVALUATORS (ordered by priority)
// ============================================

type TriggerEvaluator = (ctx: ProactiveContext) => ProactivePrompt | null;

const triggers: TriggerEvaluator[] = [
  // Priority 1: First visit
  (ctx) => {
    if (!ctx.isFirstVisit) return null;
    return {
      trigger: 'first_visit',
      message: "Welcome! I'm Vid, your AI counselor. What's on your mind?",
      priority: 1,
    };
  },

  // Priority 2: Deadline within 7 days
  (ctx) => {
    const urgent = (ctx.upcomingDeadlines ?? []).find((d) => daysUntil(d.date) <= 7 && daysUntil(d.date) >= 0);
    if (!urgent) return null;
    return {
      trigger: 'deadline_soon',
      message: `You have a deadline coming up for ${urgent.school} in ${daysUntil(urgent.date)} days. Want to review your plan?`,
      priority: 2,
    };
  },

  // Priority 3: FAFSA deadline approaching
  (ctx) => {
    if (!ctx.fafsaDeadlineApproaching) return null;
    return {
      trigger: 'fafsa_deadline',
      message: 'FAFSA deadline approaching — need help with your financial aid application?',
      priority: 3,
    };
  },

  // Priority 4: Essay stalled 3+ days
  (ctx) => {
    const stalled = (ctx.essaysInProgress ?? []).find((e) => daysAgo(e.lastEditedAt) >= 3);
    if (!stalled) return null;
    return {
      trigger: 'essay_stalled',
      message: `I noticed your ${stalled.school} essay hasn't been updated in a while. Want to brainstorm together?`,
      priority: 4,
    };
  },

  // Priority 5: Stalled goals
  (ctx) => {
    if (!ctx.stalledGoals?.length) return null;
    return {
      trigger: 'goal_stalled',
      message: `How's progress on "${ctx.stalledGoals[0]}"? Need help getting unstuck?`,
      priority: 5,
    };
  },

  // Priority 6: New school added
  (ctx) => {
    const recent = (ctx.schoolsAdded ?? []).find((s) => daysAgo(s.addedAt) <= 1);
    if (!recent) return null;
    return {
      trigger: 'school_added',
      message: `Want me to analyze how ${recent.name} fits your profile?`,
      priority: 6,
    };
  },

  // Priority 7: Assessment completed
  (ctx) => {
    if (!ctx.assessmentCompleted) return null;
    return {
      trigger: 'assessment_done',
      message: "Great job on the assessment! Let's talk about what it means for your path.",
      priority: 7,
    };
  },

  // Priority 8: Score/profile update
  (ctx) => {
    if (!ctx.profileUpdated) return null;
    return {
      trigger: 'score_update',
      message: 'Your profile changed — want to see how it affects your matches?',
      priority: 8,
    };
  },

  // Priority 9: New scholarship matches
  (ctx) => {
    if (!ctx.newScholarshipMatches || ctx.newScholarshipMatches <= 0) return null;
    return {
      trigger: 'scholarship_match',
      message: `I found ${ctx.newScholarshipMatches} scholarship${ctx.newScholarshipMatches > 1 ? 's' : ''} you might qualify for. Want to explore them?`,
      priority: 9,
    };
  },

  // Priority 10: Portfolio imbalance
  (ctx) => {
    if (ctx.portfolioBalanceScore === undefined || ctx.portfolioBalanceScore >= 50) return null;
    return {
      trigger: 'portfolio_imbalance',
      message: "Your school list is reach-heavy. Want to discuss how to balance it?",
      priority: 10,
    };
  },

  // Priority 11: Grade transition
  (ctx) => {
    if (!ctx.currentGrade || !ctx.previousGrade || ctx.currentGrade === ctx.previousGrade) return null;
    if (ctx.currentGrade === '12th' && ctx.previousGrade === '11th') {
      return {
        trigger: 'grade_transition',
        message: "Senior year! Let's make sure you're on track with applications.",
        priority: 11,
      };
    }
    return {
      trigger: 'grade_transition',
      message: `Welcome to ${ctx.currentGrade} grade! Let's update your plan.`,
      priority: 11,
    };
  },

  // Priority 12: Post-submission
  (ctx) => {
    if (!ctx.hasSubmittedApplications) return null;
    return {
      trigger: 'post_submission',
      message: "Congrats on submitting! Want to discuss what's next?",
      priority: 12,
    };
  },

  // Priority 13: Low engagement (7+ days away)
  (ctx) => {
    if (ctx.daysSinceLastVisit === undefined || ctx.daysSinceLastVisit < 7) return null;
    return {
      trigger: 'low_engagement',
      message: "Hey! It's been a while. Want to catch up on where things stand?",
      priority: 13,
    };
  },
];

// ============================================
// HOOK
// ============================================

export function useVidProactiveEngagement(context: ProactiveContext): ProactivePrompt | null {
  return useMemo(() => {
    for (const evaluate of triggers) {
      const result = evaluate(context);
      if (result) return result;
    }
    return null;
  }, [context]);
}
