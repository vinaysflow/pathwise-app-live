/**
 * ============================================================================
 * Confidence Calculator
 * ============================================================================
 *
 * Calculates confidence scores for school data across multiple dimensions.
 * Provides UI-ready confidence badges for transparency.
 *
 * Confidence Scoring System:
 * - Academic: Based on SAT/GPA data availability and recency
 * - Program: Based on data source (real > inferred > generic)
 * - Financial: Based on income-bracket specificity
 * - Outcomes: Based on graduation/retention/earnings data
 *
 * @module ConfidenceCalculator
 */

import type { School } from '../../../components/school/types/School.types';

/**
 * Confidence badge for UI display
 */
export interface ConfidenceBadge {
  level: 'high' | 'medium' | 'low' | 'very-low';
  color: string;
  text: string;
  tooltip: string;
}

/**
 * Confidence Calculator
 *
 * Provides confidence scoring across all data dimensions.
 * Used by SmartDataAggregator and UI components.
 */
export class ConfidenceCalculator {
  /**
   * Calculate confidence for academic admission data
   *
   * Scoring breakdown:
   * - Real SAT data: 40 points
   * - Real GPA data: 30 points
   * - Acceptance rate: 20 points
   * - Data recency bonus (<2 years): 10 points
   * - Inferred SAT data: 25 points (partial credit)
   * - Inferred GPA data: 20 points (partial credit)
   *
   * @param school - School object
   * @returns Confidence score (0-100)
   */
  static forAcademicData(school: School): number {
    if (!school) return 0;

    let confidence = 0;

    // Check for real SAT data (40 points)
    const hasRealSAT = school.sat_25th !== null && school.sat_25th !== undefined;
    if (hasRealSAT) {
      confidence += 40;
    } else {
      // Check for inferred SAT data (25 points - partial credit)
      const hasInferredSAT = school.sat_25th_inferred !== null && school.sat_25th_inferred !== undefined;
      if (hasInferredSAT) {
        confidence += 25;
      }
    }

    // Check for real GPA data (30 points)
    const hasRealGPA = school.gpa_25 !== null && school.gpa_25 !== undefined;
    if (hasRealGPA) {
      confidence += 30;
    } else {
      // Check for inferred GPA data (20 points - partial credit)
      const hasInferredGPA = school.gpa_25_inferred !== null && school.gpa_25_inferred !== undefined;
      if (hasInferredGPA) {
        confidence += 20;
      }
    }

    // Check for acceptance rate (20 points)
    const hasAcceptanceRate = school.acceptance_rate !== null && school.acceptance_rate !== undefined;
    if (hasAcceptanceRate) {
      confidence += 20;
    }

    // Data recency bonus (10 points if data < 2 years old)
    if (school.lastUpdated) {
      const lastUpdated = new Date(school.lastUpdated);
      const twoYearsAgo = new Date();
      twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);

      if (lastUpdated > twoYearsAgo) {
        confidence += 10;
      }
    }

