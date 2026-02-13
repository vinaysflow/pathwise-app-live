/**
 * Narrative Service
 *
 * Synthesizes a student's "positioning statement" — the throughline that
 * connects their activities, interests, and goals into a coherent story.
 * This is what private counselors charge $4K–$10K to develop.
 *
 * Pure function service: static methods, no side effects, no DB writes,
 * no LLM calls. Generates INTERVIEW QUESTIONS that Vid will ask
 * conversationally to build the statement over time.
 *
 * Grade-specific modes:
 *   - discovery  (9-10): Identify emerging themes from interests and activities
 *   - strategic  (11):   Connect activities to potential majors and career paths
 *   - execution  (12):   Sharpen narrative for application essays
 *
 * Storage: Callers persist output to users.positioning_statement JSONB column.
 */

// ============================================
// TYPES
// ============================================

export type NarrativeMode = 'discovery' | 'strategic' | 'execution';

/** Input for narrative synthesis — plain data, not coupled to StudentContext */
export interface NarrativeInput {
  grade: number;
  majorInterests: string[];
  activities: string[];
  goals: string[];
  priorStatement?: string;
  gpaRange?: [number, number] | null;
  testType?: string | null;
}

/** Output of narrative synthesis — aligns with NarrativeContext contract */
export interface NarrativeResult {
  statement: string;
  themes: string[];
  confidence: number; // 0-100
  interviewQuestions: string[];
  gradeWhenCreated: number;
  mode: NarrativeMode;
}

// ============================================
// THEME KEYWORD MAPPINGS
// ============================================

const THEME_KEYWORDS: Record<string, string[]> = {
  'STEM leadership': ['science', 'technology', 'engineering', 'math', 'robotics', 'coding', 'programming', 'computer', 'data', 'ai', 'machine learning'],
  'creative expression': ['art', 'music', 'theater', 'writing', 'creative', 'film', 'photography', 'design', 'dance', 'poetry'],
  'community impact': ['volunteer', 'community', 'service', 'nonprofit', 'fundrais', 'mentor', 'tutor', 'outreach', 'advocacy'],
  'entrepreneurship': ['business', 'startup', 'entrepreneur', 'launch', 'found', 'company', 'market', 'product', 'venture'],
  'research & inquiry': ['research', 'lab', 'experiment', 'publish', 'journal', 'thesis', 'investigation', 'study', 'analysis'],
  'global perspective': ['international', 'global', 'cultural', 'language', 'travel', 'exchange', 'model un', 'diplomacy', 'foreign'],
  'athletic dedication': ['sports', 'team', 'captain', 'varsity', 'athletic', 'compete', 'championship', 'training', 'fitness'],
  'healthcare & wellness': ['health', 'medical', 'hospital', 'clinic', 'biology', 'premed', 'nursing', 'wellness', 'mental health'],
  'social justice': ['justice', 'equity', 'rights', 'advocacy', 'policy', 'reform', 'activism', 'diversity', 'inclusion'],
  'environmental stewardship': ['environment', 'climate', 'sustainability', 'conservation', 'green', 'ecology', 'nature', 'recycle'],
};

// ============================================
// INTERVIEW QUESTION BANKS
// ============================================

const DISCOVERY_QUESTIONS: string[] = [
  'What activity or class this year made you lose track of time?',
  'If you could solve one problem in your school or community, what would it be?',
  'What topics do you find yourself reading about or watching videos about on your own?',
  'Tell me about a time you felt genuinely proud of something you accomplished.',
  'Who do you admire and why? What do they do that resonates with you?',
  'What would you do with a free Saturday and unlimited resources?',
  'Is there something you wish your school offered that it doesn\'t?',
  'What do your friends come to you for help with?',
];

const STRATEGIC_QUESTIONS: string[] = [
  'How does your interest in {theme} connect to what you want to study in college?',
  'Which of your activities has had the most impact on others? How do you know?',
  'If you had to explain your "thing" to an admissions officer in two sentences, what would you say?',
  'What gap or need did you notice that led you to start or join {activity}?',
  'How has your perspective on {interest} evolved since you first got involved?',
  'What would you want to accomplish in your field within 10 years of graduating?',
  'Which of your experiences would make the most compelling essay topic and why?',
  'How do your academic strengths support your extracurricular passions?',
];

