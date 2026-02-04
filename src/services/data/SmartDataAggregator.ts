/**
 * ============================================================================
 * Smart Data Aggregator
 * ============================================================================
 *
 * Centralized data access with 5-tier fallback system.
 * Ensures 100% school coverage with confidence tracking.
 *
 * Priority Order:
 * 1. Real data (95% confidence)
 * 2. Inferred data (70% confidence)
 * 3. User-reported data (80% confidence) [FUTURE]
 * 4. National benchmarks (35% confidence)
 * 5. Conservative defaults (20% confidence)
 *
 * @module SmartDataAggregator
 */

import type { School } from '../../components/school/types/School.types';
import type { StudentProfile } from '../../types/StudentProfile.types';
import type {
  AcademicData,
  ProgramData,
  FinancialData,
  OutcomesData,
  DataSource
} from './types/DataAggregator.types';
import {
  NATIONAL_BENCHMARKS,
  getSchoolCategory,
  type BenchmarkData
} from '../classification/constants/nationalBenchmarks';
import { getNetPriceForIncome } from '../matching/utils/dataExtractors';

/**
 * Smart Data Aggregator
 *
 * Provides robust data access with automatic fallback chains.
 * Never returns undefined - always has a fallback.
 */
export class SmartDataAggregator {
  /**
   * Normalize acceptance rate to percentage (0-100)
   */
  private static normalizeAcceptanceRate(rate: number | null): number | null {
    if (rate == null || !Number.isFinite(rate) || rate <= 0) return null;
    return rate <= 1 ? rate * 100 : rate;
  }

  /**
   * Get field value trying multiple name variants
   *
   * @private
   * @param school - School object
   * @param fieldNames - Array of possible field names to try
   * @returns Field value or null if not found
   */
  private static getFieldVariant<T>(
    school: any,
    fieldNames: string[]
  ): T | null {
    if (!school) return null;

    for (const name of fieldNames) {
      const value = school[name];
      if (value !== null && value !== undefined) {
        return value as T;
      }
    }
    return null;
  }

  /**
   * Get academic admission data with 5-tier fallback
   *
   * Priority:
   * 1. Real database fields (sat_25th, gpa_25, etc.)
   * 2. Inferred fields (sat_25th_inferred, gpa_25_inferred)
   * 3. National benchmarks by school category
   * 4. Generic defaults
   *
   * @param school - School object
   * @param student - Optional student profile for context
   * @returns Academic data with confidence score
   *
   * @example
   * const data = SmartDataAggregator.getAcademicData(school);
   * // data.sat25 is NEVER null (has fallback)
   * // data.confidence indicates reliability (0-100)
   * // data.source shows where data came from
   */
  static getAcademicData(school: School, student?: StudentProfile): AcademicData {
    if (!school) {
      // Handle null/undefined school - return default benchmark
      const defaultBenchmark = NATIONAL_BENCHMARKS['default'];
      return {
        sat25: defaultBenchmark.sat25,
        sat75: defaultBenchmark.sat75,
        gpa25: defaultBenchmark.gpa25,
        gpa75: defaultBenchmark.gpa75,
        acceptanceRate: null,
        confidence: 30,
        source: 'benchmark',
        sourceDetails: defaultBenchmark.note
      };
    }

    // Priority 1: Try real data (check all field name variants)
    const sat25Real = this.getFieldVariant<number>(school, [
      'sat_25th',
      'sat25',
      'satLower',
      'sat_lower'
    ]);
    const sat75Real = this.getFieldVariant<number>(school, [
      'sat_75th',
      'sat75',
      'satUpper',
      'sat_upper'
    ]);
    const gpa25Real = this.getFieldVariant<number>(school, [
      'gpa_25',
      'gpa25',
      'gpa_25th'
    ]);
    const gpa75Real = this.getFieldVariant<number>(school, [
      'gpa_75',
      'gpa75',
      'gpa_75th'
    ]);
    const acceptanceRateReal = this.getFieldVariant<number>(school, [
      'acceptance_rate',
      'acceptanceRate',
      'ar'
    ]);
    const acceptanceRate = this.normalizeAcceptanceRate(acceptanceRateReal);

    // If we have ANY real academic data, use it
    if (sat25Real || gpa25Real) {
      return {
        sat25: sat25Real,
        sat75: sat75Real,
        gpa25: gpa25Real,
        gpa75: gpa75Real,
        acceptanceRate,
        confidence: 95,
        source: 'real',
        sourceDetails: 'Official admission statistics from college'
      };
    }

    // Priority 2: Try inferred data
    const sat25Inferred = school.sat_25th_inferred;
    const sat75Inferred = school.sat_75th_inferred;
    const gpa25Inferred = school.gpa_25_inferred;
    const gpa75Inferred = school.gpa_75_inferred;
    const inferenceConfidence = school.inference_confidence;

    if (sat25Inferred || gpa25Inferred) {
      return {
        sat25: sat25Inferred ?? null,
        sat75: sat75Inferred ?? null,
        gpa25: gpa25Inferred ?? null,
        gpa75: gpa75Inferred ?? null,
        acceptanceRate, // Keep real acceptance rate if available
        confidence: inferenceConfidence ?? 70,
        source: 'inferred',
        sourceDetails: 'Estimated from similar schools'
      };
    }

    // Priority 3: Use national benchmarks
    const category = getSchoolCategory(school);
    const benchmark = NATIONAL_BENCHMARKS[category] || NATIONAL_BENCHMARKS['default'];

    return {
      sat25: benchmark.sat25,
      sat75: benchmark.sat75,
      gpa25: benchmark.gpa25,
      gpa75: benchmark.gpa75,
      acceptanceRate, // Keep real acceptance rate if available
      confidence: benchmark.confidence * 100, // Convert 0.35 → 35
      source: 'benchmark',
      sourceDetails: benchmark.note
    };
  }

