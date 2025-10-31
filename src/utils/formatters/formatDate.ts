/**
 * Format Date Utility
 *
 * Formats dates consistently across the application
 */

/**
 * Formats a date for display
 *
 * @param date - The date to format (Date object, timestamp, or ISO string)
 * @param options - Optional formatting options
 * @returns Formatted date string
 *
 * @example
 * formatDate(new Date()) // "Jan 15, 2025"
 * formatDate(new Date(), { includeTime: true }) // "Jan 15, 2025, 2:30 PM"
 * formatDate('2025-01-15') // "Jan 15, 2025"
 */
export function formatDate(
  date: Date | string | number,
  options: { includeTime?: boolean; format?: 'short' | 'long' } = {}
): string {
  const { includeTime = false, format = 'short' } = options;

  let dateObj: Date;

  if (date instanceof Date) {
    dateObj = date;
  } else if (typeof date === 'string') {
    dateObj = new Date(date);
  } else {
    dateObj = new Date(date);
  }

  if (isNaN(dateObj.getTime())) {
    return 'Invalid Date';
  }

  const dateOptions: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: format === 'short' ? 'short' : 'long',
    day: 'numeric'
  };

  if (includeTime) {
    dateOptions.hour = 'numeric';
    dateOptions.minute = '2-digit';
    dateOptions.hour12 = true;
  }

  return dateObj.toLocaleString('en-US', dateOptions);
}
