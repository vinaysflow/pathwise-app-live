/**
 * ============================================================================
 * Data Merger
 * ============================================================================
 *
 * Copyright (c) 2025 MyPathWiz. All Rights Reserved.
 *
 * Merges data from multiple College Scorecard CSV files
 * Strategy: Use primary source, fill gaps with secondary source
 */

class DataMerger {
  constructor() {
    // Merger initialized
  }

  /**
   * Merge two school objects
   * Primary data takes precedence, secondary fills gaps
   */
  mergeSchools(primary, secondary) {
    const merged = { ...primary };

    // Iterate through secondary object
    Object.keys(secondary).forEach(key => {
      // If primary doesn't have the field, or it's null/undefined, use secondary
      if (
        merged[key] === null ||
        merged[key] === undefined ||
        merged[key] === ''
      ) {
        merged[key] = secondary[key];
      }
    });

    return merged;
  }

  /**
   * Merge two datasets (arrays of schools)
   * Matches by UNITID (id field)
   */
  mergeDatasets(primary, secondary) {
    // Create a map for fast lookup
    const primaryMap = new Map();
    primary.forEach(school => {
      primaryMap.set(school.id, school);
    });

    const secondaryMap = new Map();
    secondary.forEach(school => {
      secondaryMap.set(school.id, school);
    });

    // Merge schools
    const merged = [];
    const processedIds = new Set();

    // Process primary schools
    primary.forEach(primarySchool => {
      const secondarySchool = secondaryMap.get(primarySchool.id);

      if (secondarySchool) {
        // Merge both
        merged.push(this.mergeSchools(primarySchool, secondarySchool));
      } else {
        // Only in primary
        merged.push(primarySchool);
      }

      processedIds.add(primarySchool.id);
    });

    // Add schools only in secondary
    secondary.forEach(secondarySchool => {
      if (!processedIds.has(secondarySchool.id)) {
        merged.push(secondarySchool);
      }
    });

    return merged;
  }

  /**
   * Calculate data improvement statistics
   */
  calculateDataImprovement(before, after, fields) {
    const stats = {};

    fields.forEach(field => {
      const beforeCount = this._countNonNull(before, field);
      const afterCount = this._countNonNull(after, field);

      stats[field] = {
        before_count: beforeCount,
        after_count: afterCount,
        improvement: afterCount - beforeCount,
        before_pct: this._calculatePercentage(beforeCount, before.length),
        after_pct: this._calculatePercentage(afterCount, after.length)
      };
    });

    return stats;
  }

  /**
   * Get field completeness statistics
   */
  getFieldCompleteness(schools, field) {
    const count = this._countNonNull(schools, field);
    const total = schools.length;
    const percentage = this._calculatePercentage(count, total);

    return {
      count,
      total,
      percentage
    };
  }

  /**
   * Count non-null values for a field
   */
  _countNonNull(schools, field) {
    return schools.filter(school => {
      const value = school[field];
      return value !== null && value !== undefined && value !== '';
    }).length;
  }

  /**
   * Calculate percentage with 1 decimal place
   */
  _calculatePercentage(count, total) {
    if (total === 0) return 0;
    return Math.round((count / total) * 1000) / 10;
  }
}

module.exports = DataMerger;