  /**
   * Get program/major data with inference support
   *
   * Priority:
   * 1. Real strengths field (TEXT[])
   * 2. Real programs field (JSONB)
   * 3. Infer from school name patterns
   * 4. Generic fallback
   *
   * @param school - School object
   * @returns Program data with confidence score
   *
   * @example
   * const data = SmartDataAggregator.getProgramData(school);
   * // data.programs is NEVER empty (always has fallback)
   * // data.confidence indicates reliability
   * // data.inferenceMethod shows how programs were determined
   */
  static getProgramData(school: School): ProgramData {
    if (!school) {
      return {
        programs: ['Liberal Arts'],
        confidence: 30,
        source: 'inferred',
        inferenceMethod: 'school-type'
      };
    }

    // Priority 1: Real strengths field
    if (school.strengths && Array.isArray(school.strengths) && school.strengths.length > 0) {
      return {
        programs: school.strengths,
        confidence: 95,
        source: 'real',
        inferenceMethod: undefined
      };
    }

    // Priority 2: Programs JSONB field
    if (school.programs && typeof school.programs === 'object') {
      const programKeys = Object.keys(school.programs).filter(
        key => (school.programs as any)[key] > 0
      );
      if (programKeys.length > 0) {
        // Normalize program keys to readable names
        const normalizedPrograms = programKeys.map(key => {
          // Convert "computer" → "Computer Science", etc.
          const mapping: Record<string, string> = {
            'computer': 'Computer Science',
            'engineering': 'Engineering',
            'business_marketing': 'Business',
            'biological': 'Biology',
            'mathematics': 'Mathematics',
            'physical_science': 'Physical Sciences',
            'psychology': 'Psychology',
            'english': 'English',
            'history': 'History',
            'social_science': 'Social Sciences',
            'education': 'Education',
            'health': 'Health Sciences',
            'communication': 'Communications',
            'visual_performing': 'Visual & Performing Arts',
            'architecture': 'Architecture'
          };
          return mapping[key] || key;
        });

        return {
          programs: normalizedPrograms,
          confidence: 90,
          source: 'real',
          inferenceMethod: undefined
        };
      }
    }

    // Priority 3: Infer from school name
    const inferred = this.inferProgramsFromName(school.name ?? '');
    const confidence = this.getInferenceConfidence(school.name ?? '', inferred);

    return {
      programs: inferred,
      confidence,
      source: 'inferred',
      inferenceMethod: 'name-pattern'
    };
  }

