/**
 * School Data Test Fixtures
 * 
 * Comprehensive test data sets for various school types
 */

import type { School } from '../../src/services/matching/types/MatchingAlgorithm.types';

/**
 * Elite university (MIT, Stanford)
 */
export const eliteUniversity: School = {
  id: '1',
  name: 'Massachusetts Institute of Technology',
  stateCode: 'MA',
  city: 'Cambridge',
  type: 'private',
  acceptanceRate: 7,
  sat25: 1500,
  sat75: 1570,
  gpa25: 3.9,
  gpa75: 4.0,
  tuition: 53790,
  tuitionInState: 53790,
  tuitionOutState: 53790,
  averageNetPrice: 30000,
  averageNetPriceByIncome: {
    '0-30000': 5000,
    '30001-48000': 8000,
    '48001-75000': 15000,
    '75001-110000': 25000,
    '110001+': 45000
  },
  medianEarnings10Yrs: 104700,
  graduationRate: 96,
  retentionRate: 99,
  strengths: ['Engineering', 'Computer Science', 'Mathematics'],
  careerOutcomes: {
    medianStartingSalary: 85000
  }
};

/**
 * State university (UC system)
 */
export const stateUniversity: School = {
  id: '2',
  name: 'University of California, Berkeley',
  stateCode: 'CA',
  city: 'Berkeley',
  type: 'public',
  acceptanceRate: 17,
  sat25: 1330,
  sat75: 1530,
  gpa25: 3.9,
  gpa75: 4.0,
  tuition: 14253,
  tuitionInState: 14253,
  tuitionOutState: 44206,
  averageNetPrice: 18000,
  averageNetPriceByIncome: {
    '0-30000': 8000,
    '30001-48000': 12000,
    '48001-75000': 18000,
    '75001-110000': 25000,
    '110001+': 35000
  },
  medianEarnings10Yrs: 75000,
  graduationRate: 92,
  retentionRate: 97,
  strengths: ['Engineering', 'Business', 'Computer Science'],
  careerOutcomes: {
    medianStartingSalary: 70000
  }
};

/**
 * Liberal arts college
 */
export const liberalArtsCollege: School = {
  id: '3',
  name: 'Amherst College',
  stateCode: 'MA',
  city: 'Amherst',
  type: 'private',
  acceptanceRate: 12,
  sat25: 1420,
  sat75: 1550,
  gpa25: 3.9,
  gpa75: 4.0,
  tuition: 60890,
  tuitionInState: 60890,
  tuitionOutState: 60890,
  averageNetPrice: 20000,
  averageNetPriceByIncome: {
    '0-30000': 5000,
    '30001-48000': 8000,
    '48001-75000': 15000,
    '75001-110000': 25000,
    '110001+': 50000
  },
  medianEarnings10Yrs: 65000,
  graduationRate: 95,
  retentionRate: 98,
  strengths: ['Liberal Arts', 'Humanities', 'Social Sciences'],
  careerOutcomes: {
    medianStartingSalary: 60000
  }
};

/**
 * Community college
 */
export const communityCollege: School = {
  id: '4',
  name: 'Santa Monica College',
  stateCode: 'CA',
  city: 'Santa Monica',
  type: 'public',
  acceptanceRate: 100,
  sat25: 800,
  sat75: 1200,
  gpa25: 2.5,
  gpa75: 3.5,
  tuition: 1200,
  tuitionInState: 1200,
  tuitionOutState: 8000,
  averageNetPrice: 5000,
  averageNetPriceByIncome: {
    '0-30000': 2000,
    '30001-48000': 3000,
    '48001-75000': 4000,
    '75001-110000': 5000,
    '110001+': 6000
  },
  medianEarnings10Yrs: 45000,
  graduationRate: 35,
  retentionRate: 70,
  strengths: ['General Education', 'Transfer Programs'],
  careerOutcomes: {
    medianStartingSalary: 40000
  }
};

/**
 * HBCU
 */
