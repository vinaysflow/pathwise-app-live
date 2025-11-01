/**
 * Test Fixtures - Student Profiles
 *
 * Comprehensive set of student profiles for testing matching algorithm
 */

import type { StudentProfile } from '../../types';

/**
 * Perfect student - Maximum stats, unlimited budget
 */
export const perfectStudent: StudentProfile = {
  satScore: 1600,
  gpa: 4.0,
  budget: 120000,
  familyIncome: '110k+',
  homeState: 'CA',
  major: ['Computer Science', 'Mathematics'],
  careerEarningsGoal: 100000,
  preferredSize: 'medium',
  preferredClassSize: 'small',
  firstGeneration: false,
};

/**
 * High achiever - Strong stats, good budget
 */
export const highAchiever: StudentProfile = {
  satScore: 1500,
  gpa: 3.9,
  budget: 80000,
  familyIncome: '75k-110k',
  homeState: 'CA',
  major: ['Engineering'],
  careerEarningsGoal: 85000,
  preferredSize: 'large',
  preferredClassSize: 'medium',
  firstGeneration: false,
};

/**
 * Average student - Typical stats, moderate budget
 */
export const averageStudent: StudentProfile = {
  satScore: 1200,
  gpa: 3.5,
  budget: 50000,
  familyIncome: '48k-75k',
  homeState: 'TX',
  major: ['Business'],
  careerEarningsGoal: 60000,
  preferredSize: 'medium',
  preferredClassSize: 'medium',
  firstGeneration: false,
};

/**
 * Below average - Lower stats, limited budget
 */
export const belowAverageStudent: StudentProfile = {
  satScore: 1000,
  gpa: 3.0,
  budget: 30000,
  familyIncome: '30k-48k',
  homeState: 'FL',
  major: ['Liberal Arts'],
  careerEarningsGoal: 45000,
  preferredSize: 'small',
  preferredClassSize: 'small',
  firstGeneration: false,
};

/**
 * Low income - Good stats but very limited budget
 */
export const lowIncomeStudent: StudentProfile = {
  satScore: 1300,
  gpa: 3.7,
  budget: 15000,
  familyIncome: '0-30k',
  homeState: 'NY',
  major: ['Computer Science'],
  careerEarningsGoal: 70000,
  preferredSize: 'medium',
  preferredClassSize: 'small',
  firstGeneration: true,
};

/**
 * High income - Average stats, high budget
 */
export const highIncomeStudent: StudentProfile = {
  satScore: 1250,
  gpa: 3.6,
  budget: 110000,
  familyIncome: '110k+',
  homeState: 'MA',
  major: ['Business', 'Economics'],
  careerEarningsGoal: 80000,
  preferredSize: 'medium',
  preferredClassSize: 'large',
  firstGeneration: false,
};

/**
 * First generation - Typical stats, needs support
 */
export const firstGenStudent: StudentProfile = {
  satScore: 1150,
  gpa: 3.4,
  budget: 35000,
  familyIncome: '30k-48k',
  homeState: 'CA',
  major: ['Education'],
  careerEarningsGoal: 50000,
  preferredSize: 'small',
  preferredClassSize: 'small',
  firstGeneration: true,
};

/**
 * No SAT - Only GPA available (test-optional era)
 */
export const noSATStudent: StudentProfile = {
  gpa: 3.8,
  budget: 60000,
  familyIncome: '48k-75k',
  homeState: 'WA',
  major: ['Psychology'],
  careerEarningsGoal: 55000,
  preferredSize: 'medium',
  preferredClassSize: 'small',
  firstGeneration: false,
};

/**
 * No GPA - Only SAT available (alternative transcript)
 */
export const noGPAStudent: StudentProfile = {
  satScore: 1350,
  budget: 55000,
  familyIncome: '48k-75k',
  homeState: 'OR',
  major: ['Biology'],
  careerEarningsGoal: 65000,
  preferredSize: 'medium',
  preferredClassSize: 'medium',
  firstGeneration: false,
};

/**
 * STEM major - Engineering/CS focus
 */
export const stemStudent: StudentProfile = {
  satScore: 1400,
  gpa: 3.8,
  budget: 70000,
  familyIncome: '75k-110k',
  homeState: 'CA',
  major: ['Computer Science', 'Engineering', 'Mathematics'],
  careerEarningsGoal: 90000,
  preferredSize: 'large',
  preferredClassSize: 'medium',
  firstGeneration: false,
};

/**
 * Liberal arts major - Humanities focus
 */
export const liberalArtsStudent: StudentProfile = {
  satScore: 1300,
  gpa: 3.7,
  budget: 50000,
  familyIncome: '48k-75k',
  homeState: 'NY',
  major: ['English', 'History', 'Literature'],
  careerEarningsGoal: 50000,
  preferredSize: 'small',
  preferredClassSize: 'small',
  firstGeneration: false,
};

/**
 * Undecided major - No major specified
 */
export const undecidedStudent: StudentProfile = {
  satScore: 1250,
  gpa: 3.6,
  budget: 55000,
  familyIncome: '48k-75k',
  homeState: 'IL',
  careerEarningsGoal: 60000,
  preferredSize: 'medium',
  preferredClassSize: 'medium',
  firstGeneration: false,
};

/**
 * Small campus preference
 */
export const smallCampusStudent: StudentProfile = {
  satScore: 1280,
  gpa: 3.65,
  budget: 60000,
  familyIncome: '48k-75k',
  homeState: 'VT',
  major: ['Fine Arts'],
  careerEarningsGoal: 45000,
  preferredSize: 'small',
  preferredClassSize: 'small',
  firstGeneration: false,
};

/**
 * Large campus preference
 */
export const largeCampusStudent: StudentProfile = {
  satScore: 1220,
  gpa: 3.55,
  budget: 52000,
  familyIncome: '48k-75k',
  homeState: 'MI',
  major: ['Business'],
  careerEarningsGoal: 65000,
  preferredSize: 'large',
  preferredClassSize: 'large',
  firstGeneration: false,
};

/**
 * Minimal data student - Very sparse profile
 */
export const minimalDataStudent: StudentProfile = {
  satScore: 1200,
  gpa: 3.5,
  homeState: 'TX',
};

/**
 * All student profiles collection
 */
export const allStudentProfiles = {
  perfectStudent,
  highAchiever,
  averageStudent,
  belowAverageStudent,
  lowIncomeStudent,
  highIncomeStudent,
  firstGenStudent,
  noSATStudent,
  noGPAStudent,
  stemStudent,
  liberalArtsStudent,
  undecidedStudent,
  smallCampusStudent,
  largeCampusStudent,
  minimalDataStudent,
};
