/**
 * National Benchmarks for School Data
 * 
 * Provides fallback data when school-specific data is unavailable.
 * Used by SmartDataAggregator for 5-tier fallback system.
 */

import type { School } from '../../../types/School.types';

/**
 * Benchmark data structure
 */
export interface BenchmarkData {
  sat25: number;
  sat75: number;
  gpa25: number;
  gpa75: number;
  confidence: number; // 0-1 (will be multiplied by 100)
  note: string;
}

/**
 * National benchmarks by school category
 */
export const NATIONAL_BENCHMARKS: Record<string, BenchmarkData> = {
  'ivy-league': {
    sat25: 1400,
    sat75: 1580,
    gpa25: 3.8,
    gpa75: 4.0,
    confidence: 0.35,
    note: 'Ivy League benchmarks - highly competitive'
  },
  'top-50': {
    sat25: 1300,
    sat75: 1500,
    gpa25: 3.6,
    gpa75: 3.9,
    confidence: 0.35,
    note: 'Top 50 national university benchmarks'
  },
  'top-100': {
    sat25: 1200,
    sat75: 1400,
    gpa25: 3.4,
    gpa75: 3.8,
    confidence: 0.35,
    note: 'Top 100 national university benchmarks'
  },
  'public': {
    sat25: 1100,
    sat75: 1300,
    gpa25: 3.2,
    gpa75: 3.7,
    confidence: 0.35,
    note: 'Public university benchmarks'
  },
  'private': {
    sat25: 1150,
    sat75: 1350,
    gpa25: 3.3,
    gpa75: 3.8,
    confidence: 0.35,
    note: 'Private university benchmarks'
  },
  'liberal-arts': {
    sat25: 1200,
    sat75: 1400,
    gpa25: 3.4,
    gpa75: 3.8,
    confidence: 0.35,
    note: 'Liberal arts college benchmarks'
  },
  'community-college': {
    sat25: 800,
    sat75: 1000,
    gpa25: 2.5,
    gpa75: 3.2,
    confidence: 0.35,
    note: 'Community college benchmarks'
  },
  'default': {
    sat25: 1100,
    sat75: 1300,
    gpa25: 3.2,
    gpa75: 3.7,
    confidence: 0.35,
    note: 'General college benchmarks - used when school category cannot be determined'
  }
};

/**
 * Get school category for benchmark lookup
 * 
 * @param school - School object
 * @returns Category string for benchmark lookup
 */
export function getSchoolCategory(school: School | null | undefined): string {
  if (!school) return 'default';

  // Check for Ivy League
  const ivyLeagueSchools = [
    'Harvard', 'Yale', 'Princeton', 'Columbia', 'Penn', 'Dartmouth', 
    'Brown', 'Cornell'
  ];
  if (ivyLeagueSchools.some(ivy => school.name?.includes(ivy))) {
    return 'ivy-league';
  }

  // Check ranking
  const ranking = (school as any).ranking || (school as any).rank;
  if (ranking) {
    if (ranking <= 10) return 'ivy-league';
    if (ranking <= 50) return 'top-50';
    if (ranking <= 100) return 'top-100';
  }

  // Check school type
  const schoolType = (school as any).school_type || (school as any).type;
  if (schoolType) {
    const typeLower = schoolType.toLowerCase();
    if (typeLower.includes('community')) return 'community-college';
    if (typeLower.includes('liberal') || typeLower.includes('arts')) return 'liberal-arts';
    if (typeLower.includes('public')) return 'public';
    if (typeLower.includes('private')) return 'private';
  }

  // Check if it's a public school (by name patterns or state)
  if (school.stateCode && !school.name?.includes('University')) {
    // State schools are typically public
    return 'public';
  }

  // Default fallback
  return 'default';
}
