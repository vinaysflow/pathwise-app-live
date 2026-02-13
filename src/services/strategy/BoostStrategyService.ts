/**
 * Boost Strategy Service
 *
 * Generates 3-5 actionable strategies for each school on a student's list
 * to improve their chances. This is what premium consultants provide
 * during "school-specific strategy sessions."
 *
 * Pure function service: static methods, no side effects, no DB writes.
 * Callers construct BoostInput from SchoolFitScore + School data.
 */

// ============================================
// TYPES
// ============================================

export type BoostCategory =
  | 'demonstrated_interest'
  | 'academic'
  | 'essay'
  | 'extracurricular'
  | 'financial';

export interface BoostStrategy {
  strategy: string;
  explanation: string;
  impactEstimate: 'high' | 'medium' | 'low';
  actionItems: string[];
  category: BoostCategory;
}

export type DemonstratedInterestLevel =
  | 'very_important'
  | 'important'
  | 'considered'
  | 'not_considered'
  | 'unknown';

export interface BoostInput {
  grade: number;
  schoolName: string;
  fitScore: number;
  classification: 'reach' | 'match' | 'safety';
  /** Dimension scores keyed by name (academic, financial, culture, outcomes, geographic). Values 0-100. */
  dimensions: Record<string, number>;
  demonstratedInterestImportance: DemonstratedInterestLevel;
  acceptanceRate?: number;
  positioningStatement?: string;
  majorInterests?: string[];
  testType?: string | null;
}

// ============================================
// IMPACT SORT ORDER
// ============================================

const IMPACT_ORDER: Record<string, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

// ============================================
// SERVICE
// ============================================

export class BoostStrategyService {
  /**
   * Main entry: compute 3-5 actionable boost strategies for a school.
   */
  static computeBoostStrategies(input: BoostInput): BoostStrategy[] {
    try {
      const hasDimensions = Object.keys(input.dimensions).length > 0;

      if (!hasDimensions) {
        return BoostStrategyService.getGeneralStrategies(input);
      }

      const candidates: (BoostStrategy | null)[] = [
        BoostStrategyService.getDemonstratedInterestStrategy(input),
        BoostStrategyService.getEarlyDecisionStrategy(input),
        BoostStrategyService.getAcademicStrategy(input),
        BoostStrategyService.getEssayStrategy(input),
        BoostStrategyService.getExtracurricularStrategy(input),
        BoostStrategyService.getFinancialStrategy(input),
      ];

      const strategies = candidates.filter((s): s is BoostStrategy => s !== null);

      // Sort by impact (high first), then cap at 5
      strategies.sort(
        (a, b) => (IMPACT_ORDER[b.impactEstimate] ?? 0) - (IMPACT_ORDER[a.impactEstimate] ?? 0),
      );

      // Ensure at least 3 strategies by padding with general ones
      if (strategies.length < 3) {
        const general = BoostStrategyService.getGeneralStrategies(input);
        for (const g of general) {
          if (strategies.length >= 3) break;
          // Avoid duplicate categories
          if (!strategies.some(s => s.category === g.category)) {
            strategies.push(g);
          }
        }
      }

      return strategies.slice(0, 5);
    } catch {
      // Graceful fallback — never crash
      return BoostStrategyService.getGeneralStrategies(input);
    }
  }

  // ── Private strategy generators ────────────────────────────

  /**
   * Demonstrated Interest: if school values it, suggest visit/contact.
   * Skipped for grades 9-10 (too early for school-specific DI).
   */
  private static getDemonstratedInterestStrategy(input: BoostInput): BoostStrategy | null {
    const { demonstratedInterestImportance, grade, schoolName } = input;

    if (grade <= 10) return null;
    if (
      demonstratedInterestImportance === 'not_considered' ||
      demonstratedInterestImportance === 'unknown'
    ) {
      return null;
    }

    const isHighImportance =
      demonstratedInterestImportance === 'very_important' ||
      demonstratedInterestImportance === 'important';

    const actionItems: string[] = [
      `Sign up for ${schoolName}'s mailing list and open every email`,
      `Attend a virtual or in-person info session for ${schoolName}`,
      `Schedule a campus visit or virtual tour`,
    ];

    if (isHighImportance) {
      actionItems.push(
        `Email the admissions office with a specific question about a program you're interested in`,
        `Connect with a current student or alumnus from ${schoolName}`,
      );
    }

    if (grade === 12) {
      actionItems.push(`Request an alumni interview if ${schoolName} offers them`);
    }

    return {
      strategy: `Show demonstrated interest to ${schoolName}`,
      explanation: `${schoolName} rates demonstrated interest as "${demonstratedInterestImportance.replace('_', ' ')}" in admissions decisions (CDS Section C7). Showing genuine engagement can meaningfully improve your chances.`,
      impactEstimate: isHighImportance ? 'high' : 'medium',
      actionItems,
      category: 'demonstrated_interest',
    };
  }

