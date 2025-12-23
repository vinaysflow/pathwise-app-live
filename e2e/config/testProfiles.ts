/**
 * E2E Test Profile Data
 *
 * CENTRALIZED TEST DATA:
 * - Consistent profiles across all E2E tests
 * - Easy to maintain and update
 * - Clearly named for their use cases
 *
 * USAGE:
 * import { CA_RESIDENT_PROFILE, HIGH_STATS_PROFILE } from '../config/testProfiles';
 * await fillQuickProfile(page, CA_RESIDENT_PROFILE);
 */

import type { QuickProfileData } from '../helpers/profileHelpers';

/**
 * California resident with strong academic profile
 * Use case: Testing in-state matching, residency badges
 */
export const CA_RESIDENT_PROFILE: QuickProfileData = {
  grade: '12th',
  state: 'CA',
  gpaRange: '3.5-3.9',
  testScoreRange: '1400+',
  budget: 'medium',
  majorInterests: ['tech', 'engineering']
};

/**
 * Texas resident with moderate profile
 * Use case: Testing out-of-state matching
 */
export const TX_RESIDENT_PROFILE: QuickProfileData = {
  grade: '11th',
  state: 'TX',
  gpaRange: '3.0-3.4',
  testScoreRange: '1200-1390',
  budget: 'low',
  majorInterests: ['business']
};

/**
 * High-stats student (top 10% profile)
 * Use case: Testing reach/match school recommendations
 */
export const HIGH_STATS_PROFILE: QuickProfileData = {
  grade: '12th',
  state: 'NY',
  gpaRange: '4.0+',
  testScoreRange: '1400+',
  budget: 'high',
  majorInterests: ['science', 'engineering']
};

/**
 * Student who hasn't taken standardized tests yet
 * Use case: Testing test-optional matching
 */
export const NO_TEST_SCORES_PROFILE: QuickProfileData = {
  grade: '11th',
  state: 'CA',
  gpaRange: '3.5-3.9',
  testScoreRange: 'not_taken',
  budget: 'medium',
  majorInterests: ['arts', 'education']
};

/**
 * Lower GPA student needing financial aid
 * Use case: Testing safety school recommendations, financial fit
 */
export const LOW_STATS_PROFILE: QuickProfileData = {
  grade: '12th',
  state: 'FL',
  gpaRange: '2.5-2.9',
  testScoreRange: '1000-1190',
  budget: 'low',
  majorInterests: ['undecided']
};

/**
 * Undecided student with moderate profile
 * Use case: Testing major-agnostic matching
 */
export const UNDECIDED_PROFILE: QuickProfileData = {
  grade: '11th',
  state: 'IL',
  gpaRange: '3.0-3.4',
  testScoreRange: '1200-1390',
  budget: 'medium',
  majorInterests: ['undecided']
};

/**
 * 9th grader (early planning)
 * Use case: Testing experience for younger students
 */
export const FRESHMAN_PROFILE: QuickProfileData = {
  grade: '9th',
  state: 'WA',
  gpaRange: '3.5-3.9',
  testScoreRange: 'not_taken',
  budget: 'medium',
  majorInterests: ['tech', 'science']
};

/**
 * Full pay student (no financial aid needed)
 * Use case: Testing non-aid focused matching
 */
export const FULL_PAY_PROFILE: QuickProfileData = {
  grade: '12th',
  state: 'MA',
  gpaRange: '3.5-3.9',
  testScoreRange: '1400+',
  budget: 'high',
  majorInterests: ['business', 'arts']
};

/**
 * Minimal valid profile (all required fields only)
 * Use case: Testing minimum data requirements
 */
export const MINIMAL_PROFILE: QuickProfileData = {
  grade: '12th',
  state: 'CA',
  gpaRange: '3.0-3.4',
  testScoreRange: 'not_taken',
  budget: 'medium',
  majorInterests: ['undecided']
};

/**
 * Health/Medical interest student
 * Use case: Testing major-specific recommendations
 */
export const HEALTH_CAREER_PROFILE: QuickProfileData = {
  grade: '12th',
  state: 'PA',
  gpaRange: '3.5-3.9',
  testScoreRange: '1400+',
  budget: 'medium',
  majorInterests: ['health', 'science']
};

/**
 * Multi-interest student
 * Use case: Testing recommendations with diverse interests
 */
export const MULTI_INTEREST_PROFILE: QuickProfileData = {
  grade: '11th',
  state: 'NC',
  gpaRange: '3.5-3.9',
  testScoreRange: '1200-1390',
  budget: 'medium',
  majorInterests: ['tech', 'business', 'arts']
};

/**
 * All available test profiles
 * Use case: Iteration testing across diverse profiles
 */
export const ALL_TEST_PROFILES = [
  CA_RESIDENT_PROFILE,
  TX_RESIDENT_PROFILE,
  HIGH_STATS_PROFILE,
  NO_TEST_SCORES_PROFILE,
  LOW_STATS_PROFILE,
  UNDECIDED_PROFILE,
  FRESHMAN_PROFILE,
  FULL_PAY_PROFILE,
  MINIMAL_PROFILE,
  HEALTH_CAREER_PROFILE,
  MULTI_INTEREST_PROFILE
];
