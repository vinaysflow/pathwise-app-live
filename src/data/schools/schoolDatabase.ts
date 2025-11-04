import { School } from '@/components/school/types/School.types';

/**
 * School Database
 *
 * CRITICAL FINDING: Legacy code only contained 10 schools, not 170 as claimed
 * in comments. This is a starter database extracted from index.html.backup.
 *
 * Current: 10 top universities (Ivy League + top publics)
 * TODO: Expand to 100+ schools covering all tiers (reach, match, safety)
 *
 * Schools included:
 * - Princeton, MIT, Harvard, Stanford, Yale (Top 5)
 * - UCLA, Dartmouth, UC Berkeley, Rice, Vanderbilt (Top 10)
 *
 * Last extracted: 2025-11-01
 * Source: index.html.backup lines 16494-16504
 */
export const SCHOOL_DATABASE: School[] = [
  {
    name: 'Princeton University',
    location: 'Princeton, NJ',
    stateCode: 'NJ',
    acceptanceRate: 4,
    tuition: 62400,
    tuitionInState: 62400,
    tuitionOutState: 62400,
    size: 'Small',
    ranking: 1,
    type: 'Private',
    region: 'Northeast',
    urbanType: 'Suburban',
    strengths: ['Mathematics', 'Physics', 'Public Policy', 'Engineering', 'Humanities'],
    culture: ['Undergraduate Focus', 'Close Faculty Interaction', 'Academic Excellence'],
    features: ['Eating Clubs', 'Senior Thesis Requirement', 'No Graduate Business/Law Schools'],
    gpa25: 3.768,
    gpa75: 4,
    sat25: 1384,
    sat75: 1484,
    act25: 31,
    act75: 33,
    totalCostOfAttendance: 77400,
    averageNetPrice: 24960,
    averageNetPriceByIncome: {
      '0-30k': 6240,
      '30-48k': 18720,
      '48-75k': 37440,
      '75-110k': 49920,
      '110k+': 74880
    },
    fourYearGraduationRate: 108,
    sixYearGraduationRate: 113,
    yieldRate: 34,
    retentionRate: 95,
    studentFacultyRatio: '14',
    percentLiveOnCampus: 62,
    testOptional: false,
    needBlindAdmissions: true,
    meritAidAvailable: false,
    demonstratedInterestTracked: false,
    careerOutcomes: {
      medianSalary: 59200,
      employmentRate: 88
    },
    demographics: {
      firstGeneration: 38
    },
    dataCompleteness: 95
  },
  {
    name: 'Massachusetts Institute of Technology',
    location: 'Cambridge, MA',
    stateCode: 'MA',
    acceptanceRate: 4,
    tuition: 60156,
    tuitionInState: 60156,
    tuitionOutState: 60156,
    size: 'Small',
    ranking: 2,
    type: 'Private',
    region: 'Northeast',
    urbanType: 'Urban',
    strengths: ['Engineering', 'Computer Science', 'Physics', 'Mathematics', 'Economics'],
    culture: ['Innovation-Driven', 'Hands-On Learning', 'Collaborative Problem-Solving'],
    features: ['Cutting-Edge Research', 'Industry Partnerships', 'January Independent Activities Period'],
    gpa25: 3.768,
    gpa75: 4,
    sat25: 1384,
    sat75: 1484,
    act25: 31,
    act75: 33,
    totalCostOfAttendance: 75156,
    averageNetPrice: 24062,
    averageNetPriceByIncome: {
      '0-30k': 6016,
      '30-48k': 18047,
      '48-75k': 36094,
      '75-110k': 48125,
      '110k+': 72187
    },
    fourYearGraduationRate: 108,
    sixYearGraduationRate: 113,
    yieldRate: 50,
    retentionRate: 87,
    studentFacultyRatio: '15',
    percentLiveOnCampus: 41,
    testOptional: false,
    needBlindAdmissions: true,
    meritAidAvailable: false,
    demonstratedInterestTracked: false,
    careerOutcomes: {
      medianSalary: 59200,
      employmentRate: 90
    },
    demographics: {
      firstGeneration: 24
    },
    dataCompleteness: 95
  },
  {
    name: 'Harvard University',
    location: 'Cambridge, MA',
    stateCode: 'MA',
    acceptanceRate: 3.6,
    tuition: 64796,
    tuitionInState: 64796,
    tuitionOutState: 64796,
    size: 'Medium',
    ranking: 3,
    type: 'Private',
    region: 'Northeast',
    urbanType: 'Urban',
    strengths: ['Law', 'Business', 'Medicine', 'Government', 'Liberal Arts', 'Computer Science', 'Engineering'],
    culture: ['Intellectual Rigor', 'Leadership Development', 'Global Network'],
    features: ['Largest Academic Endowment', 'House System', 'Harvard Yard'],
    gpa25: 3.7712,
    gpa75: 4,
    sat25: 1385.6,
    sat75: 1485.6,
    act25: 31,
    act75: 33,
    totalCostOfAttendance: 79796,
    averageNetPrice: 25918,
    averageNetPriceByIncome: {
      '0-30k': 6480,
      '30-48k': 19439,
      '48-75k': 38878,
      '75-110k': 51837,
      '110k+': 77755
    },
    fourYearGraduationRate: 108,
    sixYearGraduationRate: 113,
    yieldRate: 41,
    retentionRate: 86,
    studentFacultyRatio: '12',
    percentLiveOnCampus: 56,
    testOptional: false,
    needBlindAdmissions: true,
    meritAidAvailable: false,
    demonstratedInterestTracked: false,
    careerOutcomes: {
      medianSalary: 59280,
      employmentRate: 89
    },
    demographics: {
      firstGeneration: 32
    },
    dataCompleteness: 95
  },
  {
    name: 'Stanford University',
    location: 'Stanford, CA',
    stateCode: 'CA',
    acceptanceRate: 3.9,
    tuition: 62484,
    tuitionInState: 62484,
    tuitionOutState: 62484,
    size: 'Medium',
    ranking: 4,
    type: 'Private',
    region: 'West',
    urbanType: 'Suburban',
    strengths: ['Engineering', 'Computer Science', 'Business', 'Entrepreneurship', 'Medicine'],
    culture: ['Entrepreneurial', 'Innovation', 'Interdisciplinary'],
    features: ['Silicon Valley Location', 'D.School', 'Quarter System'],
    gpa25: 3.7688,
    gpa75: 4,
    sat25: 1384.4,
    sat75: 1484.4,
    act25: 31,
    act75: 33,
    totalCostOfAttendance: 77484,
    averageNetPrice: 24994,
    averageNetPriceByIncome: {
      '0-30k': 6248,
      '30-48k': 18745,
      '48-75k': 37490,
      '75-110k': 49987,
      '110k+': 74981
    },
    fourYearGraduationRate: 108,
    sixYearGraduationRate: 113,
    yieldRate: 21,
    retentionRate: 87,
    studentFacultyRatio: '9',
    percentLiveOnCampus: 56,
    testOptional: false,
    needBlindAdmissions: true,
    meritAidAvailable: false,
    demonstratedInterestTracked: false,
    careerOutcomes: {
      medianSalary: 59220,
      employmentRate: 87
    },
    demographics: {
      firstGeneration: 13
    },
    dataCompleteness: 95
  },
  {
    name: 'Yale University',
    location: 'New Haven, CT',
    stateCode: 'CT',
    acceptanceRate: 4.6,
    tuition: 67250,
    tuitionInState: 67250,
    tuitionOutState: 67250,
    size: 'Medium',
    ranking: 5,
    type: 'Private',
    region: 'Northeast',
    urbanType: 'Urban',
    strengths: ['Law', 'Drama', 'Music', 'Humanities', 'History', 'Computer Science', 'Engineering'],
    culture: ['Arts-Focused', 'Residential College System', 'School Spirit'],
    features: ['Directed Studies Program', 'Yale Drama School', 'Grand Strategy Program'],
    gpa25: 3.7632,
    gpa75: 4,
    sat25: 1381.6,
    sat75: 1481.6,
    act25: 31,
    act75: 33,
    totalCostOfAttendance: 82250,
    averageNetPrice: 26900,
    averageNetPriceByIncome: {
      '0-30k': 6725,
      '30-48k': 20175,
      '48-75k': 40350,
      '75-110k': 53800,
      '110k+': 80700
    },
    fourYearGraduationRate: 108,
    sixYearGraduationRate: 113,
    yieldRate: 70,
    retentionRate: 90,
    studentFacultyRatio: '22',
    percentLiveOnCampus: 42,
    testOptional: false,
    needBlindAdmissions: true,
    meritAidAvailable: false,
    demonstratedInterestTracked: false,
    careerOutcomes: {
      medianSalary: 59080,
      employmentRate: 94
    },
    demographics: {
      firstGeneration: 34
    },
    dataCompleteness: 95
  },
  {
    name: 'University of California, Los Angeles',
    location: 'Los Angeles, CA',
    stateCode: 'CA',
    acceptanceRate: 58.9,
    tuition: 27709,
    tuitionInState: 9896,
    tuitionOutState: 27709,
    size: 'Small',
    ranking: 6,
    type: 'Public',
    region: 'West',
    urbanType: 'Urban',
    strengths: ['Chemistry', 'Theater', 'Business', 'Agriculture', 'Communications', 'Computer Science', 'Engineering'],
    culture: ['Collaborative', 'Entrepreneurial', 'Innovative'],
    features: ['Honor Code', 'Study Abroad', 'Career Services'],
    gpa25: 3.33,
    gpa75: 3.63,
    sat25: 1164,
    sat75: 1328,
    act25: 26,
    act75: 30,
    totalCostOfAttendance: 44955,
    averageNetPrice: 18801,
    averageNetPriceByIncome: {
      '0-30k': 1880,
      '30-48k': 5640,
      '48-75k': 11281,
      '75-110k': 15041,
      '110k+': 22561
    },
    fourYearGraduationRate: 81,
    sixYearGraduationRate: 86,
    yieldRate: 41,
    retentionRate: 94,
    studentFacultyRatio: '18',
    percentLiveOnCampus: 33,
    testOptional: true,
    needBlindAdmissions: false,
    meritAidAvailable: true,
    demonstratedInterestTracked: true,
    careerOutcomes: {
      medianSalary: 48520,
      employmentRate: 89
    },
    demographics: {
      firstGeneration: 15
    },
    dataCompleteness: 91
  },
  {
    name: 'Dartmouth College',
    location: 'Hanover, NH',
    stateCode: 'NH',
    acceptanceRate: 64.4,
    tuition: 17757,
    tuitionInState: 17757,
    tuitionOutState: 17757,
    size: 'Small',
    ranking: 7,
    type: 'Public',
    region: 'Northeast',
    urbanType: 'Rural',
    strengths: ['Liberal Arts', 'Theater', 'Medicine', 'Communications', 'Physics', 'Computer Science', 'Engineering'],
    culture: ['Arts-Focused', 'Progressive', 'Entrepreneurial'],
    features: ['Research Opportunities', 'Small Class Sizes', 'Career Services'],
    gpa25: 3.28,
    gpa75: 3.68,
    sat25: 1142,
    sat75: 1265,
    act25: 26,
    act75: 28,
    totalCostOfAttendance: 40869,
    averageNetPrice: 8858,
    averageNetPriceByIncome: {
      '0-30k': 886,
      '30-48k': 2657,
      '48-75k': 5315,
      '75-110k': 7086,
      '110k+': 10630
    },
    fourYearGraduationRate: 78,
    sixYearGraduationRate: 89,
    yieldRate: 44,
    retentionRate: 83,
    studentFacultyRatio: '14',
    percentLiveOnCampus: 66,
    testOptional: true,
    needBlindAdmissions: false,
    meritAidAvailable: true,
    demonstratedInterestTracked: true,
    careerOutcomes: {
      medianSalary: 50521,
      employmentRate: 89
    },
    demographics: {
      firstGeneration: 16
    },
    dataCompleteness: 92
  },
  {
    name: 'University of California, Berkeley',
    location: 'Berkeley, CA',
    stateCode: 'CA',
    acceptanceRate: 26.2,
    tuition: 50987,
    tuitionInState: 9896,
    tuitionOutState: 27709,
    size: 'Small',
    ranking: 8,
    type: 'Private',
    region: 'West',
    urbanType: 'Suburban',
    strengths: ['Computer Science', 'Business', 'Communications', 'Biology', 'Music'],
    culture: ['Research-Focused', 'Arts-Focused', 'Collaborative'],
    features: ['Study Abroad', 'Honor Code', 'Internship Programs'],
    gpa25: 3.59,
    gpa75: 3.9,
    sat25: 1295,
    sat75: 1395,
    act25: 29,
    act75: 31,
    totalCostOfAttendance: 68425,
    averageNetPrice: 22540,
    averageNetPriceByIncome: {
      '0-30k': 2254,
      '30-48k': 6762,
      '48-75k': 13524,
      '75-110k': 18032,
      '110k+': 27048
    },
    fourYearGraduationRate: 95,
    sixYearGraduationRate: 100,
    yieldRate: 80,
    retentionRate: 100,
    studentFacultyRatio: '19',
    percentLiveOnCampus: 66,
    testOptional: false,
    needBlindAdmissions: true,
    meritAidAvailable: false,
    demonstratedInterestTracked: false,
    careerOutcomes: {
      medianSalary: 54873,
      employmentRate: 87
    },
    demographics: {
      firstGeneration: 12
    },
    dataCompleteness: 88
  },
  {
    name: 'Rice University',
    location: 'Houston, TX',
    stateCode: 'TX',
    acceptanceRate: 52,
    tuition: 19247,
    tuitionInState: 19247,
    tuitionOutState: 19247,
    size: 'Small',
    ranking: 9,
    type: 'Public',
    region: 'South',
    urbanType: 'Urban',
    strengths: ['Agriculture', 'Physics', 'Engineering', 'Business', 'Chemistry', 'Computer Science'],
    culture: ['Traditional', 'Diverse', 'Service-Oriented'],
    features: ['Beautiful Campus', 'Honor Code', 'Division I Athletics'],
    gpa25: 3.38,
    gpa75: 3.78,
    sat25: 1192,
    sat75: 1361,
    act25: 27,
    act75: 29,
    totalCostOfAttendance: 37138,
    averageNetPrice: 6850,
    averageNetPriceByIncome: {
      '0-30k': 685,
      '30-48k': 2055,
      '48-75k': 4110,
      '75-110k': 5480,
      '110k+': 8220
    },
    fourYearGraduationRate: 84,
    sixYearGraduationRate: 92,
    yieldRate: 46,
    retentionRate: 96,
    studentFacultyRatio: '20',
    percentLiveOnCampus: 34,
    testOptional: true,
    needBlindAdmissions: false,
    meritAidAvailable: true,
    demonstratedInterestTracked: true,
    careerOutcomes: {
      medianSalary: 54468,
      employmentRate: 89
    },
    demographics: {
      firstGeneration: 28
    },
    dataCompleteness: 82
  },
  {
    name: 'Vanderbilt University',
    location: 'Nashville, TN',
    stateCode: 'TN',
    acceptanceRate: 25.1,
    tuition: 62939,
    tuitionInState: 63946,
    tuitionOutState: 63946,
    size: 'Small',
    ranking: 10,
    type: 'Private',
    region: 'South',
    urbanType: 'Urban',
    strengths: ['Chemistry', 'History', 'Biology', 'Business', 'Engineering', 'Computer Science'],
    culture: ['Research-Focused', 'Entrepreneurial', 'Arts-Focused'],
    features: ['Beautiful Campus', 'Division I Athletics', 'Career Services'],
    gpa25: 3.6,
    gpa75: 3.92,
    sat25: 1299,
    sat75: 1418,
    act25: 29,
    act75: 31,
    totalCostOfAttendance: 85911,
    averageNetPrice: 34192,
    averageNetPriceByIncome: {
      '0-30k': 3419,
      '30-48k': 10258,
      '48-75k': 20515,
      '75-110k': 27354,
      '110k+': 41030
    },
    fourYearGraduationRate: 95,
    sixYearGraduationRate: 100,
    yieldRate: 21,
    retentionRate: 100,
    studentFacultyRatio: '16',
    percentLiveOnCampus: 67,
    testOptional: false,
    needBlindAdmissions: true,
    meritAidAvailable: false,
    demonstratedInterestTracked: false,
    careerOutcomes: {
      medianSalary: 63845,
      employmentRate: 91
    },
    demographics: {
      firstGeneration: 18
    },
    dataCompleteness: 80
  }
];

