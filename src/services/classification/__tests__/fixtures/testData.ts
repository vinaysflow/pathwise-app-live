/**
 * Test Fixtures for Classification Engine
 *
 * Student profiles and school data for comprehensive testing
 */

import type { StudentProfile, School } from '../../types/Classification.types';

// ===== STUDENT PROFILES =====

export const perfectStudent: StudentProfile = {
  gpa: 4.0,
  satScore: 1600,
};

export const excellentStudent: StudentProfile = {
  gpa: 3.9,
  satScore: 1450,
};

export const strongStudent: StudentProfile = {
  gpa: 3.7,
  satScore: 1300,
};

export const averageStudent: StudentProfile = {
  gpa: 3.5,
  satScore: 1200,
};

export const belowAverageStudent: StudentProfile = {
  gpa: 3.2,
  satScore: 1100,
};

export const actStudent: StudentProfile = {
  gpa: 3.7,
  actScore: 30, // Converts to ~1800 → capped at 1600 equivalent
};

export const gpaOnlyStudent: StudentProfile = {
  gpa: 3.8,
};

export const weakStudent: StudentProfile = {
  gpa: 2.8,
  satScore: 950,
};

// ===== SCHOOL PROFILES =====

export const eliteSchool: School = {
  name: 'Elite University',
  acceptanceRate: 4,
  gpa25: 3.9,
  gpa75: 4.0,
  sat25: 1480,
  sat75: 1580,
};

export const highlySelectiveSchool: School = {
  name: 'Highly Selective University',
  acceptanceRate: 15,
  gpa25: 3.8,
  gpa75: 4.0,
  sat25: 1400,
  sat75: 1550,
};

export const competitiveSchool: School = {
  name: 'Competitive State University',
  acceptanceRate: 35,
  gpa25: 3.6,
  gpa75: 3.9,
  sat25: 1250,
  sat75: 1450,
};

export const moderateSchool: School = {
  name: 'Moderate University',
  acceptanceRate: 55,
  gpa25: 3.3,
  gpa75: 3.8,
  sat25: 1100,
  sat75: 1300,
};

export const accessibleSchool: School = {
  name: 'Accessible State College',
  acceptanceRate: 70,
  gpa25: 3.0,
  gpa75: 3.6,
  sat25: 1000,
  sat75: 1200,
};

export const safetySchool: School = {
  name: 'Safety College',
  acceptanceRate: 85,
  gpa25: 2.8,
  gpa75: 3.4,
  sat25: 950,
  sat75: 1150,
};

export const verySelectiveSchool: School = {
  name: 'Very Selective University',
  acceptanceRate: 8,
  gpa25: 3.85,
  gpa75: 4.0,
  sat25: 1450,
  sat75: 1570,
};

// School with missing data
export const incompleteSchool: School = {
  name: 'Incomplete Data University',
  acceptanceRate: 40,
};

// School with shorthand keys
export const shorthandSchool: School = {
  name: 'Shorthand University',
  ar: 50,
  g25: 3.4,
  g75: 3.9,
  sat25: 1150,
  sat75: 1350,
};

// ===== TEST PORTFOLIOS =====

export const balancedPortfolio: School[] = [
  safetySchool,
  accessibleSchool, // 2 safety
  moderateSchool,
  competitiveSchool,
  { ...competitiveSchool, name: 'Competitive University 2' },
  { ...competitiveSchool, name: 'Competitive University 3' },
  { ...competitiveSchool, name: 'Competitive University 4' }, // 5 match
  highlySelectiveSchool,
  verySelectiveSchool,
  eliteSchool, // 3 reach
];

export const reachHeavyPortfolio: School[] = [
  accessibleSchool, // 1 safety
  moderateSchool,
  competitiveSchool,
  { ...competitiveSchool, name: 'Competitive University 2' }, // 3 match
  highlySelectiveSchool,
  verySelectiveSchool,
  eliteSchool,
  { ...eliteSchool, name: 'Elite University 2' },
  { ...eliteSchool, name: 'Elite University 3' },
  { ...eliteSchool, name: 'Elite University 4' },
  { ...eliteSchool, name: 'Elite University 5' },
  { ...eliteSchool, name: 'Elite University 6' }, // 8 reach
];

export const safetyHeavyPortfolio: School[] = [
  safetySchool,
  { ...safetySchool, name: 'Safety College 2' },
  { ...safetySchool, name: 'Safety College 3' },
  { ...accessibleSchool, name: 'Accessible College 2' },
  { ...accessibleSchool, name: 'Accessible College 3' },
  { ...accessibleSchool, name: 'Accessible College 4' },
  { ...accessibleSchool, name: 'Accessible College 5' },
  { ...accessibleSchool, name: 'Accessible College 6' }, // 8 safety
  moderateSchool,
  competitiveSchool, // 2 match
  highlySelectiveSchool, // 1 reach
];

export const minimalPortfolio: School[] = [
  safetySchool, // 1 safety
  moderateSchool,
  competitiveSchool, // 2 match
  highlySelectiveSchool, // 1 reach
];

export const noSafetiesPortfolio: School[] = [
  moderateSchool,
  competitiveSchool,
  { ...competitiveSchool, name: 'Competitive University 2' },
  { ...competitiveSchool, name: 'Competitive University 3' },
  { ...competitiveSchool, name: 'Competitive University 4' },
  { ...competitiveSchool, name: 'Competitive University 5' }, // 6 match
  highlySelectiveSchool,
  verySelectiveSchool,
  eliteSchool,
  { ...eliteSchool, name: 'Elite University 2' }, // 4 reach
];
