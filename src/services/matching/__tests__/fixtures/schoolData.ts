/**
 * Test Fixtures - School Data
 *
 * Comprehensive set of school profiles for testing matching algorithm
 */

import type { School } from '../../types';

/**
 * Elite school - Stanford/MIT-like
 */
export const eliteSchool: School = {
  name: 'Elite University',
  location: 'Palo Alto, CA',
  type: 'Private',
  // Academic
  sat25: 1480,
  sat75: 1580,
  gpa25: 3.9,
  gpa75: 4.0,
  acceptanceRate: 4,
  // Financial
  stateCode: 'CA',
  tuition: 60000,
  tuitionInState: 60000,
  tuitionOutState: 60000,
  averageNetPrice: 25000,
  averageNetPriceByIncome: {
    '0-30k': 5000,
    '30k-48k': 8000,
    '48k-75k': 15000,
    '75k-110k': 25000,
    '110k+': 45000,
  },
  // Program
  strengths: ['Computer Science', 'Engineering', 'Business', 'Medicine'],
  careerOutcomes: {
    medianStartingSalary: 95000,
  },
  // Campus
  size: 'medium',
  studentFacultyRatio: 5,
  demographics: {
    firstGeneration: 18,
    pellGrantRecipients: 20,
  },
  // Outcomes
  fourYearGraduationRate: 92,
  dataQualityScore: 100,
};

/**
 * Public Ivy (In-State) - UC Berkeley-like
 */
export const publicIvyInState: School = {
  name: 'Public Ivy University',
  location: 'Berkeley, CA',
  type: 'Public',
  // Academic
  sat25: 1330,
  sat75: 1530,
  gpa25: 3.9,
  gpa75: 4.0,
  acceptanceRate: 15,
  // Financial
  stateCode: 'CA',
  tuition: 45000,
  tuitionInState: 15000,
  tuitionOutState: 45000,
  averageNetPrice: 18000,
  averageNetPriceByIncome: {
    '0-30k': 6000,
    '30k-48k': 10000,
    '48k-75k': 14000,
    '75k-110k': 20000,
    '110k+': 35000,
  },
  // Program
  strengths: ['Engineering', 'Computer Science', 'Business', 'Biology'],
  careerOutcomes: {
    medianStartingSalary: 85000,
  },
  // Campus
  size: 'large',
  studentFacultyRatio: 18,
  demographics: {
    firstGeneration: 30,
    pellGrantRecipients: 35,
  },
  // Outcomes
  fourYearGraduationRate: 85,
  dataQualityScore: 95,
};

/**
 * Public Ivy (Out-of-State) - Same school, different state student
 */
export const publicIvyOutState: School = {
  ...publicIvyInState,
  stateCode: 'TX', // Different state for out-of-state testing
};

/**
 * Private mid-tier school
 */
export const privateMidTier: School = {
  name: 'Private University',
  location: 'Boston, MA',
  type: 'Private',
  // Academic
  sat25: 1250,
  sat75: 1420,
  gpa25: 3.6,
  gpa75: 3.9,
  acceptanceRate: 35,
  // Financial
  stateCode: 'MA',
  tuition: 55000,
  tuitionInState: 55000,
  tuitionOutState: 55000,
  averageNetPrice: 35000,
  averageNetPriceByIncome: {
    '0-30k': 12000,
    '30k-48k': 18000,
    '48k-75k': 25000,
    '75k-110k': 35000,
    '110k+': 50000,
  },
  // Program
  strengths: ['Business', 'Communications', 'Psychology'],
  careerOutcomes: {
    medianStartingSalary: 65000,
  },
  // Campus
  size: 'medium',
  studentFacultyRatio: 12,
  demographics: {
    firstGeneration: 22,
    pellGrantRecipients: 25,
  },
  // Outcomes
  fourYearGraduationRate: 78,
  dataQualityScore: 90,
};

/**
 * State school - Accessible public university
 */
export const stateSchool: School = {
  name: 'State University',
  location: 'Austin, TX',
  type: 'Public',
  // Academic
  sat25: 1100,
  sat75: 1300,
  gpa25: 3.3,
  gpa75: 3.8,
  acceptanceRate: 60,
  // Financial
  stateCode: 'TX',
  tuition: 35000,
  tuitionInState: 12000,
  tuitionOutState: 35000,
  averageNetPrice: 15000,
  averageNetPriceByIncome: {
    '0-30k': 8000,
    '30k-48k': 11000,
    '48k-75k': 14000,
    '75k-110k': 18000,
    '110k+': 28000,
  },
  // Program
  strengths: ['Business', 'Education', 'Liberal Arts'],
  careerOutcomes: {
    medianStartingSalary: 55000,
  },
  // Campus
  size: 'large',
  studentFacultyRatio: 20,
  demographics: {
    firstGeneration: 35,
    pellGrantRecipients: 40,
  },
  // Outcomes
  fourYearGraduationRate: 65,
  dataQualityScore: 85,
};

/**
 * Safety school - High acceptance, accessible
 */