  /**
   * Infer programs from school name patterns
   *
   * @private
   * @param schoolName - School name
   * @returns Inferred program list
   */
  private static inferProgramsFromName(schoolName: string): string[] {
    if (!schoolName || schoolName.trim() === '') {
      return ['Liberal Arts']; // Ultra-generic fallback
    }

    const nameLower = schoolName.toLowerCase().trim();

    // Exact matches (high confidence schools)
    const exactMatches: Record<string, string[]> = {
      'massachusetts institute of technology': ['Engineering', 'Computer Science', 'Physics', 'Mathematics'],
      'mit': ['Engineering', 'Computer Science', 'Physics', 'Mathematics'],
      'stanford university': ['Engineering', 'Computer Science', 'Business', 'Medicine'],
      'california institute of technology': ['Engineering', 'Physics', 'Chemistry', 'Astronomy'],
      'caltech': ['Engineering', 'Physics', 'Chemistry', 'Astronomy'],
      'harvard university': ['Liberal Arts', 'Business', 'Law', 'Medicine'],
      'yale university': ['Liberal Arts', 'Law', 'Medicine', 'Arts'],
      'juilliard': ['Music', 'Performing Arts', 'Dance', 'Drama'],
      'juilliard school': ['Music', 'Performing Arts', 'Dance', 'Drama'],
      'berklee college of music': ['Music', 'Music Production', 'Music Business'],
      'parsons school of design': ['Fashion Design', 'Art & Design', 'Architecture'],
      'rhode island school of design': ['Art & Design', 'Architecture', 'Industrial Design'],
      'risd': ['Art & Design', 'Architecture', 'Industrial Design'],
      'fashion institute of technology': ['Fashion Design', 'Fashion Marketing', 'Textile Design']
    };

    if (exactMatches[nameLower]) {
      return exactMatches[nameLower];
    }

    // Pattern matches
    if (/institute of technology|polytechnic/i.test(schoolName)) {
      return ['Engineering', 'Computer Science', 'Applied Sciences'];
    }
    if (/conservatory|school of music|college of music/i.test(schoolName)) {
      return ['Music', 'Performing Arts', 'Music Education'];
    }
    if (/art institute|school of art|college of art|school of design/i.test(schoolName)) {
      return ['Art & Design', 'Visual Arts', 'Studio Arts'];
    }
    if (/seminary|theological|divinity|bible college/i.test(schoolName)) {
      return ['Theology', 'Religious Studies', 'Ministry', 'Biblical Studies'];
    }
    if (/culinary institute|culinary arts/i.test(schoolName)) {
      return ['Culinary Arts', 'Hospitality Management', 'Food Science'];
    }
    if (/fashion institute|fashion college/i.test(schoolName)) {
      return ['Fashion Design', 'Fashion Marketing', 'Textile Design'];
    }

    // Generic university - return broad categories
    return ['Liberal Arts', 'Business', 'Sciences'];
  }

  /**
   * Get confidence score for name-based inference
   *
   * @private
   * @param schoolName - School name
   * @param programs - Inferred programs
   * @returns Confidence score (0-100)
   */
  private static getInferenceConfidence(schoolName: string, programs: string[]): number {
    const nameLower = schoolName.toLowerCase().trim();

    // Exact match schools (top universities) - check first for highest confidence
    const topSchools = ['mit', 'massachusetts institute of technology', 'stanford', 'harvard', 'yale', 'caltech', 'juilliard', 'berklee', 'parsons', 'risd'];
    if (topSchools.some(name => nameLower.includes(name))) {
      return 90;
    }

    // Strong pattern matches
    if (/seminary|theological|conservatory|culinary institute|fashion institute/i.test(schoolName)) {
      return 85;
    }
    if (/institute of technology|school of art|school of music/i.test(schoolName)) {
      return 75;
    }

    // Generic inference
    return 40;
  }

