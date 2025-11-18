/**
 * Common Essay Clichés Database
 *
 * Compiled from college admissions experts and writing guides
 */

export interface ClichePattern {
  phrase: string;
  regex: RegExp;
  reason: string;
  alternatives: string[];
  severity: 'high' | 'medium' | 'low';
}

export const ESSAY_CLICHES: ClichePattern[] = [
  // Opening clichés
  {
    phrase: 'Ever since I was a child',
    regex: /ever since I was (a|an) (child|kid|young|little)/i,
    reason: 'Overused opening that delays getting to the point',
    alternatives: [
      'Start with a specific moment or scene',
      'Begin with action or dialogue',
      'Open with a surprising statement'
    ],
    severity: 'high'
  },
  {
    phrase: 'I have always wanted to',
    regex: /I have always wanted to/i,
    reason: 'Generic opening that lacks specificity',
    alternatives: [
      'Describe a specific moment when this desire became clear',
      'Start with what you\'re doing now to pursue this goal',
      'Show through a story rather than telling'
    ],
    severity: 'high'
  },
  {
    phrase: 'Webster\'s Dictionary defines',
    regex: /Webster'?s? Dictionary defines/i,
    reason: 'Extremely overused and adds no personal insight',
    alternatives: [
      'Define the concept through your own experience',
      'Show what the word means to you through a story',
      'Skip the definition entirely and start with action'
    ],
    severity: 'high'
  },

  // Sports/competition clichés
  {
    phrase: 'Winning/losing taught me',
    regex: /(winning|losing) (taught|showed|made) me/i,
    reason: 'Generic lesson, lacks depth',
    alternatives: [
      'Describe the specific moment of realization',
      'Focus on an unexpected aspect of the experience',
      'Show the lesson through your actions after'
    ],
    severity: 'medium'
  },
  {
    phrase: 'The final buzzer/whistle',
    regex: /(final|last) (buzzer|whistle)/i,
    reason: 'Overused sports imagery',
    alternatives: [
      'Describe a unique detail from that moment',
      'Focus on what happened after the game',
      'Choose a less obvious moment from the season'
    ],
    severity: 'medium'
  },

  // Community service clichés
  {
    phrase: 'Helping others is rewarding',
    regex: /helping others (is|was) (rewarding|fulfilling)/i,
    reason: 'States the obvious without depth',
    alternatives: [
      'Describe one specific person you helped and what you learned from them',
      'Show a moment when helping was difficult or complicated',
      'Explain what you learned about yourself, not just about helping'
    ],
    severity: 'high'
  },
  {
    phrase: 'Making a difference',
    regex: /(making|made) a difference/i,
    reason: 'Vague and overused phrase',
    alternatives: [
      'Be specific about the change you created',
      'Measure the impact concretely',
      'Focus on one person\'s story'
    ],
    severity: 'medium'
  },

  // Travel clichés
  {
    phrase: 'Stepping off the plane',
    regex: /stepping off the plane/i,
    reason: 'Clichéd travel opening',
    alternatives: [
      'Start with a specific moment from the trip, not the arrival',
      'Begin with what surprised you most',
      'Open with a sensory detail unique to the place'
    ],
    severity: 'medium'
  },
  {
    phrase: 'Eye-opening experience',
    regex: /(eye-opening|life-changing) (experience|trip|journey)/i,
    reason: 'Tells rather than shows',
    alternatives: [
      'Show what specifically changed your perspective',
      'Describe the moment you realized something new',
      'Compare your thinking before and after with concrete examples'
    ],
    severity: 'high'
  },

  // Closing clichés
  {
    phrase: 'This is just the beginning',
    regex: /this is (just|only) the beginning/i,
    reason: 'Generic ending that lacks impact',
    alternatives: [
      'End with a specific future action you\'ll take',
      'Close with a callback to your opening',
      'Finish with a vivid image or moment'
    ],
    severity: 'high'
  },
  {
    phrase: 'I learned that life is',
    regex: /I learned that life is/i,
    reason: 'Too broad and philosophical',
    alternatives: [
      'Be specific about what you learned',
      'Show how you applied this lesson',
      'Focus on a concrete takeaway'
    ],
    severity: 'medium'
  },

  // General wisdom clichés
  {
    phrase: 'Everything happens for a reason',
    regex: /everything happens for a reason/i,
    reason: 'Dismisses complexity, lacks original thought',
    alternatives: [
      'Explain the actual cause-and-effect you discovered',
      'Discuss the specific reasons you found',
      'Acknowledge ambiguity or complexity'
    ],
    severity: 'high'
  },
  {
    phrase: 'Follow your dreams',
    regex: /follow your dreams/i,
    reason: 'Generic advice without substance',
    alternatives: [
      'Describe specific steps you\'re taking',
      'Discuss challenges in pursuing your goals',
      'Be honest about obstacles and trade-offs'
    ],
    severity: 'medium'
  },
  {
    phrase: 'Be the change',
    regex: /be the change/i,
    reason: 'Overused quote, adds no personal insight',
    alternatives: [
      'Describe the specific change you\'re creating',
      'Show through actions, not platitudes',
      'Avoid inspirational quotes entirely'
    ],
    severity: 'high'
  },

  // Achievement clichés
  {
    phrase: 'Hard work pays off',
    regex: /hard work pays off/i,
    reason: 'States the obvious',
    alternatives: [
      'Show the specific effort and result',
      'Discuss what made your approach unique',
      'Acknowledge role of luck, privilege, or support'
    ],
    severity: 'medium'
  },
  {
    phrase: 'Giving 110%',
    regex: /(giving|gave) (110|100)(%| percent)/i,
    reason: 'Sports cliché that lacks authenticity',
    alternatives: [
      'Describe specific actions you took',
      'Be honest about your level of effort',
      'Show through details, not hyperbole'
    ],
    severity: 'medium'
  },

  // Adversity clichés
  {
    phrase: 'What doesn\'t kill you makes you stronger',
    regex: /what doesn'?t kill you makes you stronger/i,
    reason: 'Overused quote, trivializes real struggles',
    alternatives: [
      'Honestly describe how the challenge affected you',
      'Acknowledge both gains and losses',
      'Be specific about what strength means'
    ],
    severity: 'high'
  },
  {
    phrase: 'Blessing in disguise',
    regex: /blessing in disguise/i,
    reason: 'Cliché phrase that oversimplifies',
    alternatives: [
      'Explain the actual process of finding value',
      'Acknowledge the genuine difficulty',
      'Describe the specific unexpected benefit'
    ],
    severity: 'medium'
  },

  // Identity clichés
  {
    phrase: 'I am a perfectionist',
    regex: /I am a perfectionist/i,
    reason: 'Common "weakness" answer, not insightful',
    alternatives: [
      'Show a specific instance where this trait emerged',
      'Discuss real consequences of this trait',
      'Reveal something truly vulnerable'
    ],
    severity: 'low'
  },
  {
    phrase: 'I\'m passionate about',
    regex: /I'?m passionate about/i,
    reason: 'Overused, needs to be shown not told',
    alternatives: [
      'Demonstrate your passion through specific actions',
      'Show the sacrifices or choices you made',
      'Let your engagement speak for itself'
    ],
    severity: 'low'
  }
];

/**
 * Detect clichés in essay text
 */
export function detectCliches(text: string): ClichePattern[] {
  return ESSAY_CLICHES.filter(cliche => cliche.regex.test(text));
}

/**
 * Get severity count
 */
export function getClicheSeverityCount(cliches: ClichePattern[]): {
  high: number;
  medium: number;
  low: number;
} {
  return {
    high: cliches.filter(c => c.severity === 'high').length,
    medium: cliches.filter(c => c.severity === 'medium').length,
    low: cliches.filter(c => c.severity === 'low').length
  };
}