export const hbcu: School = {
  id: '5',
  name: 'Howard University',
  stateCode: 'DC',
  city: 'Washington',
  type: 'private',
  acceptanceRate: 35,
  sat25: 1130,
  sat75: 1280,
  gpa25: 3.4,
  gpa75: 3.9,
  tuition: 28170,
  tuitionInState: 28170,
  tuitionOutState: 28170,
  averageNetPrice: 25000,
  averageNetPriceByIncome: {
    '0-30000': 15000,
    '30001-48000': 18000,
    '48001-75000': 22000,
    '75001-110000': 28000,
    '110001+': 35000
  },
  medianEarnings10Yrs: 60000,
  graduationRate: 65,
  retentionRate: 85,
  strengths: ['Business', 'Health Sciences', 'Engineering'],
  careerOutcomes: {
    medianStartingSalary: 55000
  }
};

/**
 * Women's college
 */
export const womensCollege: School = {
  id: '6',
  name: 'Wellesley College',
  stateCode: 'MA',
  city: 'Wellesley',
  type: 'private',
  acceptanceRate: 20,
  sat25: 1400,
  sat75: 1540,
  gpa25: 3.9,
  gpa75: 4.0,
  tuition: 61200,
  tuitionInState: 61200,
  tuitionOutState: 61200,
  averageNetPrice: 22000,
  averageNetPriceByIncome: {
    '0-30000': 8000,
    '30001-48000': 12000,
    '48001-75000': 18000,
    '75001-110000': 25000,
    '110001+': 45000
  },
  medianEarnings10Yrs: 70000,
  graduationRate: 93,
  retentionRate: 97,
  strengths: ['Liberal Arts', 'Sciences', 'Social Sciences'],
  careerOutcomes: {
    medianStartingSalary: 65000
  }
};

/**
 * International-friendly school
 */
export const internationalFriendlySchool: School = {
  id: '7',
  name: 'New York University',
  stateCode: 'NY',
  city: 'New York',
  type: 'private',
  acceptanceRate: 16,
  sat25: 1350,
  sat75: 1530,
  gpa25: 3.7,
  gpa75: 3.9,
  tuition: 56500,
  tuitionInState: 56500,
  tuitionOutState: 56500,
  averageNetPrice: 35000,
  international_fee: 5000,
  toefl_required: true,
  toefl_min_score: 100,
  ielts_required: true,
  ielts_min_score: 7.5,
  averageNetPriceByIncome: {
    '0-30000': 15000,
    '30001-48000': 20000,
    '48001-75000': 28000,
    '75001-110000': 40000,
    '110001+': 55000
  },
  medianEarnings10Yrs: 70000,
  graduationRate: 85,
  retentionRate: 94,
  strengths: ['Business', 'Arts', 'International Studies'],
  careerOutcomes: {
    medianStartingSalary: 65000
  }
};

/**
 * Test-optional school
 */
export const testOptionalSchool: School = {
  id: '8',
  name: 'University of Chicago',
  stateCode: 'IL',
  city: 'Chicago',
  type: 'private',
  acceptanceRate: 6,
  sat25: 1500,
  sat75: 1570,
  gpa25: 3.9,
  gpa75: 4.0,
  tuition: 61926,
  tuitionInState: 61926,
  tuitionOutState: 61926,
  averageNetPrice: 30000,
  averageNetPriceByIncome: {
    '0-30000': 10000,
    '30001-48000': 15000,
    '48001-75000': 25000,
    '75001-110000': 35000,
    '110001+': 50000
  },
  medianEarnings10Yrs: 80000,
  graduationRate: 94,
  retentionRate: 99,
  strengths: ['Economics', 'Social Sciences', 'Mathematics'],
  careerOutcomes: {
    medianStartingSalary: 75000
  }
};

/**
 * Need-blind school
 */
export const needBlindSchool: School = {
  id: '9',
  name: 'Harvard University',
  stateCode: 'MA',
  city: 'Cambridge',
  type: 'private',
  acceptanceRate: 4,
  sat25: 1460,
  sat75: 1580,
  gpa25: 3.9,
  gpa75: 4.0,
  tuition: 54269,
  tuitionInState: 54269,
  tuitionOutState: 54269,
  averageNetPrice: 15000,
  averageNetPriceByIncome: {
    '0-30000': 0,
    '30001-48000': 3000,
    '48001-75000': 8000,
    '75001-110000': 15000,
    '110001+': 45000
  },
  medianEarnings10Yrs: 90000,
  graduationRate: 98,
  retentionRate: 99,
  strengths: ['All Fields'],
  careerOutcomes: {
    medianStartingSalary: 85000
  }
};