  /**
   * Early Decision / Early Action: if reach + grade >= 11, suggest ED/EA.
   * Never suggested for grade <= 10.
   */
  private static getEarlyDecisionStrategy(input: BoostInput): BoostStrategy | null {
    const { classification, grade, schoolName, acceptanceRate } = input;

    if (grade <= 10) return null;
    if (classification !== 'reach') return null;

    const actionItems: string[] = [
      `Research ${schoolName}'s Early Decision and Early Action policies`,
      `Compare ED/EA acceptance rates vs Regular Decision`,
      `Discuss binding ED commitment with your family (financial implications)`,
    ];

    if (grade === 12) {
      actionItems.push(
        `Ensure your application is polished before the ED/EA deadline`,
        `Have your counselor submit materials early`,
      );
    } else {
      actionItems.push(
        `Plan your senior year timeline around early application deadlines`,
      );
    }

    let explanation = `Applying Early Decision or Early Action to ${schoolName} can significantly boost admission chances for reach schools.`;
    if (acceptanceRate != null && acceptanceRate > 0) {
      explanation += ` With an overall acceptance rate of ${(acceptanceRate * 100).toFixed(0)}%, ED applicants often see 2-3x higher admission rates.`;
    }

    return {
      strategy: `Consider Early Decision/Early Action for ${schoolName}`,
      explanation,
      impactEstimate: 'high',
      actionItems,
      category: 'demonstrated_interest',
    };
  }

  /**
   * Academic: if academic dimension is weak, suggest GPA/test improvement.
   */
  private static getAcademicStrategy(input: BoostInput): BoostStrategy | null {
    const academicScore = input.dimensions['academic'] ?? null;

    if (academicScore === null) return null;
    if (academicScore >= 75) return null; // Already strong

    const isWeak = academicScore < 50;
    const actionItems: string[] = [];

    if (input.grade <= 10) {
      actionItems.push(
        'Focus on raising your GPA this semester — every grade counts more in early years',
        'Take the most rigorous courses available (Honors, Pre-AP)',
        'Start early test prep to build a strong foundation',
      );
    } else if (input.grade === 11) {
      actionItems.push(
        'Prioritize raising your GPA — junior year grades carry the most weight',
        'Take and retake standardized tests strategically',
        'Enroll in AP/IB courses aligned with your intended major',
      );
    } else {
      actionItems.push(
        'Maintain strong grades in your senior fall semester — colleges see these',
        'Consider retaking SAT/ACT if your score is below the school\'s 25th percentile',
        'Highlight academic growth trajectory in your application',
      );
    }

    return {
      strategy: `Strengthen your academic profile for ${input.schoolName}`,
      explanation: `Your academic fit score for ${input.schoolName} is ${academicScore}/100. ${isWeak ? 'There is a significant gap to close.' : 'Small improvements can move you into a stronger position.'}`,
      impactEstimate: isWeak ? 'high' : 'medium',
      actionItems,
      category: 'academic',
    };
  }

  /**
   * Essay: for match/reach schools + grade >= 11, focus on differentiation.
   * For grades 9-10, suggest journaling.
   */
  private static getEssayStrategy(input: BoostInput): BoostStrategy | null {
    const { classification, grade, schoolName, positioningStatement } = input;

    if (classification === 'safety' && grade >= 11) {
      // Safety schools still benefit from essays, but lower priority
      return {
        strategy: `Write a solid essay for ${schoolName}`,
        explanation: `Even for safety schools, a strong essay can unlock merit scholarships and honors program invitations.`,
        impactEstimate: 'low',
        actionItems: [
          `Tailor your "Why Us?" essay to specific programs at ${schoolName}`,
          'Proofread carefully — demonstrate you care about every school on your list',
        ],
        category: 'essay',
      };
    }

    if (grade <= 10) {
      return {
        strategy: 'Start building your essay foundation',
        explanation:
          'It\'s too early to write application essays, but starting a reflection journal now will give you rich material when the time comes.',
        impactEstimate: 'low',
        actionItems: [
          'Keep a journal of meaningful experiences, challenges, and realizations',
          'Note moments when you felt deeply engaged or proud',
          'Save interesting articles or ideas that resonate with your interests',
        ],
        category: 'essay',
      };
    }

    // Grade 11-12, match or reach
    const actionItems: string[] = [
      `Research ${schoolName}'s specific essay prompts and supplemental questions`,
      `Identify what makes ${schoolName} unique and weave it into your "Why Us?" essay`,
    ];

    if (positioningStatement) {
      actionItems.push(
        'Use your positioning statement as the throughline for all essays',
        `Tailor your narrative to highlight fit with ${schoolName}'s values and programs`,
      );
    } else {
      actionItems.push(
        'Develop a clear positioning statement that connects your activities, interests, and goals',
        'Work with Vid to synthesize your story through conversational interviews',
      );
    }

    if (grade === 12) {
      actionItems.push('Get feedback on drafts from 2-3 trusted readers before submitting');
    }

    return {
      strategy: `Craft a differentiated essay strategy for ${schoolName}`,
      explanation: `For ${classification} schools, your essays are one of the most controllable factors in your application. A compelling, authentic narrative can offset weaker stats.`,
      impactEstimate: 'high',
      actionItems,
      category: 'essay',
    };
  }

