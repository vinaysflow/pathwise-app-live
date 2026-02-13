/**
 * Activity Recommender Service
 *
 * Generates 5-8 activity suggestions across 5 categories:
 * narrative-strengthening, school-specific, profile-balancing,
 * summer programs, and competitions.
 *
 * Pure function service: static methods, no side effects, no DB writes.
 *
 * Grade-aware:
 *   - 9-10: exploration breadth, discovery activities
 *   - 11:   strategic deepening, leadership, summer programs
 *   - 12:   final polish only (no new activities)
 */

// ============================================
// TYPES
// ============================================

export type ActivityCategory =
  | 'narrative_strengthening'
  | 'school_specific'
  | 'profile_balancing'
  | 'summer_programs'
  | 'competitions';

export interface ActivityRecommendation {
  activity: string;
  category: ActivityCategory;
  whyNow: string;
  schools: string[];
  impactAreas: string[];
  timeCommitment: string;
}

export interface ActivityInput {
  grade: number;
  majorInterests: string[];
  currentActivities: string[];
  goals: string[];
  schools: Array<{ name: string; classification?: string }>;
  positioningStatement?: string;
  themes?: string[];
}

// ============================================
// INTEREST → ACTIVITY MAPPINGS
// ============================================

const STEM_KEYWORDS = ['science', 'technology', 'engineering', 'math', 'computer', 'data', 'ai', 'robotics', 'physics', 'chemistry', 'biology'];
const HUMANITIES_KEYWORDS = ['english', 'history', 'philosophy', 'writing', 'literature', 'language', 'political', 'sociology', 'psychology'];
const ARTS_KEYWORDS = ['art', 'music', 'theater', 'film', 'design', 'creative', 'dance', 'photography'];
const BUSINESS_KEYWORDS = ['business', 'economics', 'finance', 'entrepreneurship', 'marketing', 'accounting'];
const LEADERSHIP_KEYWORDS = ['president', 'captain', 'founder', 'leader', 'chair', 'director', 'head', 'organizer'];

// ============================================
// SERVICE
// ============================================

export class ActivityRecommenderService {
  /**
   * Main entry: recommend 5-8 activities (2-3 for grade 12).
   */
  static recommendActivities(input: ActivityInput): ActivityRecommendation[] {
    try {
      const all: ActivityRecommendation[] = [
        ...ActivityRecommenderService.getNarrativeStrengthening(input),
        ...ActivityRecommenderService.getSchoolSpecific(input),
        ...ActivityRecommenderService.getProfileBalancing(input),
        ...ActivityRecommenderService.getSummerPrograms(input),
        ...ActivityRecommenderService.getCompetitions(input),
      ];

      return ActivityRecommenderService.capAndBalance(all, input.grade);
    } catch {
      // Graceful fallback
      return ActivityRecommenderService.getFallbackRecommendations(input);
    }
  }

  // ── Category generators ────────────────────────────────────

  /**
   * Narrative-strengthening: activities that deepen positioning themes.
   */
  private static getNarrativeStrengthening(input: ActivityInput): ActivityRecommendation[] {
    const results: ActivityRecommendation[] = [];
    const { themes, positioningStatement, grade } = input;

    if (grade === 12) {
      // Senior year: only polish, don't start new narrative activities
      if (positioningStatement) {
        results.push({
          activity: 'Write a reflective blog or portfolio documenting your journey',
          category: 'narrative_strengthening',
          whyNow: 'A reflective piece can serve as essay material and demonstrate self-awareness to admissions committees.',
          schools: [],
          impactAreas: ['essays', 'personal growth'],
          timeCommitment: '2-3 hours total',
        });
      }
      return results;
    }

    if (themes && themes.length > 0) {
      const primaryTheme = themes[0];

      results.push({
        activity: `Start a passion project related to ${primaryTheme}`,
        category: 'narrative_strengthening',
        whyNow: `A self-directed project in ${primaryTheme} shows initiative and deepens your positioning narrative.`,
        schools: [],
        impactAreas: ['narrative coherence', 'initiative', 'depth'],
        timeCommitment: '3-5 hours/week',
      });

      if (themes.length >= 2) {
        results.push({
          activity: `Create a project that bridges ${themes[0]} and ${themes[1]}`,
          category: 'narrative_strengthening',
          whyNow: 'Interdisciplinary projects stand out and show creative thinking.',
          schools: [],
          impactAreas: ['uniqueness', 'narrative coherence'],
          timeCommitment: '2-4 hours/week',
        });
      }
    } else if (grade <= 10) {
      results.push({
        activity: 'Try a "30-day challenge" in an area you\'re curious about',
        category: 'narrative_strengthening',
        whyNow: 'Low-commitment experiments help you discover what you\'re passionate about before committing deeply.',
        schools: [],
        impactAreas: ['self-discovery', 'exploration'],
        timeCommitment: '30 minutes/day for one month',
      });
    }

    return results;
  }

