/**
 * Sort By Date Utility
 *
 * Sorts arrays of objects by date field
 */

/**
 * Sort order type
 */
export type SortOrder = 'asc' | 'desc';

/**
 * Sorts an array by date field
 *
 * @param items - Array of items to sort
 * @param dateField - Name of the date field to sort by
 * @param order - Sort order ('asc' or 'desc', default: 'desc')
 * @returns Sorted array (does not mutate original)
 *
 * @example
 * sortByDate(items, 'createdAt') // Latest first
 * sortByDate(items, 'deadline', 'asc') // Earliest first
 */
export function sortByDate<T extends Record<string, any>>(
  items: T[],
  dateField: keyof T,
  order: SortOrder = 'desc'
): T[] {
  if (!items || items.length === 0) {
    return [];
  }

  return [...items].sort((a, b) => {
    const dateA = a[dateField];
    const dateB = b[dateField];

    // Handle null/undefined dates
    if (!dateA && !dateB) return 0;
    if (!dateA) return order === 'asc' ? 1 : -1;
    if (!dateB) return order === 'asc' ? -1 : 1;

    // Convert to Date objects
    const timeA = new Date(dateA).getTime();
    const timeB = new Date(dateB).getTime();

    // Handle invalid dates
    if (isNaN(timeA) && isNaN(timeB)) return 0;
    if (isNaN(timeA)) return order === 'asc' ? 1 : -1;
    if (isNaN(timeB)) return order === 'asc' ? -1 : 1;

    return order === 'asc' ? timeA - timeB : timeB - timeA;
  });
}