  /**
   * Extracurricular: if culture dimension is low, suggest deepening activities.
   */
  private static getExtracurricularStrategy(input: BoostInput): BoostStrategy | null {
    const cultureScore = input.dimensions['culture'] ?? null;

    // Only suggest if culture is weak or unknown
    if (cultureScore !== null && cultureScore >= 70) return null;

    const actionItems: string[] = [];

    if (input.grade <= 10) {
      actionItems.push(
        'Try 2-3 new activities this semester to find what resonates',
        'Focus on depth over breadth — leadership in one activity beats membership in five',
        'Start a passion project that connects your interests',
      );
    } else if (input.grade === 11) {
      actionItems.push(
        'Take on leadership roles in your top 2-3 activities',
        'Start a project or initiative that demonstrates impact',
        'Connect your extracurriculars to your intended major when possible',
      );
    } else {
      actionItems.push(
        'Document the impact of your activities with specific numbers and outcomes',
        'Prioritize your activities list — lead with the most meaningful ones',
        'Get recommenders who can speak to your extracurricular contributions',
      );
    }

    return {
      strategy: 'Deepen your extracurricular impact',
      explanation: cultureScore !== null
        ? `Your culture fit score for ${input.schoolName} is ${cultureScore}/100. Stronger extracurricular engagement can improve this dimension.`
        : `Building a strong extracurricular profile will strengthen your application to ${input.schoolName}.`,
      impactEstimate: 'medium',
      actionItems,
      category: 'extracurricular',
    };
  }

  /**
   * Financial: if financial dimension is low, suggest aid strategies.
   */
  private static getFinancialStrategy(input: BoostInput): BoostStrategy | null {
    const financialScore = input.dimensions['financial'] ?? null;

    if (financialScore === null) return null;
    if (financialScore >= 70) return null; // Financial fit is already good

    const actionItems: string[] = [
      'Complete the FAFSA as early as possible (opens October 1)',
      `Research ${input.schoolName}'s merit scholarship criteria and deadlines`,
      `Check if ${input.schoolName} meets full demonstrated need or offers need-blind admission`,
    ];

    if (input.grade <= 10) {
      actionItems.push(
        'Start researching external scholarships early — many are for underclassmen',
      );
    } else {
      actionItems.push(
        `Use the Net Price Calculator on ${input.schoolName}'s website for an estimate`,
        'Apply to at least 3-5 external scholarships that match your profile',
      );
    }

    return {
      strategy: `Optimize your financial strategy for ${input.schoolName}`,
      explanation: `Your financial fit score for ${input.schoolName} is ${financialScore}/100. Proactive financial planning can make this school more affordable.`,
      impactEstimate: financialScore < 40 ? 'high' : 'medium',
      actionItems,
      category: 'financial',
    };
  }

  /**
   * General fallback strategies when dimension data is missing.
   */
  private static getGeneralStrategies(input: BoostInput): BoostStrategy[] {
    const strategies: BoostStrategy[] = [];

    strategies.push({
      strategy: `Research ${input.schoolName} thoroughly`,
      explanation: 'Understanding the school deeply helps you write better essays, ask better questions, and make a stronger case for admission.',
      impactEstimate: 'medium',
      actionItems: [
        `Read ${input.schoolName}'s mission statement and recent news`,
        'Identify 2-3 specific programs, professors, or opportunities that excite you',
        'Follow the school on social media to stay informed',
      ],
      category: 'demonstrated_interest',
    });

    if (input.grade >= 11) {
      strategies.push({
        strategy: `Prepare strong essays for ${input.schoolName}`,
        explanation: 'Essays are one of the most controllable parts of your application and can make a significant difference.',
        impactEstimate: 'high',
        actionItems: [
          `Research ${input.schoolName}'s essay prompts early`,
          'Draft your "Why Us?" response with specific details',
          'Get feedback from multiple readers',
        ],
        category: 'essay',
      });
    }

    strategies.push({
      strategy: 'Build a balanced extracurricular profile',
      explanation: 'Admissions committees want to see depth, leadership, and genuine passion — not a laundry list of activities.',
      impactEstimate: 'medium',
      actionItems: [
        'Focus on your top 2-3 activities and go deeper',
        'Seek leadership positions or start your own initiative',
        'Connect activities to your academic interests when possible',
      ],
      category: 'extracurricular',
    });

    return strategies;
  }
}
