/**
 * Student Profile Test Fixtures
 * 
 * Comprehensive test data sets for various student profiles
 */

import type { StudentProfile } from '../../src/types/StudentProfile.types';

/**
 * Perfect student - all high scores
 */
export const perfectStudent: StudentProfile = {
  satScore: 1600,
  actScore: 36,
  gpa: 4.0,
  budget: 60000,
  familyIncome: '110k+',
  homeState: 'CA',
  major: ['Computer Science'],
  preferredSize: 'medium',
  preferredClassSize: 'small',
  firstGeneration: false,
  residency_country: 'US'
};

/**
 * Average student - middle scores
 */
export const averageStudent: StudentProfile = {
  satScore: 1200,
  actScore: 25,
  gpa: 3.5,
  budget: 40000,
  familyIncome: '75k-110k',
  homeState: 'TX',
  major: ['Business'],
  preferredSize: 'large',
  preferredClassSize: 'medium',
  firstGeneration: false,
  residency_country: 'US'
};

/**
 * Low-achieving student - low scores
 */
export const lowAchievingStudent: StudentProfile = {
  satScore: 900,
  actScore: 18,
  gpa: 2.5,
  budget: 20000,
  familyIncome: '0-30k',
  homeState: 'FL',
  major: ['Undecided'],
  preferredSize: 'medium',
  preferredClassSize: 'large',
  firstGeneration: true,
  residency_country: 'US'
};

/**
 * Test-optional student - no SAT/ACT
 */
export const testOptionalStudent: StudentProfile = {
  gpa: 3.8,
  budget: 50000,
  familyIncome: '75k-110k',
  homeState: 'NY',
  major: ['Psychology'],
  preferredSize: 'medium',
  preferredClassSize: 'small',
  firstGeneration: false,
  residency_country: 'US'
};

/**
 * First-generation student
 */
export const firstGenStudent: StudentProfile = {
  satScore: 1250,
  gpa: 3.6,
  budget: 30000,
  familyIncome: '48k-75k',
  homeState: 'IL',
  major: ['Engineering'],
  preferredSize: 'large',
  preferredClassSize: 'medium',
  firstGeneration: true,
  residency_country: 'US'
};

/**
 * Low-income student
 */
export const lowIncomeStudent: StudentProfile = {
  satScore: 1300,
  gpa: 3.7,
  budget: 15000,
  familyIncome: '0-30k',
  homeState: 'CA',
  major: ['Education'],
  preferredSize: 'medium',
  preferredClassSize: 'small',
  firstGeneration: true,
  residency_country: 'US'
};

/**
 * High-income student
 */
export const highIncomeStudent: StudentProfile = {
  satScore: 1450,
  gpa: 3.9,
  budget: 80000,
  familyIncome: '110k+',
  homeState: 'MA',
  major: ['Pre-Med'],
  preferredSize: 'small',
  preferredClassSize: 'small',
  firstGeneration: false,
  residency_country: 'US'
};

/**
 * International student (India)
 */
export const indiaStudent: StudentProfile = {
  satScore: 1400,
  gpa: 3.8,
  budget: 50000,
  familyIncome: '75k-110k',
  homeState: 'India',
  major: ['Computer Science'],
  preferredSize: 'medium',
  preferredClassSize: 'small',
  firstGeneration: false,
  residency_country: 'India',
  toefl_score: 95,
  target_toefl_score: 100,
  ielts_score: 7.0,
  target_ielts_score: 7.5
};

/**
 * Grade 9 student
 */
export const grade9Student: StudentProfile = {
  gpa: 3.5,
  budget: 40000,
  familyIncome: '48k-75k',
  homeState: 'CA',
  major: ['Undecided'],
  preferredSize: 'medium',
  preferredClassSize: 'medium',
  firstGeneration: false,
  residency_country: 'US'
};

/**
 * Grade 10 student
 */
export const grade10Student: StudentProfile = {
  gpa: 3.6,
  budget: 40000,
  familyIncome: '48k-75k',
  homeState: 'TX',
  major: ['Business'],
  preferredSize: 'large',
  preferredClassSize: 'medium',
  firstGeneration: false,
  residency_country: 'US'
};

/**
 * Grade 11 student
 */
export const grade11Student: StudentProfile = {
  satScore: 1200,
  gpa: 3.7,
  budget: 50000,
  familyIncome: '75k-110k',
  homeState: 'NY',
  major: ['Engineering'],
  preferredSize: 'medium',
  preferredClassSize: 'small',
  firstGeneration: false,
  residency_country: 'US'
};

/**
 * Grade 12 student
 */
export const grade12Student: StudentProfile = {
  satScore: 1350,
  gpa: 3.8,
  budget: 60000,
  familyIncome: '75k-110k',
  homeState: 'CA',
  major: ['Computer Science'],
  preferredSize: 'medium',
  preferredClassSize: 'small',
  firstGeneration: false,
  residency_country: 'US'
};
