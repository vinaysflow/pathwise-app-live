/**
 * Essay Analysis Types
 * Basic essay tools and tracking
 */

export interface Essay {
  id: string;
  schoolId: string;
  applicationId?: string;
  prompt: string;
  promptType: 'personal' | 'supplemental' | 'why-school' | 'why-major' | 'other';
  content: string;
  wordCount: number;
  characterCount: number;
  version: number;
  status: 'draft' | 'review' | 'revision' | 'final';
  createdDate: Date;
  lastUpdated: Date;
  notes?: string;
}

export interface EssayVersion {
  id: string;
  essayId: string;
  version: number;
  content: string;
  wordCount: number;
  timestamp: Date;
  notes?: string;
}

export interface EssayAnalysis {
  essayId: string;
  wordCount: number;
  characterCount: number;
  sentenceCount: number;
  paragraphCount: number;
  averageWordsPerSentence: number;
  readabilityScore: number;
  readabilityGrade: string;
  issues: EssayIssue[];
  suggestions: string[];
  strengths: string[];
}

export interface EssayIssue {
  type: 'length' | 'structure' | 'readability' | 'formatting' | 'other';
  severity: 'critical' | 'warning' | 'info';
  message: string;
  suggestion?: string;
}

export interface EssayPrompt {
  id: string;
  schoolName: string;
  promptText: string;
  type: 'personal' | 'supplemental' | 'why-school' | 'why-major' | 'other';
  wordLimit?: number;
  required: boolean;
}

export interface EssayStatistics {
  totalEssays: number;
  draftCount: number;
  reviewCount: number;
  finalCount: number;
  totalWords: number;
  averageWordCount: number;
  completionRate: number;
}

// Common essay prompts (examples)
export const COMMON_PROMPTS = {
  COMMON_APP_1: 'Some students have a background, identity, interest, or talent...',
  COMMON_APP_2: 'The lessons we take from obstacles we encounter...',
  COMMON_APP_3: 'Reflect on a time when you questioned or challenged a belief...',
  COMMON_APP_4: 'Reflect on something that someone has done for you...',
  COMMON_APP_5: 'Discuss an accomplishment, event, or realization...',
  COMMON_APP_6: 'Describe a topic, idea, or concept you find so engaging...',
  COMMON_APP_7: 'Share an essay on any topic of your choice...',
  WHY_SCHOOL: 'Why do you want to attend [School Name]?',
  WHY_MAJOR: 'Why are you interested in [Major]?',
  EXTRACURRICULAR: 'Please describe one of your activities...',
  DIVERSITY: 'How will you contribute to our diverse community?',
  CHALLENGE: 'Tell us about a challenge you faced and how you overcame it...',
} as const;

// Essay length guidelines
export const ESSAY_LIMITS = {
  COMMON_APP: 650,
  SUPPLEMENTAL_SHORT: 250,
  SUPPLEMENTAL_MEDIUM: 350,
  SUPPLEMENTAL_LONG: 500,
  ACTIVITIES: 150,
  MINIMUM: 100,
} as const;
