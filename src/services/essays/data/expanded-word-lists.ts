/**
 * Expanded Word Lists for Essay Analysis
 *
 * 10x larger than original lists (24 words → 280+ words)
 * For better accuracy in authenticity, insight, and writing quality detection
 */

/**
 * Overly formal/corporate words (100+ words)
 * These reduce authenticity for high school essays
 */
export const ADULT_WORDS = [
  // Original 8
  'synergy', 'paradigm', 'optimize', 'leverage', 'utilize', 'facilitate', 'implement', 'strategic',

  // Business jargon (32 words)
  'deliverable', 'bandwidth', 'actionable', 'stakeholder', 'ecosystem', 'scalable',
  'disruptive', 'innovative', 'core competency', 'value proposition', 'best practices',
  'circle back', 'touch base', 'low-hanging fruit', 'move the needle', 'paradigm shift',
  'synergize', 'monetize', 'operationalize', 'incentivize', 'prioritize', 'strategize',
  'interface', 'ideate', 'iterate', 'pivot', 'granular', 'holistic', 'robust',
  'agile', 'scrum', 'sprint',

  // Academic jargon (30 words)
  'methodology', 'hypothesis', 'empirical', 'theoretical', 'framework', 'paradigmatic',
  'interdisciplinary', 'multifaceted', 'dichotomy', 'juxtaposition', 'hegemony',
  'epistemology', 'ontology', 'hermeneutic', 'dialectical', 'phenomenological',
  'postmodern', 'deconstructive', 'intertextual', 'liminal', 'performative',
  'discursive', 'normative', 'teleological', 'axiomatic', 'heuristic',
  'categorical', 'conceptual', 'systematic', 'analytical',

  // Overly formal words (40 words)
  'moreover', 'furthermore', 'nevertheless', 'notwithstanding', 'henceforth',
  'heretofore', 'herein', 'thereof', 'whereby', 'wherein', 'whilst',
  'commence', 'terminate', 'endeavor', 'ascertain', 'procure', 'adjacent',
  'subsequent', 'prior', 'aforementioned', 'preliminary', 'provisional',
  'substantial', 'comprehensive', 'considerable', 'pertaining', 'regarding',
  'concerning', 'respective', 'forthwith', 'pursuant', 'albeit', 'thus',
  'hence', 'ergo', 'viz', 'ipso facto', 'per se', 'prima facie', 'ad hoc'
] as const;

/**
 * Natural teen language (50+ words/phrases)
 * These increase authenticity
 */
export const TEEN_WORDS = [
  // Original 8
  'like', 'just', 'really', 'kind of', 'actually', 'basically', 'totally', 'awesome',

  // Qualifiers & intensifiers (20 words)
  'super', 'pretty', 'sorta', 'kinda', 'literally', 'honestly', 'obviously',
  'seriously', 'definitely', 'probably', 'maybe', 'hopefully', 'apparently',
  'supposedly', 'technically', 'practically', 'somewhat', 'slightly', 'extremely', 'incredibly',

  // Conversational connectors (15 words)
  'so', 'but', 'though', 'i mean', 'you know', 'i guess', 'i think',
  'anyway', 'well', 'okay', 'sure', 'right', 'yeah', 'nope', 'yep',

  // Teen-specific expressions (7 words)
  'lowkey', 'highkey', 'no cap', 'fr', 'tbh', 'ngl', 'imo'
] as const;

/**
 * Reflection & growth words (50+ words)
 * These indicate insight and personal development
 */
export const REFLECTION_WORDS = [
  // Original 8
  'realized', 'learned', 'understood', 'discovered', 'changed', 'grew', 'matured', 'evolved',

  // Realization words (15 words)
  'recognized', 'noticed', 'observed', 'saw', 'found', 'became aware',
  'dawned on me', 'clicked', 'made sense', 'came to understand',
  'began to see', 'started to realize', 'finally understood', 'grasped', 'comprehended',

  // Growth words (15 words)
  'developed', 'improved', 'transformed', 'adapted', 'adjusted',
  'shifted', 'expanded', 'deepened', 'strengthened', 'refined',
  'progressed', 'advanced', 'gained', 'acquired', 'cultivated',

  // Learning words (12 words)
  'taught', 'showed', 'revealed', 'demonstrated', 'illustrated',
  'helped me see', 'opened my eyes', 'challenged', 'pushed me',
  'forced me to', 'made me think', 'led me to'
] as const;

/**
 * Weak filler words (30+ words)
 * Overuse suggests weak writing
 */
export const FILLER_WORDS = [
  'very', 'really', 'quite', 'rather', 'somewhat', 'fairly', 'pretty',
  'kind of', 'sort of', 'a bit', 'a little', 'slightly',
  'thing', 'things', 'stuff', 'something', 'anything', 'everything',
  'good', 'bad', 'nice', 'great', 'amazing', 'awesome', 'incredible',
  'interesting', 'important', 'significant', 'relevant', 'obvious', 'clearly'
] as const;

/**
 * Passive voice indicators (20+ phrases)
 * Active voice is stronger for essays
 */
export const PASSIVE_INDICATORS = [
  'was', 'were', 'been', 'being', 'is', 'are', 'am',
  'was given', 'were told', 'been taught', 'being shown',
  'is considered', 'are believed', 'was made', 'were created',
  'been developed', 'being used', 'is seen', 'are found', 'was taken', 'were written'
] as const;

/**
 * Personal voice indicators (15+ words)
 * Strong essays have high first-person usage
 */
export const PERSONAL_VOICE = [
  'i', 'me', 'my', 'mine', 'myself',
  'we', 'us', 'our', 'ours', 'ourselves',
  'i felt', 'i thought', 'i believed', 'i wanted', 'i needed'
] as const;

/**
 * Concrete detail indicators (20+ words)
 * Specific details make essays vivid
 */
export const CONCRETE_DETAILS = [
  // Sensory words
  'saw', 'heard', 'felt', 'smelled', 'tasted',
  'looked', 'sounded', 'seemed', 'appeared', 'touched',

  // Specific measurements
  'inches', 'feet', 'miles', 'pounds', 'ounces',
  'seconds', 'minutes', 'hours', 'days', 'weeks',

  // Colors
  'red', 'blue', 'green', 'yellow', 'orange'
] as const;

/**
 * Calculate word list effectiveness
 */
export function getWordListStats() {
  return {
    adultWords: ADULT_WORDS.length,
    teenWords: TEEN_WORDS.length,
    reflectionWords: REFLECTION_WORDS.length,
    fillerWords: FILLER_WORDS.length,
    passiveIndicators: PASSIVE_INDICATORS.length,
    personalVoice: PERSONAL_VOICE.length,
    concreteDetails: CONCRETE_DETAILS.length,
    total: ADULT_WORDS.length + TEEN_WORDS.length + REFLECTION_WORDS.length +
           FILLER_WORDS.length + PASSIVE_INDICATORS.length + PERSONAL_VOICE.length +
           CONCRETE_DETAILS.length
  };
}