  /**
   * School-specific: activities aligned with schools on the student's list.
   */
  private static getSchoolSpecific(input: ActivityInput): ActivityRecommendation[] {
    const results: ActivityRecommendation[] = [];
    const { schools, grade } = input;

    if (grade === 12 || schools.length === 0) return results;

    const reachSchools = schools.filter(s => s.classification === 'reach').map(s => s.name);
    const schoolNames = schools.map(s => s.name);

    if (reachSchools.length > 0) {
      results.push({
        activity: 'Attend info sessions and virtual events for your top-choice schools',
        category: 'school_specific',
        whyNow: 'Building genuine knowledge of reach schools strengthens your "Why Us?" essays and demonstrated interest.',
        schools: reachSchools.slice(0, 3),
        impactAreas: ['demonstrated interest', 'essay quality'],
        timeCommitment: '1-2 hours/event',
      });
    }

    if (grade === 11) {
      results.push({
        activity: 'Connect with current students or alumni from schools on your list',
        category: 'school_specific',
        whyNow: 'Insider perspectives help you write authentic supplemental essays and determine genuine fit.',
        schools: schoolNames.slice(0, 3),
        impactAreas: ['demonstrated interest', 'essay authenticity'],
        timeCommitment: '30-60 minutes per conversation',
      });
    }

    if (grade <= 10) {
      results.push({
        activity: 'Research 3-5 colleges that match your emerging interests',
        category: 'school_specific',
        whyNow: 'Early research helps shape your activity choices and gives you time to build a school-aligned profile.',
        schools: schoolNames.slice(0, 3),
        impactAreas: ['planning', 'goal clarity'],
        timeCommitment: '1-2 hours total',
      });
    }

    return results;
  }

  /**
   * Profile-balancing: fill gaps in the student's activity portfolio.
   */
  private static getProfileBalancing(input: ActivityInput): ActivityRecommendation[] {
    const results: ActivityRecommendation[] = [];
    const { grade, majorInterests, currentActivities } = input;

    if (grade === 12) return results; // Don't start new things senior year

    const allText = [...majorInterests, ...currentActivities].join(' ').toLowerCase();
    const hasLeadership = LEADERSHIP_KEYWORDS.some(k => allText.includes(k));
    const isSTEM = STEM_KEYWORDS.some(k => allText.includes(k));
    const isHumanities = HUMANITIES_KEYWORDS.some(k => allText.includes(k));
    const isArts = ARTS_KEYWORDS.some(k => allText.includes(k));
    const isBusiness = BUSINESS_KEYWORDS.some(k => allText.includes(k));

    // Leadership gap
    if (!hasLeadership) {
      if (grade <= 10) {
        results.push({
          activity: 'Run for a committee or officer position in a club you enjoy',
          category: 'profile_balancing',
          whyNow: 'Starting leadership early gives you time to build a track record of impact.',
          schools: [],
          impactAreas: ['leadership', 'initiative'],
          timeCommitment: '2-3 hours/week',
        });
      } else {
        results.push({
          activity: 'Take on a leadership role in your strongest extracurricular',
          category: 'profile_balancing',
          whyNow: 'Junior year leadership demonstrates readiness and commitment — admissions committees look for this.',
          schools: [],
          impactAreas: ['leadership', 'depth'],
          timeCommitment: '3-5 hours/week',
        });
      }
    }

    // Balance STEM with humanities/arts
    if (isSTEM && !isHumanities && !isArts) {
      results.push({
        activity: 'Join a debate team, literary magazine, or creative writing group',
        category: 'profile_balancing',
        whyNow: 'Strong communication skills complement STEM and show you\'re a well-rounded applicant.',
        schools: [],
        impactAreas: ['breadth', 'communication', 'writing'],
        timeCommitment: '2-3 hours/week',
      });
    }

    // Balance humanities with STEM
    if (isHumanities && !isSTEM) {
      results.push({
        activity: 'Explore a coding course, data project, or STEM workshop',
        category: 'profile_balancing',
        whyNow: 'Technical literacy is valued across all fields and shows intellectual curiosity.',
        schools: [],
        impactAreas: ['breadth', 'technical skills'],
        timeCommitment: '2-3 hours/week',
      });
    }

    // Community service gap
    const hasCommunity = ['volunteer', 'community', 'service', 'tutor', 'mentor'].some(k => allText.includes(k));
    if (!hasCommunity) {
      results.push({
        activity: 'Start a regular volunteer commitment aligned with your interests',
        category: 'profile_balancing',
        whyNow: 'Sustained community service shows character and commitment — especially impactful when tied to your passions.',
        schools: [],
        impactAreas: ['community impact', 'character'],
        timeCommitment: '2-4 hours/week',
      });
    }

    return results;
  }

