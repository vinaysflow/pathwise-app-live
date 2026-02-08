/**
 * Convert profile with range data to specific values for matching algorithm
 * @param {Object} rangeProfile - Profile with gpa_range and test_score_range
 * @returns {Object|null} Profile with converted gpa and sat values
 */
export function convertProfileForMatching(rangeProfile) {
  if (!rangeProfile) return null;
  
  // Convert ranges to midpoint values for matching algorithm.
  // Priority: exact numeric value (from enhanced profile) > range midpoint (from quick profile).
  // Guard: when min/max are null (e.g. "No GPA yet"), return null instead of NaN.
  const gpa = (typeof rangeProfile.gpa === 'number' && !isNaN(rangeProfile.gpa))
    ? rangeProfile.gpa
    : rangeProfile.gpa_range
      ? (rangeProfile.gpa_range.min != null && rangeProfile.gpa_range.max != null
          ? (rangeProfile.gpa_range.min + rangeProfile.gpa_range.max) / 2
          : null)
      : null;
    
  const sat = (typeof rangeProfile.sat_score === 'number' && !isNaN(rangeProfile.sat_score))
    ? rangeProfile.sat_score
    : (typeof rangeProfile.satScore === 'number' && !isNaN(rangeProfile.satScore))
      ? rangeProfile.satScore
      : rangeProfile.test_score_range
        ? (rangeProfile.test_score_range.min != null && rangeProfile.test_score_range.max != null
            ? (rangeProfile.test_score_range.min + rangeProfile.test_score_range.max) / 2
            : null)
        : null;
  
  return {
    ...rangeProfile,
    gpa: gpa,
    satScore: sat,
    // Keep original ranges for display purposes
    gpa_range: rangeProfile.gpa_range,
    test_score_range: rangeProfile.test_score_range
  };
}
