/**
 * Test Helper Utilities
 * 
 * Common utilities for writing tests
 */

import type { StudentProfile } from '../../src/types/StudentProfile.types';
import type { School } from '../../src/services/matching/types/MatchingAlgorithm.types';

/**
 * Create a student profile with defaults
 */
export function createStudentProfile(overrides?: Partial<StudentProfile>): StudentProfile {
  return {
    satScore: 1200,
    gpa: 3.5,
    budget: 40000,
    familyIncome: '75k-110k',
    homeState: 'CA',
    major: ['Computer Science'],
    preferredSize: 'medium',
    preferredClassSize: 'small',
    firstGeneration: false,
    residency_country: 'US',
    ...overrides
  };
}

/**
 * Create a school with defaults
 */
export function createSchool(overrides?: Partial<School>): School {
  return {
    id: '1',
    name: 'Test University',
    stateCode: 'CA',
    city: 'Test City',
    type: 'private',
    acceptanceRate: 50,
    sat25: 1200,
    sat75: 1400,
    gpa25: 3.5,
    gpa75: 3.9,
    tuition: 50000,
    tuitionInState: 50000,
    tuitionOutState: 50000,
    averageNetPrice: 30000,
    graduationRate: 80,
    retentionRate: 90,
    strengths: ['Computer Science'],
    ...overrides
  };
}

/**
 * Wait for async operations
 */
export function wait(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Mock console methods for testing
 */
export function mockConsole() {
  const originalLog = console.log;
  const originalWarn = console.warn;
  const originalError = console.error;
  const logs: string[] = [];
  const warnings: string[] = [];
  const errors: string[] = [];

  console.log = (...args: any[]) => {
    logs.push(args.join(' '));
    originalLog(...args);
  };

  console.warn = (...args: any[]) => {
    warnings.push(args.join(' '));
    originalWarn(...args);
  };

  console.error = (...args: any[]) => {
    errors.push(args.join(' '));
    originalError(...args);
  };

  return {
    logs,
    warnings,
    errors,
    restore: () => {
      console.log = originalLog;
      console.warn = originalWarn;
      console.error = originalError;
    }
  };
}

/**
 * Assert score is in valid range
 */
export function assertScoreInRange(score: number, min: number, max: number, label: string = 'Score'): void {
  if (score < min || score > max) {
    throw new Error(`${label} ${score} is outside valid range [${min}, ${max}]`);
  }
}

/**
 * Assert score is approximately equal (within tolerance)
 */
export function assertScoreApproximatelyEqual(
  actual: number,
  expected: number,
  tolerance: number = 1,
  label: string = 'Score'
): void {
  if (Math.abs(actual - expected) > tolerance) {
    throw new Error(`${label} ${actual} is not approximately equal to ${expected} (tolerance: ${tolerance})`);
  }
}
