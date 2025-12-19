/**
 * Application Helpers
 *
 * Utility functions for application management.
 */

import type { Application, ApplicationRequirement } from '../types';

/**
 * Generate a unique ID
 * Uses timestamp + random number for uniqueness
 */
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Calculate progress based on completed requirements
 * Returns percentage (0-100)
 */
export function calculateProgress(requirements: ApplicationRequirement[]): number {
  if (!requirements || requirements.length === 0) {
    return 0;
  }

  const completedCount = requirements.filter((req) => req.completed).length;
  return Math.round((completedCount / requirements.length) * 100);
}

/**
 * Calculate application completion rate
 * Percentage of requirements that are completed
 */
export function calculateCompletionRate(application: Application): number {
  return calculateProgress(application.requirements);
}

/**
 * Check if application is complete
 * All required requirements must be completed
 */
export function isApplicationComplete(application: Application): boolean {
  const requiredRequirements = application.requirements.filter((req) => req.required);

  if (requiredRequirements.length === 0) {
    return false;
  }

  return requiredRequirements.every((req) => req.completed);
}

/**
 * Get incomplete required requirements
 */
export function getIncompleteRequiredRequirements(
  application: Application
): ApplicationRequirement[] {
  return application.requirements.filter((req) => req.required && !req.completed);
}

/**
 * Calculate days until deadline
 * Returns negative number if overdue
 *
 * TIMEZONE FIX: Normalize both dates to UTC to avoid timezone-related off-by-one errors.
 * When new Date(deadline) parses "2023-01-01", it interprets as UTC midnight.
 * We must normalize "today" in UTC as well for consistent comparison.
 */
export function calculateDaysUntil(deadline: string): number {
  // Parse deadline as UTC date (YYYY-MM-DD format is always interpreted as UTC midnight)
  const deadlineDate = new Date(deadline + 'T00:00:00.000Z');

  // Get today's date in UTC, normalized to midnight
  const now = new Date();
  const today = new Date(Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
    0, 0, 0, 0
  ));

  // Calculate difference in milliseconds
  const diffMs = deadlineDate.getTime() - today.getTime();

  // Convert to days (use Math.round for consistent rounding)
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

  return diffDays;
}

/**
 * Check if deadline is overdue
 */
export function isDeadlineOverdue(deadline: string): boolean {
  return calculateDaysUntil(deadline) < 0;
}

/**
 * Check if deadline is today
 */
export function isDeadlineToday(deadline: string): boolean {
  return calculateDaysUntil(deadline) === 0;
}

/**
 * Calculate default deadline (3 months from today)
 */
export function calculateDefaultDeadline(): string {
  const deadline = new Date();
  deadline.setMonth(deadline.getMonth() + 3);
  return deadline.toISOString().split('T')[0];
}

/**
 * Normalize school name for comparison
 * Removes common suffixes and normalizes whitespace
 */
export function normalizeSchoolName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/university|college|institute/gi, '')
    .trim();
}

/**
 * Check if two school names are similar
 */
export function areSchoolNamesSimilar(name1: string, name2: string): boolean {
  const normalized1 = normalizeSchoolName(name1);
  const normalized2 = normalizeSchoolName(name2);

  return normalized1 === normalized2;
}

/**
 * Validate deadline date
 */
export function isValidDeadline(deadline: string): boolean {
  try {
    const date = new Date(deadline);
    return !isNaN(date.getTime()) && deadline.match(/^\d{4}-\d{2}-\d{2}$/) !== null;
  } catch {
    return false;
  }
}

/**
 * Format date for display
 */
export function formatDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return dateString;
  }
}

/**
 * Sort applications by deadline (earliest first)
 */
export function sortByDeadline(applications: Application[]): Application[] {
  return [...applications].sort((a, b) => {
    const dateA = new Date(a.primaryDeadline).getTime();
    const dateB = new Date(b.primaryDeadline).getTime();
    return dateA - dateB;
  });
}

/**
 * Sort applications by school name (A-Z)
 */
export function sortBySchoolName(applications: Application[]): Application[] {
  return [...applications].sort((a, b) =>
    a.schoolName.localeCompare(b.schoolName)
  );
}

/**
 * Sort applications by progress (lowest first)
 */
export function sortByProgress(applications: Application[]): Application[] {
  return [...applications].sort((a, b) => a.progress - b.progress);
}

/**
 * Sort applications by match percentage (highest first)
 */
export function sortByMatchPercentage(applications: Application[]): Application[] {
  return [...applications].sort((a, b) => b.matchPercentage - a.matchPercentage);
}
