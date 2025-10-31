/**
 * generateCollegeDeadlines
 *
 * Generates college application deadlines from matched schools
 */

import type { School, Deadline } from './CalendarIntegration.types';
import { DEADLINE_TYPES } from './CalendarIntegration.types';

/**
 * Generate college application deadlines from a list of matched schools
 *
 * @param matchedSchools - Array of schools to generate deadlines for
 * @returns Array of deadline objects sorted chronologically
 */
export function generateCollegeDeadlines(matchedSchools: School[]): Deadline[] {
  const deadlines: Deadline[] = [];
  const currentYear = new Date().getFullYear();

  matchedSchools.forEach(school => {
    // Generate all deadline types for this school
    Object.values(DEADLINE_TYPES).forEach(deadlineType => {
      const year = deadlineType.nextYear ? currentYear + 1 : currentYear;
      const date = `${year}-${deadlineType.monthDay}`;

      deadlines.push({
        school: school.name,
        type: deadlineType.type,
        date,
        description: deadlineType.description,
        priority: deadlineType.priority
      });
    });
  });

  // Sort deadlines chronologically
  return deadlines.sort((a, b) => {
    const dateA = new Date(a.date);
    const dateB = new Date(b.date);
    return dateA.getTime() - dateB.getTime();
  });
}