const EXECUTION_QUESTIONS: string[] = [
  'Read this draft of your positioning statement. What feels accurate? What\'s missing?',
  'Which schools on your list would be most excited about your specific story?',
  'How would you tailor this narrative for your top-choice school\'s essay prompts?',
  'What\'s the most meaningful outcome or impact from your primary activity?',
  'If an admissions officer remembers one thing about you, what should it be?',
  'How does your story differentiate you from other applicants with similar stats?',
  'What vulnerability or growth moment could strengthen your essays?',
  'Which supplemental essay prompts align most naturally with your narrative themes?',
];

// ============================================
// SERVICE
// ============================================

export class NarrativeService {
  /**
   * Main entry point: synthesize a positioning statement for a student.
   */
  static synthesize(input: NarrativeInput): NarrativeResult {
    try {
      const mode = NarrativeService.deriveMode(input.grade);

      switch (mode) {
        case 'discovery':
          return NarrativeService.synthesizeDiscovery(input, mode);
        case 'strategic':
          return NarrativeService.synthesizeStrategic(input, mode);
        case 'execution':
          return NarrativeService.synthesizeExecution(input, mode);
        default:
          return NarrativeService.synthesizeDiscovery(input, 'discovery');
      }
    } catch {
      // Graceful fallback — never crash
      return {
        statement: '',
        themes: [],
        confidence: 0,
        interviewQuestions: DISCOVERY_QUESTIONS.slice(0, 3),
        gradeWhenCreated: input.grade,
        mode: 'discovery',
      };
    }
  }

  /**
   * Derive narrative mode from grade level.
   */
  static deriveMode(grade: number): NarrativeMode {
    if (grade <= 10) return 'discovery';
    if (grade === 11) return 'strategic';
    return 'execution';
  }

  // ── Private synthesis methods ──────────────────────────────

  private static synthesizeDiscovery(input: NarrativeInput, mode: NarrativeMode): NarrativeResult {
    const themes = NarrativeService.extractThemes(input.majorInterests, input.activities);
    const confidence = NarrativeService.computeConfidence(mode, themes, input);

    const statement = themes.length > 0
      ? `Emerging interests in ${themes.slice(0, 3).join(', ')} suggest a student beginning to explore their passions and strengths.`
      : 'Early exploration phase — interview questions will help uncover interests and strengths.';

    const questions = NarrativeService.generateInterviewQuestions(mode, themes, input);

    return {
      statement,
      themes,
      confidence,
      interviewQuestions: questions,
      gradeWhenCreated: input.grade,
      mode,
    };
  }

  private static synthesizeStrategic(input: NarrativeInput, mode: NarrativeMode): NarrativeResult {
    const themes = NarrativeService.extractThemes(input.majorInterests, input.activities);
    const confidence = NarrativeService.computeConfidence(mode, themes, input);

    let statement: string;

    if (themes.length > 0 && input.majorInterests.length > 0) {
      const primaryMajor = input.majorInterests[0];
      const themeList = themes.slice(0, 3).join(' and ');
      statement = `A student channeling ${themeList} toward ${primaryMajor}, building a profile that connects academic interest with real-world engagement.`;
    } else if (themes.length > 0) {
      statement = `Growing focus on ${themes.slice(0, 3).join(', ')} with activities that demonstrate commitment and initiative.`;
    } else {
      statement = 'Strategic phase — interview questions will help connect activities to college and career goals.';
    }

    // If prior statement exists, build on it
    if (input.priorStatement) {
      statement = `${statement} Building on earlier exploration: ${input.priorStatement}`;
    }

    const questions = NarrativeService.generateInterviewQuestions(mode, themes, input);

    return {
      statement,
      themes,
      confidence,
      interviewQuestions: questions,
      gradeWhenCreated: input.grade,
      mode,
    };
  }

