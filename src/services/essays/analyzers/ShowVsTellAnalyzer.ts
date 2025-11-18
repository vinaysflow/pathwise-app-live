/**
 * Show vs Tell Analyzer
 *
 * Detects "telling" language and suggests "showing" alternatives
 * for more vivid, engaging college essays
 */

export interface ShowVsTellIssue {
  type: 'telling';
  text: string;
  position: number;
  reason: string;
  showingExample: string;
  severity: 'high' | 'medium' | 'low';
}

/**
 * Patterns that indicate "telling" rather than "showing"
 */
const TELLING_PATTERNS = [
  {
    regex: /I (am|was) (very|really|extremely) (nervous|excited|happy|sad|angry|proud)/gi,
    reason: 'Telling emotions directly instead of showing through actions/sensations',
    example: 'Instead of "I was very nervous," show: "My hands trembled as I walked onto the stage."',
    severity: 'high' as const
  },
  {
    regex: /I (felt|feel) (nervous|excited|happy|sad|angry|proud|scared)/gi,
    reason: 'Directly stating feelings instead of showing physical/behavioral responses',
    example: 'Instead of "I felt excited," show: "I couldn\'t sleep the night before, my mind racing with possibilities."',
    severity: 'high' as const
  },
  {
    regex: /It was (amazing|incredible|wonderful|terrible|awful|boring)/gi,
    reason: 'Generic adjective that tells rather than showing specific details',
    example: 'Instead of "It was amazing," show what made it amazing with sensory details and specific moments',
    severity: 'medium' as const
  },
  {
    regex: /The (person|teacher|coach|mentor) was (kind|mean|smart|funny|strict)/gi,
    reason: 'Telling personality traits instead of showing through dialogue/actions',
    example: 'Instead of "The teacher was kind," show: "Ms. Johnson noticed my tears and quietly slid a tissue across the desk."',
    severity: 'high' as const
  },
  {
    regex: /I (learned|realized|understood|discovered) that/gi,
    reason: 'Telling the lesson explicitly; consider showing the change through actions',
    example: 'Instead of "I learned that patience is important," show how you demonstrated patience',
    severity: 'medium' as const
  },
  {
    regex: /This (taught|showed|made) me/gi,
    reason: 'Explicitly stating what you learned; let the reader infer from your story',
    example: 'Show the before/after of your behavior instead of stating the lesson',
    severity: 'medium' as const
  },
  {
    regex: /I (thought|think) (he|she|it|they) (is|was|were) (good|bad|interesting|boring)/gi,
    reason: 'Telling your opinion instead of showing evidence',
    example: 'Instead of "I thought it was interesting," describe what captured your attention',
    severity: 'low' as const
  },
  {
    regex: /I was (tired|exhausted|stressed|overwhelmed)/gi,
    reason: 'Telling physical/emotional state instead of showing symptoms',
    example: 'Instead of "I was exhausted," show: "I could barely keep my eyes open during breakfast."',
    severity: 'medium' as const
  },
  {
    regex: /The (room|place|building|area) was (big|small|beautiful|ugly|old|new)/gi,
    reason: 'Generic description that tells instead of painting a picture',
    example: 'Instead of "The room was big," show: "My footsteps echoed across the vast marble floor."',
    severity: 'low' as const
  },
  {
    regex: /I (am|was) (a|an) (hard worker|good student|team player|leader)/gi,
    reason: 'Self-labeling instead of demonstrating through specific examples',
    example: 'Instead of "I am a hard worker," show specific instances of your work ethic',
    severity: 'high' as const
  }
];

/**
 * Words that often indicate "telling" when overused
 */
const TELLING_WORDS = [
  'very', 'really', 'extremely', 'incredibly', 'amazingly',
  'obviously', 'clearly', 'definitely', 'certainly',
  'good', 'bad', 'nice', 'great', 'awesome',
  'thing', 'stuff', 'things'
];

/**
 * Analyze essay for show vs tell issues
 */
