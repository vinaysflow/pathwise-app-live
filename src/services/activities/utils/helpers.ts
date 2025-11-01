/**
 * Activity Helper Utilities
 */

/**
 * Generate a unique ID
 */
export function generateId(): string {
  return `activity_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Calculate total hours committed to an activity
 */
export function calculateTotalHours(
  hoursPerWeek?: number,
  weeksPerYear?: number,
  yearsOfParticipation?: number
): number {
  if (!hoursPerWeek || !weeksPerYear || !yearsOfParticipation) {
    return 0;
  }
  return hoursPerWeek * weeksPerYear * yearsOfParticipation;
}

/**
 * Format time commitment as a string
 */
export function formatTimeCommitment(
  hoursPerWeek?: number,
  yearsOfParticipation?: number
): string {
  if (!hoursPerWeek && !yearsOfParticipation) {
    return 'Time not specified';
  }

  const parts: string[] = [];

  if (hoursPerWeek) {
    parts.push(`${hoursPerWeek} hrs/week`);
  }

  if (yearsOfParticipation) {
    const yearText = yearsOfParticipation === 1 ? 'year' : 'years';
    parts.push(`${yearsOfParticipation} ${yearText}`);
  }

  return parts.join(' for ');
}

/**
 * Format leadership role
 */
export function formatLeadership(
  hasLeadershipRole: boolean,
  leadershipTitle?: string
): string {
  if (!hasLeadershipRole) {
    return 'None';
  }
  return leadershipTitle || 'Yes';
}

/**
 * Clamp a number between min and max
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Calculate average
 */
export function average(numbers: number[]): number {
  if (numbers.length === 0) return 0;
  return numbers.reduce((sum, n) => sum + n, 0) / numbers.length;
}

/**
 * Sort activities by various criteria
 */
import type { Activity } from '../types';

export function sortByName(a: Activity, b: Activity): number {
  return a.name.localeCompare(b.name);
}

export function sortByHours(a: Activity, b: Activity): number {
  const hoursA = calculateTotalHours(a.hoursPerWeek, a.weeksPerYear, a.yearsOfParticipation);
  const hoursB = calculateTotalHours(b.hoursPerWeek, b.weeksPerYear, b.yearsOfParticipation);
  return hoursB - hoursA; // Descending
}

export function sortByYears(a: Activity, b: Activity): number {
  return (b.yearsOfParticipation || 0) - (a.yearsOfParticipation || 0); // Descending
}

export function sortByDate(a: Activity, b: Activity): number {
  return new Date(b.createdDate).getTime() - new Date(a.createdDate).getTime(); // Most recent first
}
