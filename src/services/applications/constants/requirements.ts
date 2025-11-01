/**
 * Default Requirements
 *
 * Standard application requirements for colleges.
 */

import type { ApplicationRequirement } from '../types';

/**
 * Default Application Requirements
 * Standard requirements for most college applications
 */
export const DEFAULT_REQUIREMENTS: Omit<ApplicationRequirement, 'id'>[] = [
  {
    name: 'Application Form',
    completed: false,
    required: true,
  },
  {
    name: 'Personal Essay',
    completed: false,
    required: true,
  },
  {
    name: 'Transcripts',
    completed: false,
    required: true,
  },
  {
    name: 'Test Scores (SAT/ACT)',
    completed: false,
    required: true,
  },
  {
    name: 'Letters of Recommendation',
    completed: false,
    required: true,
  },
];

/**
 * Optional Requirements
 * Common optional requirements that may be added
 */
export const OPTIONAL_REQUIREMENTS: Omit<ApplicationRequirement, 'id'>[] = [
  {
    name: 'Resume/CV',
    completed: false,
    required: false,
  },
  {
    name: 'Portfolio',
    completed: false,
    required: false,
  },
  {
    name: 'Interview',
    completed: false,
    required: false,
  },
  {
    name: 'Supplemental Essays',
    completed: false,
    required: false,
  },
  {
    name: 'Mid-Year Report',
    completed: false,
    required: false,
  },
  {
    name: 'Financial Aid Documents',
    completed: false,
    required: false,
  },
];

/**
 * Requirement Categories
 * Groups requirements by category for organization
 */
export const REQUIREMENT_CATEGORIES = {
  application: ['Application Form'],
  essays: ['Personal Essay', 'Supplemental Essays'],
  academic: ['Transcripts', 'Test Scores (SAT/ACT)', 'Mid-Year Report'],
  recommendations: ['Letters of Recommendation'],
  additional: ['Resume/CV', 'Portfolio', 'Interview'],
  financial: ['Financial Aid Documents'],
} as const;

/**
 * Requirement Name Mapping
 * Maps common requirement variations to standard names
 */
export const REQUIREMENT_NAME_MAPPING: Record<string, string> = {
  // Application form variations
  'application': 'Application Form',
  'application form': 'Application Form',
  'common app': 'Application Form',
  'coalition app': 'Application Form',
  'uc application': 'Application Form',

  // Essay variations
  'essay': 'Personal Essay',
  'personal statement': 'Personal Essay',
  'college essay': 'Personal Essay',
  'supplemental essay': 'Supplemental Essays',
  'supplemental essays': 'Supplemental Essays',
  'supplements': 'Supplemental Essays',

  // Transcript variations
  'transcript': 'Transcripts',
  'transcripts': 'Transcripts',
  'official transcript': 'Transcripts',
  'high school transcript': 'Transcripts',

  // Test score variations
  'test scores': 'Test Scores (SAT/ACT)',
  'sat': 'Test Scores (SAT/ACT)',
  'act': 'Test Scores (SAT/ACT)',
  'sat/act': 'Test Scores (SAT/ACT)',
  'standardized test scores': 'Test Scores (SAT/ACT)',

  // Recommendation variations
  'recommendation': 'Letters of Recommendation',
  'recommendations': 'Letters of Recommendation',
  'letter of recommendation': 'Letters of Recommendation',
  'letters of recommendation': 'Letters of Recommendation',
  'rec letter': 'Letters of Recommendation',
  'rec letters': 'Letters of Recommendation',
  'lors': 'Letters of Recommendation',

  // Resume variations
  'resume': 'Resume/CV',
  'cv': 'Resume/CV',
  'curriculum vitae': 'Resume/CV',
  'activities list': 'Resume/CV',

  // Portfolio variations
  'portfolio': 'Portfolio',
  'art portfolio': 'Portfolio',
  'music portfolio': 'Portfolio',
  'writing portfolio': 'Portfolio',

  // Interview variations
  'interview': 'Interview',
  'alumni interview': 'Interview',
  'admissions interview': 'Interview',

  // Financial aid variations
  'fafsa': 'Financial Aid Documents',
  'css profile': 'Financial Aid Documents',
  'financial aid': 'Financial Aid Documents',
  'financial aid forms': 'Financial Aid Documents',
};