export class ShowVsTellAnalyzer {
  /**
   * Analyze text for telling vs showing
   */
  analyze(text: string): ShowVsTellIssue[] {
    const issues: ShowVsTellIssue[] = [];

    // Check each pattern
    TELLING_PATTERNS.forEach(pattern => {
      let match;
      while ((match = pattern.regex.exec(text)) !== null) {
        issues.push({
          type: 'telling',
          text: match[0],
          position: match.index,
          reason: pattern.reason,
          showingExample: pattern.example,
          severity: pattern.severity
        });
      }
    });

    return issues;
  }

  /**
   * Get show vs tell ratio (0-100, higher = better)
   * Based on telling word density
   */
  getShowVsTellScore(text: string): number {
    const words = text.toLowerCase().split(/\s+/);
    const tellingWordCount = words.filter(word =>
      TELLING_WORDS.includes(word)
    ).length;

    const tellingDensity = words.length > 0 ? (tellingWordCount / words.length) * 100 : 0;

    // Convert density to score (less telling = higher score)
    // 0% telling = 100 score, 10%+ telling = 0 score
    const score = Math.max(0, Math.min(100, 100 - (tellingDensity * 10)));

    return Math.round(score);
  }

  /**
   * Get specific suggestions for improving show vs tell
   */
  getSuggestions(issues: ShowVsTellIssue[]): string[] {
    const suggestions: string[] = [];

    const highSeverity = issues.filter(i => i.severity === 'high').length;
    const mediumSeverity = issues.filter(i => i.severity === 'medium').length;

    if (highSeverity > 0) {
      suggestions.push('🎬 Use sensory details (sight, sound, touch, smell, taste) instead of stating emotions');
      suggestions.push('💬 Show character through dialogue and actions, not descriptions');
    }

    if (mediumSeverity > 0) {
      suggestions.push('📖 Let the reader infer lessons from your story instead of stating them explicitly');
      suggestions.push('🎨 Replace generic adjectives with specific, vivid details');
    }

    if (issues.length > 0) {
      suggestions.push('✍️ For each "telling" sentence, ask: What would a movie show instead?');
    }

    return suggestions;
  }

  /**
   * Generate showing examples for common scenarios
   */
  getShowingExamples(): { category: string; examples: Array<{ telling: string; showing: string }> }[] {
    return [
      {
        category: 'Emotions',
        examples: [
          {
            telling: 'I was nervous before the presentation.',
            showing: 'My palms were slick with sweat as I shuffled my note cards for the third time.'
          },
          {
            telling: 'She was very happy about her acceptance.',
            showing: 'She squealed and jumped up and down, nearly dropping her phone.'
          },
          {
            telling: 'I felt proud of my accomplishment.',
            showing: 'I couldn\'t stop smiling as I hung the medal on my wall.'
          }
        ]
      },
      {
        category: 'Character Traits',
        examples: [
          {
            telling: 'My coach was tough but caring.',
            showing: 'Coach Martinez made us run drills until our legs shook, but she always stayed late to help anyone who asked.'
          },
          {
            telling: 'My grandmother was wise.',
            showing: 'When I complained about my failed project, Grandma just smiled and asked, "What did the failure teach you?"'
          },
          {
            telling: 'I am a dedicated student.',
            showing: 'I spent every lunch period in the lab, repeating the experiment until the results were consistent.'
          }
        ]
      },
      {
        category: 'Settings',
        examples: [
          {
            telling: 'The library was old and beautiful.',
            showing: 'Dust motes danced in the sunlight streaming through the stained-glass windows, and the smell of aged paper filled the air.'
          },
          {
            telling: 'The stadium was loud.',
            showing: 'The crowd\'s roar vibrated through my chest, drowning out everything but the pounding of my heartbeat.'
          }
        ]
      },
      {
        category: 'Growth/Learning',
        examples: [
          {
            telling: 'I learned that failure is part of success.',
            showing: 'After my third rejected prototype, I stopped tearing up the drawings and started keeping them in a binder labeled "What Not To Do."'
          },
          {
            telling: 'This experience taught me patience.',
            showing: 'On day 47, when the seedling finally broke through the soil, I understood why Dad never rushed the garden.'
          }
        ]
      }
    ];
  }
}

/**
 * Singleton instance
 */
export const showVsTellAnalyzer = new ShowVsTellAnalyzer();
