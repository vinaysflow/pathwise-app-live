/**
 * EssayAnalyzer Types
 *
 * Type definitions for the EssayAnalyzer component
 */

/**
 * Essay analysis results
 */
export interface EssayAnalysis {
  /** Total word count */
  wordCount: number;
  /** Authenticity score (0-100) */
  authenticityScore: number;
  /** Insight score (0-100) */
  insightScore: number;
  /** Structure score (0-100) */
  structureScore: number;
  /** Overall score (0-100) - weighted average */
  overallScore: number;
  /** List of improvement suggestions */
  suggestions: string[];
  /** List of strengths identified */
  strengths: string[];
}

/** School/prompt binding for AI coach */
export interface EssayBindingProps {
  schoolId?: string;
  schoolName?: string;
  applicationId?: string;
  promptId?: string;
}

/**
 * EssayAnalyzer Component Props
 */
export interface EssayAnalyzerProps {
  /** Current essay text */
  essayText: string;
  /** Callback when text changes */
  onTextChange: (text: string) => void;
  /** Debounce delay in milliseconds (default: 500) */
  debounceDelay?: number;
  /** Minimum character count to trigger analysis (default: 50) */
  minCharacters?: number;
  /** Essay metadata for AI coach binding (school, prompt, application) */
  essayPrompt?: string;
  essayType?: string;
  wordLimit?: number;
  essayId?: string;
  binding?: EssayBindingProps;
}

/**
 * Score thresholds for color coding
 */
export const SCORE_THRESHOLDS = {
  excellent: 80,
  good: 60
} as const;

/**
 * Word lists for analysis
 */
export const WORD_LISTS = {
  /** Overly formal/corporate words that reduce authenticity */
  adultWords: [
    'synergy',
    'paradigm',
    'optimize',
    'leverage',
    'utilize',
    'facilitate',
    'implement',
    'strategic'
  ],
  /** Natural teen language that increases authenticity */
  teenWords: [
    'like',
    'just',
    'really',
    'kind of',
    'actually',
    'basically',
    'totally',
    'awesome'
  ],
  /** Reflection words that indicate insight */
  reflectionWords: [
    'realized',
    'learned',
    'understood',
    'discovered',
    'changed',
    'grew',
    'matured',
    'evolved'
  ]
} as const;

/**
 * Scoring weights
 */
export const SCORING_WEIGHTS = {
  authenticity: 0.3,
  insight: 0.4,
  structure: 0.3
} as const;

/**
 * Word count recommendations
 */
export const WORD_COUNT = {
  min: 200,
  ideal: { min: 300, max: 650 },
  max: 700
} as const;

/**
 * Structure requirements
 */
export const STRUCTURE = {
  minParagraphLength: 100
} as const;

/**
 * Default configuration values
 */
export const DEFAULTS = {
  debounceDelay: 500,
  minCharacters: 50
} as const;