export const safetySchool: School = {
  name: 'Community College',
  location: 'Tampa, FL',
  type: 'Public',
  // Academic
  sat25: 950,
  sat75: 1150,
  gpa25: 2.8,
  gpa75: 3.5,
  acceptanceRate: 85,
  // Financial
  stateCode: 'FL',
  tuition: 25000,
  tuitionInState: 8000,
  tuitionOutState: 25000,
  averageNetPrice: 10000,
  averageNetPriceByIncome: {
    '0-30k': 5000,
    '30k-48k': 7000,
    '48k-75k': 9000,
    '75k-110k': 12000,
    '110k+': 20000,
  },
  // Program
  strengths: ['General Studies', 'Education'],
  careerOutcomes: {
    medianStartingSalary: 40000,
  },
  // Campus
  size: 'small',
  studentFacultyRatio: 22,
  demographics: {
    firstGeneration: 45,
    pellGrantRecipients: 50,
  },
  // Outcomes
  fourYearGraduationRate: 45,
  dataQualityScore: 75,
};

/**
 * STEM-focused school - MIT/Caltech-like
 */
export const stemFocusedSchool: School = {
  name: 'Tech Institute',
  location: 'Cambridge, MA',
  type: 'Private',
  // Academic
  sat25: 1500,
  sat75: 1590,
  gpa25: 3.95,
  gpa75: 4.0,
  acceptanceRate: 7,
  // Financial
  stateCode: 'MA',
  tuition: 58000,
  tuitionInState: 58000,
  tuitionOutState: 58000,
  averageNetPrice: 22000,
  averageNetPriceByIncome: {
    '0-30k': 4000,
    '30k-48k': 7000,
    '48k-75k': 12000,
    '75k-110k': 22000,
    '110k+': 42000,
  },
  // Program
  strengths: [
    'Computer Science',
    'Engineering',
    'Mathematics',
    'Physics',
    'Data Science',
  ],
  careerOutcomes: {
    medianStartingSalary: 105000,
  },
  // Campus
  size: 'small',
  studentFacultyRatio: 3,
  demographics: {
    firstGeneration: 15,
    pellGrantRecipients: 18,
  },
  // Outcomes
  fourYearGraduationRate: 94,
  dataQualityScore: 100,
};

/**
 * Liberal arts college
 */
export const liberalArtsCollege: School = {
  name: 'Liberal Arts College',
  location: 'Williamstown, MA',
  type: 'Private',
  // Academic
  sat25: 1380,
  sat75: 1530,
  gpa25: 3.8,
  gpa75: 4.0,
  acceptanceRate: 12,
  // Financial
  stateCode: 'MA',
  tuition: 60000,
  tuitionInState: 60000,
  tuitionOutState: 60000,
  averageNetPrice: 28000,
  averageNetPriceByIncome: {
    '0-30k': 6000,
    '30k-48k': 10000,
    '48k-75k': 18000,
    '75k-110k': 28000,
    '110k+': 48000,
  },
  // Program
  strengths: ['Literature', 'History', 'Fine Arts', 'Philosophy', 'Psychology'],
  careerOutcomes: {
    medianStartingSalary: 55000,
  },
  // Campus
  size: 'small',
  studentFacultyRatio: 6,
  demographics: {
    firstGeneration: 16,
    pellGrantRecipients: 20,
  },
  // Outcomes
  fourYearGraduationRate: 88,
  dataQualityScore: 95,
};

/**
 * Missing data school - 50% incomplete
 */
export const missingDataSchool: School = {
  name: 'Incomplete Data University',
  location: 'City, ST',
  type: 'Public',
  // Only partial academic data
  sat25: 1200,
  gpa25: 3.5,
  // No financial data
  // No program data
  // No campus data
  // No outcomes data
  dataQualityScore: 50,
};

/**
 * Complete data school - 100% present
 */
export const completeDataSchool: School = {
  name: 'Complete Data University',
  location: 'Seattle, WA',
  type: 'Public',
  // Academic
  sat25: 1250,
  sat75: 1400,
  gpa25: 3.6,
  gpa75: 3.9,
  acceptanceRate: 45,
  testOptional: false,
  // Financial
  stateCode: 'WA',
  tuition: 40000,
  tuitionInState: 12000,
  tuitionOutState: 40000,
  averageNetPrice: 16000,
  averageNetPriceByIncome: {
    '0-30k': 7000,
    '30k-48k': 10000,
    '48k-75k': 13000,
    '75k-110k': 18000,
    '110k+': 30000,
  },
  needBlindAdmissions: true,
  meritAidAvailable: true,
  // Program
  strengths: ['Computer Science', 'Business', 'Engineering', 'Biology'],
  careerOutcomes: {
    medianStartingSalary: 72000,
    employmentRate: 92,
  },
  // Campus
  size: 'large',
  studentFacultyRatio: 15,
  demographics: {
    firstGeneration: 28,
    pellGrantRecipients: 32,
  },
  // Outcomes
  fourYearGraduationRate: 75,
  sixYearGraduationRate: 84,
  retentionRate: 92,
  dataQualityScore: 100,
};

/**
 * All school profiles collection
 */
export const allSchoolProfiles = {
  eliteSchool,
  publicIvyInState,
  publicIvyOutState,
  privateMidTier,
  stateSchool,
  safetySchool,
  stemFocusedSchool,
  liberalArtsCollege,
  missingDataSchool,
  completeDataSchool,
};