  private static synthesizeExecution(input: NarrativeInput, mode: NarrativeMode): NarrativeResult {
    const themes = NarrativeService.extractThemes(input.majorInterests, input.activities);
    const confidence = NarrativeService.computeConfidence(mode, themes, input);

    let statement: string;

    if (input.priorStatement) {
      // Sharpen the existing statement for essay readiness
      statement = input.priorStatement;
    } else if (themes.length > 0 && input.majorInterests.length > 0 && input.goals.length > 0) {
      const primaryMajor = input.majorInterests[0];
      const primaryGoal = input.goals[0];
      const themeList = themes.slice(0, 2).join(' and ');
      statement = `Driven by ${themeList}, this student has built a compelling case for ${primaryMajor} through sustained engagement, aiming to ${primaryGoal}.`;
    } else if (themes.length > 0) {
      statement = `A focused applicant with demonstrated commitment to ${themes.slice(0, 2).join(' and ')}, ready to articulate their story in essays.`;
    } else {
      statement = 'Execution phase — interview questions will help crystallize the narrative for application essays.';
    }

    const questions = NarrativeService.generateInterviewQuestions(mode, themes, input);

    return {
      statement,
      themes,
      confidence,
      interviewQuestions: questions,
      gradeWhenCreated: input.grade,
      mode,
    };
  }

  // ── Shared helpers ─────────────────────────────────────────

  /**
   * Extract themes by matching interests and activities against keyword mappings.
   */
  private static extractThemes(interests: string[], activities: string[]): string[] {
    const allText = [...interests, ...activities]
      .map(t => t.toLowerCase())
      .join(' ');

    if (!allText.trim()) return [];

    const matched: Array<{ theme: string; score: number }> = [];

    for (const [theme, keywords] of Object.entries(THEME_KEYWORDS)) {
      let score = 0;
      for (const keyword of keywords) {
        if (allText.includes(keyword)) {
          score++;
        }
      }
      if (score > 0) {
        matched.push({ theme, score });
      }
    }

    // Sort by relevance (number of keyword hits) and return theme names
    return matched
      .sort((a, b) => b.score - a.score)
      .map(m => m.theme);
  }

  /**
   * Generate mode-specific interview questions, personalized with themes.
   */
  private static generateInterviewQuestions(
    mode: NarrativeMode,
    themes: string[],
    input: NarrativeInput,
  ): string[] {
    let bank: string[];

    switch (mode) {
      case 'discovery':
        bank = DISCOVERY_QUESTIONS;
        break;
      case 'strategic':
        bank = STRATEGIC_QUESTIONS;
        break;
      case 'execution':
        bank = EXECUTION_QUESTIONS;
        break;
      default:
        bank = DISCOVERY_QUESTIONS;
    }

    // Personalize template placeholders
    const primaryTheme = themes[0] || 'your interests';
    const primaryActivity = input.activities[0] || 'your main activity';
    const primaryInterest = input.majorInterests[0] || 'your area of interest';

    return bank
      .map(q => q
        .replace('{theme}', primaryTheme)
        .replace('{activity}', primaryActivity)
        .replace('{interest}', primaryInterest)
      )
      .slice(0, 5); // Return top 5 questions per session
  }

  /**
   * Compute confidence score based on mode and available data.
   */
  private static computeConfidence(
    mode: NarrativeMode,
    themes: string[],
    input: NarrativeInput,
  ): number {
    let base: number;

    switch (mode) {
      case 'discovery':
        base = 20;
        break;
      case 'strategic':
        base = 40;
        break;
      case 'execution':
        base = 60;
        break;
      default:
        base = 10;
    }

    // Boost for having themes
    if (themes.length >= 3) base += 15;
    else if (themes.length >= 1) base += 8;

    // Boost for having activities
    if (input.activities.length >= 4) base += 10;
    else if (input.activities.length >= 2) base += 5;

    // Boost for having goals
    if (input.goals.length >= 2) base += 5;
    else if (input.goals.length >= 1) base += 3;

    // Boost for prior statement (continuity)
    if (input.priorStatement) base += 10;

    // Cap at 95 — only a human counselor conversation gets to 100
    return Math.min(base, 95);
  }
}