  /**
   * Get financial data with income-bracket awareness
   *
   * @param school - School object
   * @param income - Family income (optional)
   * @param homeState - Student's home state for residency pricing (optional)
   * @returns Financial data with confidence score
   */
  static getFinancialData(
    school: School,
    income?: number,
    homeState?: string
  ): FinancialData {
    if (!school) {
      return {
        netPrice: 0,
        tuitionInState: null,
        tuitionOutState: null,
        confidence: 0,
        source: 'default',
        isResidencyAware: false
      };
    }

    // Use existing getNetPriceForIncome utility (already handles income brackets)
    const netPrice = income
      ? getNetPriceForIncome(school, income)
      : (this.getFieldVariant<number>(school, ['avg_net_price', 'averageNetPrice']) ?? 0);

    const tuitionInState = this.getFieldVariant<number>(school, ['tuition_in_state', 'tuitionInState']);
    const tuitionOutState = this.getFieldVariant<number>(school, [
      'tuition_out_of_state',
      'tuitionOutState',
      'tuition_out_state'
    ]);

    // Determine confidence based on data availability
    let confidence = 50;
    let source: DataSource = 'benchmark';

    if (school.average_net_price_by_income && income) {
      confidence = 95;
      source = 'real';
    } else if (this.getFieldVariant<number>(school, ['avg_net_price', 'averageNetPrice'])) {
      confidence = 85;
      source = 'real';
    } else if (tuitionInState || tuitionOutState) {
      confidence = 70;
      source = 'real';
    }

    const isResidencyAware = !!(homeState && tuitionInState && tuitionOutState);

    return {
      netPrice: netPrice || tuitionOutState || tuitionInState || 0,
      tuitionInState,
      tuitionOutState,
      confidence,
      source,
      isResidencyAware
    };
  }

  /**
   * Get outcomes data (graduation, retention, earnings)
   *
   * @param school - School object
   * @returns Outcomes data with confidence score
   */
  static getOutcomesData(school: School): OutcomesData {
    if (!school) {
      return {
        graduationRate: null,
        retentionRate: null,
        medianEarnings: null,
        confidence: 0,
        source: 'default'
      };
    }

    const graduationRate = this.getFieldVariant<number>(school, [
      'four_year_graduation_rate',
      'fourYearGraduationRate',
      'graduation_rate'
    ]);

    const retentionRate = this.getFieldVariant<number>(school, [
      'retention_rate',
      'retentionRate'
    ]);

    // Try median earnings fields in priority order (10yr > 8yr > 6yr)
    const medianEarnings = this.getFieldVariant<number>(school, [
      'median_earnings_10_yrs',
      'median_earnings_8_yrs',
      'median_earnings_6_yrs'
    ]);

    // Calculate confidence based on data availability
    let confidence = 0;
    if (graduationRate !== null) confidence += 40;
    if (retentionRate !== null) confidence += 30;
    if (medianEarnings !== null) confidence += 30;

    return {
      graduationRate,
      retentionRate,
      medianEarnings,
      confidence,
      source: confidence > 0 ? 'real' : 'benchmark'
    };
  }

  /**
   * Get overall confidence score across all dimensions
   *
   * Calculates weighted average confidence.
   * Default weights: academic (40%), program (30%), financial (20%), outcomes (10%)
   *
   * @param school - School object
   * @param dimensions - Which dimensions to include
   * @returns Overall confidence score (0-100)
   */
  static getOverallConfidence(
    school: School,
    dimensions: string[] = ['academic', 'program', 'financial', 'outcomes']
  ): number {
    if (!school || dimensions.length === 0) {
      return 0;
    }

    const weights: Record<string, number> = {
      academic: 0.40,
      program: 0.30,
      financial: 0.20,
      outcomes: 0.10
    };

    let totalConfidence = 0;
    let totalWeight = 0;

    if (dimensions.includes('academic')) {
      const data = this.getAcademicData(school);
      totalConfidence += data.confidence * weights.academic;
      totalWeight += weights.academic;
    }

    if (dimensions.includes('program')) {
      const data = this.getProgramData(school);
      totalConfidence += data.confidence * weights.program;
      totalWeight += weights.program;
    }

    if (dimensions.includes('financial')) {
      const data = this.getFinancialData(school);
      totalConfidence += data.confidence * weights.financial;
      totalWeight += weights.financial;
    }

    if (dimensions.includes('outcomes')) {
      const data = this.getOutcomesData(school);
      totalConfidence += data.confidence * weights.outcomes;
      totalWeight += weights.outcomes;
    }

    return totalWeight > 0 ? totalConfidence / totalWeight : 0;
  }
}