  /**
   * Summer programs: suggest for grades 10-11 (skip grade 12).
   */
  private static getSummerPrograms(input: ActivityInput): ActivityRecommendation[] {
    const results: ActivityRecommendation[] = [];
    const { grade, majorInterests } = input;

    if (grade === 12) return results;

    const interestText = majorInterests.join(' ').toLowerCase();
    const isSTEM = STEM_KEYWORDS.some(k => interestText.includes(k));
    const isArts = ARTS_KEYWORDS.some(k => interestText.includes(k));
    const isBusiness = BUSINESS_KEYWORDS.some(k => interestText.includes(k));

    if (grade === 11) {
      results.push({
        activity: 'Apply to a competitive pre-college summer program at a target university',
        category: 'summer_programs',
        whyNow: 'Summer before senior year is your last chance for a major experience. Top programs (RSI, SSHI, etc.) carry significant weight.',
        schools: input.schools.filter(s => s.classification === 'reach').map(s => s.name).slice(0, 2),
        impactAreas: ['academic depth', 'demonstrated interest', 'college readiness'],
        timeCommitment: '4-8 weeks (summer)',
      });
    }

    if (grade <= 10) {
      if (isSTEM) {
        results.push({
          activity: 'Apply to a STEM summer camp or research program',
          category: 'summer_programs',
          whyNow: 'Early exposure to research builds skills and helps you decide if this path is right for you.',
          schools: [],
          impactAreas: ['exploration', 'STEM depth', 'research skills'],
          timeCommitment: '2-6 weeks (summer)',
        });
      } else if (isArts) {
        results.push({
          activity: 'Attend a summer arts intensive or workshop',
          category: 'summer_programs',
          whyNow: 'Immersive arts experiences accelerate skill development and build your portfolio.',
          schools: [],
          impactAreas: ['portfolio', 'skill development'],
          timeCommitment: '2-4 weeks (summer)',
        });
      } else if (isBusiness) {
        results.push({
          activity: 'Join a summer entrepreneurship or business program',
          category: 'summer_programs',
          whyNow: 'Hands-on business experience at a young age sets you apart from peers.',
          schools: [],
          impactAreas: ['entrepreneurship', 'real-world experience'],
          timeCommitment: '2-4 weeks (summer)',
        });
      } else {
        results.push({
          activity: 'Explore a summer program that aligns with your strongest interests',
          category: 'summer_programs',
          whyNow: 'Summer is the best time to dive deep into something without academic pressure.',
          schools: [],
          impactAreas: ['exploration', 'depth'],
          timeCommitment: '2-6 weeks (summer)',
        });
      }
    }

    return results;
  }

  /**
   * Competitions: interest-aligned competitions and contests.
   */
  private static getCompetitions(input: ActivityInput): ActivityRecommendation[] {
    const results: ActivityRecommendation[] = [];
    const { grade, majorInterests } = input;

    if (grade === 12) return results; // Too late to start competing

    const interestText = majorInterests.join(' ').toLowerCase();
    const isSTEM = STEM_KEYWORDS.some(k => interestText.includes(k));
    const isHumanities = HUMANITIES_KEYWORDS.some(k => interestText.includes(k));
    const isArts = ARTS_KEYWORDS.some(k => interestText.includes(k));
    const isBusiness = BUSINESS_KEYWORDS.some(k => interestText.includes(k));

    if (isSTEM) {
      results.push({
        activity: 'Compete in Science Olympiad, MATHCOUNTS, AMC, or a hackathon',
        category: 'competitions',
        whyNow: grade <= 10
          ? 'Starting competitions early gives you multiple years to improve and reach higher levels.'
          : 'Junior year results carry the most weight on your application.',
        schools: [],
        impactAreas: ['academic distinction', 'STEM credibility'],
        timeCommitment: '3-5 hours/week during season',
      });
    }

    if (isHumanities) {
      results.push({
        activity: 'Enter essay competitions (Scholastic Writing Awards, NYT contests)',
        category: 'competitions',
        whyNow: grade <= 10
          ? 'Writing competitions sharpen your skills early and build a track record.'
          : 'Awards in junior year add immediate credibility to your application.',
        schools: [],
        impactAreas: ['writing distinction', 'intellectual depth'],
        timeCommitment: '5-10 hours per submission',
      });
    }

    if (isArts) {
      results.push({
        activity: 'Submit to Scholastic Art Awards or regional art/music competitions',
        category: 'competitions',
        whyNow: 'Competition recognition validates your talent and enriches your portfolio.',
        schools: [],
        impactAreas: ['artistic recognition', 'portfolio strength'],
        timeCommitment: '5-15 hours per submission',
      });
    }

    if (isBusiness) {
      results.push({
        activity: 'Compete in DECA, FBLA, or a business plan competition',
        category: 'competitions',
        whyNow: 'Business competitions demonstrate practical skills and leadership.',
        schools: [],
        impactAreas: ['business acumen', 'teamwork'],
        timeCommitment: '3-5 hours/week during season',
      });
    }

    // Generic if no specific interest matched
    if (results.length === 0) {
      results.push({
        activity: 'Find a competition aligned with your strongest interest area',
        category: 'competitions',
        whyNow: grade <= 10
          ? 'Exploring competitions early helps you find your niche.'
          : 'A strong result junior year can set your application apart.',
        schools: [],
        impactAreas: ['distinction', 'depth'],
        timeCommitment: '3-5 hours/week during season',
      });
    }

    return results;
  }

