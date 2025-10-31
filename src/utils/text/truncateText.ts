/**
 * Truncate Text Utility
 *
 * Truncates long strings with ellipsis
 */

/**
 * Truncates text to a maximum length
 *
 * @param text - The text to truncate
 * @param maxLength - Maximum length before truncation (default: 50)
 * @param wordBoundary - Truncate at word boundaries (default: true)
 * @returns Truncated text with ellipsis if needed
 *
 * @example
 * truncateText("Hello world test", 10) // "Hello..."
 * truncateText("Hello world", 20) // "Hello world"
 * truncateText("Hello world test", 10, false) // "Hello worl..."
 */
export function truncateText(
  text: string,
  maxLength: number = 50,
  wordBoundary: boolean = true
): string {
  if (!text || text.length <= maxLength) {
    return text;
  }

  if (!wordBoundary) {
    return text.substring(0, maxLength) + '...';
  }

  // Find last space before maxLength
  const truncated = text.substring(0, maxLength);
  const lastSpace = truncated.lastIndexOf(' ');

  if (lastSpace > 0) {
    return truncated.substring(0, lastSpace) + '...';
  }

  return truncated + '...';
}
