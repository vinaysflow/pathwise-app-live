/**
 * Format Currency Utility
 *
 * Formats numbers as US currency with proper formatting
 */

/**
 * Formats a number as US currency
 *
 * @param value - The numeric value to format
 * @param options - Optional formatting options
 * @returns Formatted currency string (e.g., "$1,234.56")
 *
 * @example
 * formatCurrency(1234.56) // "$1,235"
 * formatCurrency(1234.56, { decimals: true }) // "$1,234.56"
 * formatCurrency(0) // "$0"
 */
export function formatCurrency(
  value: number | string,
  options: { decimals?: boolean } = {}
): string {
  const numValue = typeof value === 'string' ? parseFloat(value) : value;

  if (isNaN(numValue)) {
    return '$0';
  }

  const { decimals = false } = options;

  return numValue.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: decimals ? 2 : 0,
    maximumFractionDigits: decimals ? 2 : 0
  });
}
