/**
 * Budget Parsing Utility
 *
 * Converts budget strings to numeric values for affordability calculations.
 */

/**
 * Default budget value if none provided
 */
const DEFAULT_BUDGET = 50000;

/**
 * Parses budget string or number to numeric value
 *
 * Handles multiple formats:
 * - String brackets: "0-30k", "75k-110k", "110k+" (uses midpoint or upper bound)
 * - Raw numbers: 50000, 75000
 *
 * @param budget - Budget in string or numeric format
 * @returns Numeric budget value in dollars
 *
 * @example
 * parseBudget(50000) // Returns 50000
 * parseBudget("75k-110k") // Returns 90000 (midpoint)
 * parseBudget("110k+") // Returns 110000
 * parseBudget(null) // Returns 50000 (default)
 */
export function parseBudget(budget: string | number | null | undefined): number {
  if (typeof budget === 'number') return budget;
  if (!budget) return DEFAULT_BUDGET;
  if (budget.includes && budget.includes('110k+')) return 110000;
  if (budget.includes && budget.includes('75k-110k')) return 90000;
  if (budget.includes && budget.includes('48k-75k')) return 60000;
  if (budget.includes && budget.includes('30k-48k')) return 40000;
  if (budget.includes && budget.includes('0-30k')) return 30000;
  return DEFAULT_BUDGET;
}
