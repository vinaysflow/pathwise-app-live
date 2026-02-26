/**
 * useVidProactiveEngagement
 *
 * Pure function hook that evaluates grade-bucketed trigger rules against the
 * current student context and returns the highest-priority proactive prompt.
 *
 * Grade 9-10-11 triggers are calendar-driven (month-aware).
 * Grade 12 triggers are behavioral/milestone-driven (existing).
 * Universal triggers apply to all grades.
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
  // V3: Grade-aware proactive engagement
  currentMonth?: number;          // 1-12
  currentGradeNumeric?: number;   // 9, 10, 11, 12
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

/** Check if current month is within a range (inclusive, 1-indexed) */
function inMonthRange(currentMonth: number | undefined, start: number, end: number): boolean {
  if (!currentMonth) return false;
  return currentMonth >= start && currentMonth <= end;
}

// ============================================
// TRIGGER EVALUATORS
// ============================================

type TriggerEvaluator = (ctx: ProactiveContext) => ProactivePrompt | null;

// ── Universal triggers (all grades) ──

const universalTriggers: TriggerEvaluator[] = [
  // Priority 1: First visit
  (ctx) => {
    if (!ctx.isFirstVisit) return null;
    return {
      trigger: 'first_visit',
      message: "Welcome! I'm Vid, your AI counselor. What's on your mind?",
      priority: 1,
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

  // Priority 7: Assessment completed (grade-aware message)
  (ctx) => {
    if (!ctx.assessmentCompleted) return null;
    const g = ctx.currentGradeNumeric;
    const message = g && g <= 10
      ? "Great job on the assessment! Let's talk about what it means for your path."
      : g === 11
        ? "Your assessment results are in. Let's use them to sharpen your college strategy."
        : "Great job on the assessment! Let's talk about what it means for your path.";
    return {
      trigger: 'assessment_done',
      message,
      priority: 7,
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

// ── Grade 9 triggers (calendar-driven, exploration-focused) ──

const grade9Triggers: TriggerEvaluator[] = [
  // Sep: Start of year
  (ctx) => {
    if (!inMonthRange(ctx.currentMonth, 9, 9)) return null;
    return {
      trigger: 'ninth_start_of_year',
      message: "New school year! Let's talk about what classes you're taking and what interests you.",
      priority: 3,
    };
  },

  // Nov: Activity check-in
  (ctx) => {
    if (!inMonthRange(ctx.currentMonth, 11, 11)) return null;
    return {
      trigger: 'ninth_activity_check',
      message: "It's been a couple months — have you found any clubs or activities you're excited about?",
      priority: 4,
    };
  },

  // Jan-Feb: Semester reflection
  (ctx) => {
    if (!inMonthRange(ctx.currentMonth, 1, 2)) return null;
    return {
      trigger: 'ninth_semester_reflection',
      message: "First semester is done! What went well, and what would you change?",
      priority: 4,
    };
  },

  // Mar-Apr: Course selection for next year
  (ctx) => {
    if (!inMonthRange(ctx.currentMonth, 3, 4)) return null;
    return {
      trigger: 'ninth_course_selection',
      message: "Course selection for next year is coming up — want to talk about what to take?",
      priority: 3,
    };
  },

  // May: Year-end reflection
  (ctx) => {
    if (!inMonthRange(ctx.currentMonth, 5, 5)) return null;
    return {
      trigger: 'ninth_year_reflection',
      message: "Freshman year is almost done! Let's reflect on what you discovered about yourself.",
      priority: 4,
    };
  },

  // Jun-Jul: Summer planning
  (ctx) => {
    if (!inMonthRange(ctx.currentMonth, 6, 7)) return null;
    return {
      trigger: 'ninth_summer',
      message: "What are you doing this summer? Let's find something that matches your interests.",
      priority: 4,
    };
  },

  // Profile update (reused for underclassmen)
  (ctx) => {
    if (!ctx.profileUpdated) return null;
    return {
      trigger: 'score_update',
      message: "I see you updated your profile — let's talk about what that means for your journey.",
      priority: 8,
    };
  },
];

// ── Grade 10 triggers (calendar + milestone, deepening-focused) ──

const grade10Triggers: TriggerEvaluator[] = [
  // Oct: PSAT awareness
  (ctx) => {
    if (!inMonthRange(ctx.currentMonth, 10, 10)) return null;
    return {
      trigger: 'tenth_psat_prep',
      message: "The PSAT is coming up this month — have you done any practice?",
      priority: 3,
    };
  },

  // Nov: PSAT follow-up
  (ctx) => {
    if (!inMonthRange(ctx.currentMonth, 11, 11)) return null;
    return {
      trigger: 'tenth_psat_results',
      message: "How'd the PSAT go? Want to look at your score report together?",
      priority: 3,
    };
  },

  // Jan: GPA trajectory check
  (ctx) => {
    if (!inMonthRange(ctx.currentMonth, 1, 1)) return null;
    return {
      trigger: 'tenth_gpa_check',
      message: "Let's check your GPA trajectory. Are you on track for where you want to be?",
      priority: 4,
    };
  },

  // Mar-Apr: Leadership and officer positions
  (ctx) => {
    if (!inMonthRange(ctx.currentMonth, 3, 4)) return null;
    return {
      trigger: 'tenth_leadership',
      message: "Leadership elections and club officer positions are coming up — are you running for anything?",
      priority: 4,
    };
  },

  // Apr-May: Summer planning
  (ctx) => {
    if (!inMonthRange(ctx.currentMonth, 4, 5)) return null;
    return {
      trigger: 'tenth_summer_plan',
      message: "Let's plan your summer. What would make you stronger for college?",
      priority: 4,
    };
  },

  // Activity narrowing (non-calendar, milestone-based)
  (ctx) => {
    if (!ctx.profileUpdated) return null;
    return {
      trigger: 'tenth_activity_narrowing',
      message: "Your profile changed — which 2-3 activities do you want to really commit to?",
      priority: 8,
    };
  },

  // Sep: Start of year
  (ctx) => {
    if (!inMonthRange(ctx.currentMonth, 9, 9)) return null;
    return {
      trigger: 'tenth_start_of_year',
      message: "Welcome to sophomore year! Let's set some goals for building your foundation.",
      priority: 6,
    };
  },
];

// ── Grade 11 triggers (month-aware, high urgency, strategic) ──

const grade11Triggers: TriggerEvaluator[] = [
  // Sep: Junior year kickoff
  (ctx) => {
    if (!inMonthRange(ctx.currentMonth, 9, 9)) return null;
    return {
      trigger: 'junior_kickoff',
      message: "Junior year is the most important year for college. Let's set your plan.",
      priority: 2,
    };
  },

  // Oct: PSAT/NMSQT
  (ctx) => {
    if (!inMonthRange(ctx.currentMonth, 10, 10)) return null;
    return {
      trigger: 'psat_nmsqt',
      message: "PSAT/NMSQT is this month. Are you ready?",
      priority: 2,
    };
  },

  // Dec: PSAT results review
  (ctx) => {
    if (!inMonthRange(ctx.currentMonth, 12, 12)) return null;
    return {
      trigger: 'psat_results',
      message: "PSAT results are out. Let's review and build your test prep plan.",
      priority: 3,
    };
  },

  // Jan: Start college list
  (ctx) => {
    if (!inMonthRange(ctx.currentMonth, 1, 1)) return null;
    return {
      trigger: 'college_list_start',
      message: "Time to start building your college list. What matters most to you in a school?",
      priority: 3,
    };
  },

  // Mar: Test registration deadlines
  (ctx) => {
    if (!inMonthRange(ctx.currentMonth, 3, 3)) return null;
    return {
      trigger: 'test_registration',
      message: "SAT/ACT registration deadlines are approaching. When are you testing?",
      priority: 2,
    };
  },

  // Apr: Recommenders
  (ctx) => {
    if (!inMonthRange(ctx.currentMonth, 4, 4)) return null;
    return {
      trigger: 'recommenders',
      message: "Have you thought about who will write your recommendation letters? Now is the time to ask.",
      priority: 3,
    };
  },

  // May: Essay brainstorming
  (ctx) => {
    if (!inMonthRange(ctx.currentMonth, 5, 5)) return null;
    return {
      trigger: 'essay_brainstorm',
      message: "Let's start brainstorming essay topics. What's a story only you can tell?",
      priority: 3,
    };
  },

  // Jun: Summer priorities
  (ctx) => {
    if (!inMonthRange(ctx.currentMonth, 6, 6)) return null;
    return {
      trigger: 'summer_priorities',
      message: "Summer before senior year: campus visits and essay drafts are your two priorities.",
      priority: 3,
    };
  },

  // Profile update (strategic framing)
  (ctx) => {
    if (!ctx.profileUpdated) return null;
    return {
      trigger: 'score_update',
      message: 'Your profile changed — want to see how it affects your college matches?',
      priority: 8,
    };
  },
];

// ── Grade 12 triggers (existing behavioral/milestone triggers) ──

const grade12Triggers: TriggerEvaluator[] = [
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

  // Priority 12: Post-submission
  (ctx) => {
    if (!ctx.hasSubmittedApplications) return null;
    return {
      trigger: 'post_submission',
      message: "Congrats on submitting! Want to discuss what's next?",
      priority: 12,
    };
  },
];

// ── Grade → Trigger set mapping ──

const GRADE_TRIGGERS: Record<number, TriggerEvaluator[]> = {
  9: grade9Triggers,
  10: grade10Triggers,
  11: grade11Triggers,
  12: grade12Triggers,
};

// ============================================
// HOOK
// ============================================

export function useVidProactiveEngagement(context: ProactiveContext): ProactivePrompt | null {
  return useMemo(() => {
    const gradeNum = context.currentGradeNumeric ?? 12;
    const gradeTriggers = GRADE_TRIGGERS[gradeNum] ?? grade12Triggers;
    const allTriggers = [...universalTriggers, ...gradeTriggers];

    // Evaluate all triggers and collect matches
    const matches: ProactivePrompt[] = [];
    for (const evaluate of allTriggers) {
      const result = evaluate(context);
      if (result) matches.push(result);
    }

    // Return the highest-priority match (lowest priority number)
    if (matches.length === 0) return null;
    matches.sort((a, b) => a.priority - b.priority);
    return matches[0];
  }, [context]);
}