  // ── Balancing and capping ──────────────────────────────────

  /**
   * Deduplicate, ensure category spread, cap output.
   * Grade 12: 2-3 items. Others: 5-8 items.
   */
  private static capAndBalance(
    all: ActivityRecommendation[],
    grade: number,
  ): ActivityRecommendation[] {
    // Deduplicate by activity name
    const seen = new Set<string>();
    const unique = all.filter(r => {
      const key = r.activity.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    const maxItems = grade === 12 ? 3 : 8;
    const minItems = grade === 12 ? 2 : 5;

    // Ensure at least one from each available category (category spread)
    const categories: ActivityCategory[] = [
      'narrative_strengthening',
      'school_specific',
      'profile_balancing',
      'summer_programs',
      'competitions',
    ];

    const selected: ActivityRecommendation[] = [];
    const remaining: ActivityRecommendation[] = [];

    // First pass: pick one per category
    for (const cat of categories) {
      const item = unique.find(r => r.category === cat && !selected.includes(r));
      if (item) {
        selected.push(item);
      }
    }

    // Second pass: fill remaining slots
    for (const item of unique) {
      if (!selected.includes(item)) {
        remaining.push(item);
      }
    }

    const result = [...selected, ...remaining].slice(0, maxItems);

    // If we don't have enough, that's okay — return what we have
    // but ensure minimum via fallbacks
    if (result.length < minItems) {
      const fallbacks = ActivityRecommenderService.getFallbackRecommendations({ grade } as ActivityInput);
      for (const fb of fallbacks) {
        if (result.length >= minItems) break;
        if (!result.some(r => r.activity === fb.activity)) {
          result.push(fb);
        }
      }
    }

    return result.slice(0, maxItems);
  }

  /**
   * Fallback recommendations when generation fails or input is sparse.
   */
  private static getFallbackRecommendations(input: ActivityInput): ActivityRecommendation[] {
    const grade = input?.grade ?? 10;

    if (grade === 12) {
      return [
        {
          activity: 'Polish your activities list with specific impact metrics',
          category: 'narrative_strengthening',
          whyNow: 'Quantifying your contributions makes them more compelling on your application.',
          schools: [],
          impactAreas: ['application quality'],
          timeCommitment: '2-3 hours total',
        },
        {
          activity: 'Request recommendation letters from teachers who know you well',
          category: 'profile_balancing',
          whyNow: 'Strong letters corroborate the story your application tells.',
          schools: [],
          impactAreas: ['application strength'],
          timeCommitment: '1 hour (asking + providing context)',
        },
      ];
    }

    return [
      {
        activity: 'Join a club aligned with your strongest academic interest',
        category: 'profile_balancing',
        whyNow: 'Consistent participation over multiple years demonstrates genuine commitment.',
        schools: [],
        impactAreas: ['depth', 'consistency'],
        timeCommitment: '2-3 hours/week',
      },
      {
        activity: 'Volunteer regularly in your community',
        category: 'profile_balancing',
        whyNow: 'Community service shows character and broadens your perspective.',
        schools: [],
        impactAreas: ['community impact', 'character'],
        timeCommitment: '2-4 hours/week',
      },
      {
        activity: 'Explore a new hobby or skill outside your comfort zone',
        category: 'narrative_strengthening',
        whyNow: 'Trying new things helps you discover passions you didn\'t know you had.',
        schools: [],
        impactAreas: ['self-discovery', 'breadth'],
        timeCommitment: '1-2 hours/week',
      },
      {
        activity: 'Look into summer programs in your interest area',
        category: 'summer_programs',
        whyNow: 'Summer is prime time for immersive experiences without academic pressure.',
        schools: [],
        impactAreas: ['exploration', 'depth'],
        timeCommitment: '2-6 weeks (summer)',
      },
      {
        activity: 'Research competitions related to your interests',
        category: 'competitions',
        whyNow: 'Competitions are a concrete way to demonstrate skill and stand out.',
        schools: [],
        impactAreas: ['distinction'],
        timeCommitment: '3-5 hours/week during season',
      },
    ];
  }
}