    // Cap at 100
    return Math.min(confidence, 100);
  }

  /**
   * Calculate confidence for program/major data
   *
   * Scoring system:
   * - Real strengths field: 95
   * - Programs JSONB field: 90
   * - Well-known schools (MIT, Stanford, etc.): 80-90
   * - Pattern-matched schools (Tech, Seminary, etc.): 60-80
   * - Generic inference: <50
   *
   * @param school - School object
   * @param programs - Program list (optional, for validation)
   * @returns Confidence score (0-100)
   */
  static forProgramData(school: School, programs?: string[]): number {
    if (!school) return 0;

    // Priority 1: Real strengths field (95 confidence)
    if (school.strengths && Array.isArray(school.strengths) && school.strengths.length > 0) {
      return 95;
    }

    // Priority 2: Programs JSONB field (90 confidence)
    if (school.programs && typeof school.programs === 'object') {
      const keys = Object.keys(school.programs);
      if (keys.length > 0) {
        return 90;
      }
    }

    // Priority 3: Inference from school name
    const schoolName = (school.name || '').toLowerCase().trim();

    // Well-known schools (80-90 confidence)
    const topSchools = [
      'massachusetts institute of technology',
      'mit',
      'stanford',
      'harvard',
      'yale',
      'caltech',
      'california institute of technology',
      'juilliard',
      'berklee',
      'parsons',
      'risd',
      'rhode island school of design'
    ];

    if (topSchools.some(name => schoolName.includes(name))) {
      return 85;
    }

    // Pattern-matched schools (60-80 confidence)
    if (/seminary|theological|divinity|bible college/i.test(school.name || '')) {
      return 75;
    }
    if (/institute of technology|polytechnic/i.test(school.name || '')) {
      return 70;
    }
    if (/conservatory|school of music|college of music/i.test(school.name || '')) {
      return 70;
    }
    if (/art institute|school of art|school of design/i.test(school.name || '')) {
      return 65;
    }
    if (/culinary institute|fashion institute/i.test(school.name || '')) {
      return 65;
    }

    // Generic inference (low confidence)
    return 40;
  }

  /**
   * Calculate confidence for financial data
   *
   * Scoring system:
   * - Income-bracket pricing: 95
   * - Average net price: 85
   * - Tuition data only: 70
   * - Room & board bonus: +5
   *
   * @param school - School object
   * @returns Confidence score (0-100)
   */
  static forFinancialData(school: School): number {
    if (!school) return 0;

    // Priority 1: Income-bracket pricing (95 confidence)
    if (school.average_net_price_by_income && typeof school.average_net_price_by_income === 'object') {
      const brackets = Object.keys(school.average_net_price_by_income);
      if (brackets.length > 0) {
        return 95;
      }
    }

    // Priority 2: Average net price (85 confidence)
    if (school.avg_net_price !== null && school.avg_net_price !== undefined) {
      return 85;
    }

    // Priority 3: Tuition data (70 confidence)
    const hasTuition =
      (school.tuition_in_state !== null && school.tuition_in_state !== undefined) ||
      (school.tuition_out_of_state !== null && school.tuition_out_of_state !== undefined);

    if (hasTuition) {
      // Bonus for room & board data (+5)
      const hasRoomBoard = (school as any).room_and_board !== null && (school as any).room_and_board !== undefined;
      return hasRoomBoard ? 75 : 70;
    }

    // No financial data
    return 30;
  }

  /**
   * Calculate overall confidence across multiple dimensions
   *
   * Default weights:
   * - Academic: 40%
   * - Program: 30%
   * - Financial: 20%
   * - Outcomes: 10%
   *
   * @param school - School object
   * @param weights - Custom dimension weights (optional)
   * @returns Overall confidence score (0-100)
   */
  static getOverallConfidence(
    school: School,
    weights?: {
      academic?: number;
      program?: number;
      financial?: number;
      outcomes?: number;
    }
  ): number {
    if (!school) return 0;

    // Default weights
    const defaultWeights = {
      academic: 0.4,
      program: 0.3,
      financial: 0.2,
      outcomes: 0.1
    };

    const finalWeights = { ...defaultWeights, ...weights };

    let totalConfidence = 0;
    let totalWeight = 0;

    // Academic confidence
    if (finalWeights.academic !== undefined && finalWeights.academic > 0) {
      const academicConfidence = this.forAcademicData(school);
      totalConfidence += academicConfidence * finalWeights.academic;
      totalWeight += finalWeights.academic;
    }

    // Program confidence
    if (finalWeights.program !== undefined && finalWeights.program > 0) {
      const programConfidence = this.forProgramData(school);
      totalConfidence += programConfidence * finalWeights.program;
      totalWeight += finalWeights.program;
    }

    // Financial confidence
    if (finalWeights.financial !== undefined && finalWeights.financial > 0) {
      const financialConfidence = this.forFinancialData(school);
      totalConfidence += financialConfidence * finalWeights.financial;
      totalWeight += finalWeights.financial;
    }

    // Outcomes confidence
    if (finalWeights.outcomes !== undefined && finalWeights.outcomes > 0) {
      const outcomesConfidence = this.forOutcomesData(school);
      totalConfidence += outcomesConfidence * finalWeights.outcomes;
      totalWeight += finalWeights.outcomes;
    }

    // Calculate weighted average
    return totalWeight > 0 ? Math.round(totalConfidence / totalWeight) : 0;
  }

  /**
   * Calculate confidence for outcomes data
   *
   * Scoring system:
   * - Graduation rate: 40 points
   * - Retention rate: 30 points
   * - Median earnings: 30 points
   *
   * @param school - School object
   * @returns Confidence score (0-100)
   */
  private static forOutcomesData(school: School): number {
    if (!school) return 0;

    let confidence = 0;

    // Graduation rate (40 points)
    const hasGradRate = school.four_year_graduation_rate !== null && school.four_year_graduation_rate !== undefined;
    if (hasGradRate) {
      confidence += 40;
    }

    // Retention rate (30 points)
    const hasRetention = school.retention_rate !== null && school.retention_rate !== undefined;
    if (hasRetention) {
      confidence += 30;
    }

    // Median earnings (30 points)
    const hasEarnings = school.median_earnings_10_yrs !== null && school.median_earnings_10_yrs !== undefined;
    if (hasEarnings) {
      confidence += 30;
    }

    return confidence;
  }

  /**
   * Get UI-ready confidence badge
   *
   * Badge levels:
   * - High (80-100): Green, "High Confidence"
   * - Medium (50-79): Yellow, "Medium Confidence"
   * - Low (30-49): Orange, "Limited Data"
   * - Very Low (<30): Red, "Very Limited Data"
   *
   * @param confidence - Confidence score (0-100)
   * @returns Confidence badge for UI
   */
  static getConfidenceBadge(confidence: number): ConfidenceBadge {
    if (confidence >= 80) {
      return {
        level: 'high',
        color: 'green',
        text: 'High Confidence',
        tooltip: 'This school has comprehensive, verified data from official sources.'
      };
    } else if (confidence >= 50) {
      return {
        level: 'medium',
        color: 'yellow',
        text: 'Medium Confidence',
        tooltip: 'This school has partial data. Some information is estimated from similar schools.'
      };
    } else if (confidence >= 30) {
      return {
        level: 'low',
        color: 'orange',
        text: 'Limited Data',
        tooltip: 'This school has limited verified data. Most information is estimated.'
      };
    } else {
      return {
        level: 'very-low',
        color: 'red',
        text: 'Very Limited Data',
        tooltip: 'This school has very limited data. Information is based on national benchmarks.'
      };
    }
  }
}