/**
 * Get school by name (case-insensitive)
 */
export function getSchoolByName(name: string): School | undefined {
  return SCHOOL_DATABASE.find(s => s.name.toLowerCase() === name.toLowerCase());
}

/**
 * Get schools by state code
 */
export function getSchoolsByState(stateCode: string): School[] {
  return SCHOOL_DATABASE.filter(s => s.stateCode === stateCode);
}

/**
 * Get schools by type (Public/Private)
 */
export function getSchoolsByType(type: 'Public' | 'Private'): School[] {
  return SCHOOL_DATABASE.filter(s => s.type === type);
}

/**
 * Search schools by name or location
 */
export function searchSchools(query: string): School[] {
  const lowerQuery = query.toLowerCase();
  return SCHOOL_DATABASE.filter(s =>
    s.name.toLowerCase().includes(lowerQuery) ||
    s.location?.toLowerCase().includes(lowerQuery)
  );
}

/**
 * Get schools by ranking range
 */
export function getSchoolsByRanking(minRank: number, maxRank: number): School[] {
  return SCHOOL_DATABASE.filter(s =>
    s.ranking && s.ranking >= minRank && s.ranking <= maxRank
  ).sort((a, b) => (a.ranking || 0) - (b.ranking || 0));
}

/**
 * Get all schools sorted by ranking
 */
export function getSchoolsByRankingAsc(): School[] {
  return [...SCHOOL_DATABASE].sort((a, b) => (a.ranking || 999) - (b.ranking || 999));
}

/**
 * Database statistics
 */
export const SCHOOL_DATABASE_STATS = {
  total: SCHOOL_DATABASE.length,
  byType: {
    public: SCHOOL_DATABASE.filter(s => s.type === 'Public').length,
    private: SCHOOL_DATABASE.filter(s => s.type === 'Private').length
  },
  byRegion: SCHOOL_DATABASE.reduce((acc, s) => {
    const region = s.region || 'Unknown';
    acc[region] = (acc[region] || 0) + 1;
    return acc;
  }, {} as Record<string, number>),
  averageAcceptanceRate: Math.round(
    (SCHOOL_DATABASE.reduce((sum, s) => sum + (s.acceptanceRate || 0), 0) / SCHOOL_DATABASE.length) * 10
  ) / 10
};
