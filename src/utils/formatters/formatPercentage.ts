/**
 * Format Percentage Utility
 *
 * Converts decimal numbers to percentage strings
 */

/**
 * Formats a decimal as a percentage
 *
 * @param value - The decimal value to format (0.85 = 85%)
 * @param decimals - Number of decimal places (default: 0)
 * @returns Formatted percentage string (e.g., "85%", "85.7%")
 *
 * @example
 * formatPercentage(0.85) // "85%"
 * formatPercentage(0.8567, 1) // "85.7%"
 * formatPercentage(1.0) // "100%"
 * formatPercentage(0) // "0%"
 */
export function formatPercentage(
  value: number | string,
  decimals: number = 0
): string {
  const numValue = typeof value === 'string' ? parseFloat(value) : value;

  if (isNaN(numValue)) {
    return '0%';
  }

  const percentage = numValue * 100;
  return `${percentage.toFixed(decimals)}%`;
}
