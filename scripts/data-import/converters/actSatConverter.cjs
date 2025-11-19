/**
 * ============================================================================
 * ACT to SAT Score Converter
 * ============================================================================
 *
 * Copyright (c) 2025 MyPathWiz. All Rights Reserved.
 *
 * Converts ACT composite scores to SAT total scores
 * Based on official College Board concordance tables (2018)
 * https://collegereadiness.collegeboard.org/pdf/guide-2018-act-sat-concordance.pdf
 */

class ACTSATConverter {
  constructor() {
    // Official College Board 2018 ACT-SAT Concordance Table
    // Format: { act: composite_score, sat: total_score }
    this.concordanceTable = [
      { act: 36, sat: 1600 },
      { act: 35, sat: 1560 },
      { act: 34, sat: 1520 },
      { act: 33, sat: 1490 },
      { act: 32, sat: 1450 },
      { act: 31, sat: 1420 },
      { act: 30, sat: 1390 },
      { act: 29, sat: 1360 },
      { act: 28, sat: 1330 },
      { act: 27, sat: 1300 },
      { act: 26, sat: 1260 },
      { act: 25, sat: 1230 },
      { act: 24, sat: 1160 },
      { act: 23, sat: 1130 },
      { act: 22, sat: 1100 },
      { act: 21, sat: 1060 },
      { act: 20, sat: 1030 },
      { act: 19, sat: 990 },
      { act: 18, sat: 960 },
      { act: 17, sat: 920 },
      { act: 16, sat: 880 },
      { act: 15, sat: 830 },
      { act: 14, sat: 780 },
      { act: 13, sat: 730 },
      { act: 12, sat: 730 },
      { act: 11, sat: 690 },
      { act: 10, sat: 630 },
      { act: 9, sat: 400 }
    ];
  }

  /**
   * Convert ACT composite score to SAT total score
   */
  actToSat(actScore) {
    // Validate input
    if (actScore === null || actScore === undefined) {
      return null;
    }

    // Round decimal scores
    actScore = Math.round(actScore);

    // Check valid range
    if (actScore < 9 || actScore > 36) {
      return null;
    }

    // Find exact match in concordance table
    const match = this.concordanceTable.find(entry => entry.act === actScore);
    return match ? match.sat : null;
  }

  /**
   * Convert SAT total score to ACT composite score
   */
  satToAct(satScore) {
    // Validate input
    if (satScore === null || satScore === undefined) {
      return null;
    }

    // Check valid range
    if (satScore < 400 || satScore > 1600) {
      return null;
    }

    // Find closest SAT score in table
    let closestEntry = this.concordanceTable[0];
    let minDiff = Math.abs(satScore - closestEntry.sat);

    for (const entry of this.concordanceTable) {
      const diff = Math.abs(satScore - entry.sat);
      if (diff < minDiff) {
        minDiff = diff;
        closestEntry = entry;
      }
    }

    return closestEntry.act;
  }

  /**
   * Fill missing SAT scores using ACT scores
   * Returns enhanced school object
   */
  fillMissingSATScores(school) {
    const enhanced = { ...school };

    // Ensure fields exist (set to null if undefined)
    if (enhanced.sat_average === undefined) enhanced.sat_average = null;
    if (enhanced.sat_25th === undefined) enhanced.sat_25th = null;
    if (enhanced.sat_75th === undefined) enhanced.sat_75th = null;

    // Check if school already has SAT scores
    const hasSAT = enhanced.sat_average !== null && enhanced.sat_average !== undefined;
    const hasSATRange = (enhanced.sat_25th !== null && enhanced.sat_25th !== undefined) ||
                        (enhanced.sat_75th !== null && enhanced.sat_75th !== undefined);

    // If already has SAT scores, don't convert
    if (hasSAT || hasSATRange) {
      return enhanced;
    }

    // Check if school has ACT scores
    const hasACT25 = enhanced.act_25th !== null && enhanced.act_25th !== undefined;
    const hasACT75 = enhanced.act_75th !== null && enhanced.act_75th !== undefined;

    // No ACT scores to convert
    if (!hasACT25 && !hasACT75) {
      return enhanced;
    }

    // Convert ACT to SAT
    let converted = false;

    if (hasACT25) {
      enhanced.sat_25th = this.actToSat(enhanced.act_25th);
      if (enhanced.sat_25th !== null) {
        converted = true;
      }
    }

    if (hasACT75) {
      enhanced.sat_75th = this.actToSat(enhanced.act_75th);
      if (enhanced.sat_75th !== null) {
        converted = true;
      }
    }

    // Calculate SAT average from 25th and 75th percentiles
    if (enhanced.sat_25th !== null && enhanced.sat_75th !== null) {
      enhanced.sat_average = Math.round((enhanced.sat_25th + enhanced.sat_75th) / 2);
    }

    // Mark as converted
    if (converted) {
      enhanced.test_score_source = 'converted_from_act';
    }

    return enhanced;
  }

  /**
   * Enhance entire dataset with ACT-to-SAT conversions
   */
  enhanceDataset(schools) {
    return schools.map(school => this.fillMissingSATScores(school));
  }

  /**
   * Get conversion statistics
   */
  getConversionStats(schools) {
    const stats = {
      total_schools: schools.length,
      had_sat_scores: 0,
      converted_from_act: 0,
      no_test_scores: 0
    };

    schools.forEach(school => {
      const hasSAT = (school.sat_average !== null && school.sat_average !== undefined) ||
                     (school.sat_25th !== null && school.sat_25th !== undefined) ||
                     (school.sat_75th !== null && school.sat_75th !== undefined);

      const hasACT = (school.act_25th !== null && school.act_25th !== undefined) ||
                     (school.act_75th !== null && school.act_75th !== undefined);

      if (hasSAT && school.test_score_source !== 'converted_from_act') {
        stats.had_sat_scores++;
      } else if (school.test_score_source === 'converted_from_act') {
        stats.converted_from_act++;
      } else if (!hasSAT && !hasACT) {
        stats.no_test_scores++;
      }
    });

    return stats;
  }
}

module.exports = ACTSATConverter;
