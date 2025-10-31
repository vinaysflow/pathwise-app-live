/**
 * Calculate Percentile Utility
 *
 * Calculates where a student's metrics fall relative to a school's ranges
 */

/**
 * Calculates percentile based on value and range
 *
 * Uses a custom algorithm that:
 * - Returns 0-50 for values below p25
 * - Returns 50-90 for values between p25 and p75
 * - Returns 90-100 for values above p75
 *
 * @param value - The student's value (GPA or SAT)
 * @param p25 - The school's 25th percentile
 * @param p75 - The school's 75th percentile
 * @returns Percentile score (0-100)
 *
 * @example
 * calculatePercentile(3.7, 3.5, 3.9) // ~75 (between p25 and p75)
 * calculatePercentile(4.0, 3.5, 3.9) // ~95 (above p75)
 * calculatePercentile(3.3, 3.5, 3.9) // ~25 (below p25)
 */
export function calculatePercentile(
  value: number,
  p25: number,
  p75: number
): number {
  // Validate inputs
  if (!value || !p25 || !p75 || p75 <= p25) {
    return 0;
  }

  const range = p75 - p25;

  // Above p75: 90-100
  if (value >= p75) {
    const excess = value - p75;
    return Math.min(100, 90 + (excess / range) * 10);
  }

  // Between p25 and p75: 50-90
  if (value >= p25) {
    return 50 + ((value - p25) / range) * 40;
  }

  // Below p25: 0-50
  const deficit = p25 - value;
  return Math.max(0, 50 - (deficit / range) * 50);
}
