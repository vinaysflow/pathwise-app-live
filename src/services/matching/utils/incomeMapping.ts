/**
 * Income Mapping Utility
 *
 * Converts family income (in various formats) to standardized bracket strings
 * used for financial aid calculations.
 */

import type { IncomeBracket } from '../types';

/**
 * Maps family income to standardized bracket for net price calculations
 *
 * Handles multiple input formats:
 * - String brackets: "0-30k", "75k-110k", "110k+"
 * - Dollar formats: "$75,000", "$110,000+"
 * - Short formats: "90k", "25k"
 * - Raw numbers: 75000, 110000
 *
 * @param familyIncome - Family income in any supported format
 * @returns Standardized income bracket string
 *
 * @example
 * mapIncomeLevel("75k-110k") // Returns "75k-110k"
 * mapIncomeLevel("$75,000") // Returns "48k-75k"
 * mapIncomeLevel(90000) // Returns "75k-110k"
 * mapIncomeLevel("90k") // Returns "75k-110k"
 */
export function mapIncomeLevel(familyIncome: string | number | null | undefined): IncomeBracket {
  // FIXED: Handle both string and number formats
  // Input can be: "110k+", "75k-110k", "$75,000-$110,000", or a number
  let income = familyIncome;

  // If it's already a string bracket, return it
  if (typeof income === 'string') {
    if (income === '0-30k') return '0-30k';
    if (income === '30k-48k') return '30k-48k';
    if (income === '48k-75k') return '48k-75k';
    if (income === '75k-110k') return '75k-110k';
    if (income === '110k+') return '110k+';

    // Try to parse string to number (e.g., "$75,000")
    income = parseFloat(income.replace(/[$,k]/g, '')) * (income.includes('k') ? 1000 : 1);
  }

  // Handle null/undefined
  if (income == null || isNaN(income as number)) {
    return '110k+'; // Default to highest bracket
  }

  // Map number to bracket
  if ((income as number) <= 30000) return '0-30k';
  if ((income as number) <= 48000) return '30k-48k';
  if ((income as number) <= 75000) return '48k-75k';
  if ((income as number) <= 110000) return '75k-110k';
  return '110k+';
}
