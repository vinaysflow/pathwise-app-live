/**
 * Credential Evaluation Service
 * 
 * Provides guidance for credential evaluation (WES/ECE), grade conversion
 * calculators (CBSE/ICSE/State boards to US GPA), and transcript requirements
 * for Indian international students.
 */

import { logError } from '../../utils/monitoring';

export interface GradeConversion {
  indianGrade: string | number;
  indianSystem: 'CBSE' | 'ICSE' | 'State Board' | 'IB' | 'IGCSE';
  usGpa: number;
  usGrade: 'A+' | 'A' | 'A-' | 'B+' | 'B' | 'B-' | 'C+' | 'C' | 'C-' | 'D' | 'F';
  confidence: 'high' | 'medium' | 'low';
  stateContext?: string;
}

export interface CredentialEvaluation {
  evaluationService: 'WES' | 'ECE' | 'Other';
  required: boolean;
  processingTime: string;
  cost: number;
  documentsRequired: string[];
  website: string;
}

export interface TranscriptRequirements {
  school: string;
  documents: Array<{
    document: string;
    required: boolean;
    description: string;
    format: 'original' | 'certified_copy' | 'translation';
  }>;
  submissionMethod: 'electronic' | 'mail' | 'both';
  deadline: string | null;
}

/**
 * Credential Evaluation Service
 */
export class CredentialEvaluationService {
  /**
   * Convert Indian grades to US GPA
   */
  static convertGradeToGPA(
    indianGrade: string | number,
    system: 'CBSE' | 'ICSE' | 'State Board' | 'IB' | 'IGCSE',
    stateContext?: string
  ): GradeConversion {
    try {
      let numericGrade: number;
      let usGpa: number;
      let usGrade: GradeConversion['usGrade'];
      let confidence: GradeConversion['confidence'] = 'high';

      // Normalize input
      if (typeof indianGrade === 'string') {
        // Handle percentage strings
        if (indianGrade.includes('%')) {
          numericGrade = parseFloat(indianGrade.replace('%', ''));
        } else {
          // Handle letter grades (A1, A2, B1, etc.)
          numericGrade = this.parseLetterGrade(indianGrade, system);
        }
      } else {
        numericGrade = indianGrade;
      }

      // Convert based on system
      const isFailing = numericGrade < 35;
      if (isFailing) {
        return {
          indianGrade: indianGrade.toString(),
          indianSystem: system,
          usGpa: 0,
          usGrade: 'F',
          confidence: 'low',
          stateContext,
        };
      }

      switch (system) {
        case 'CBSE':
          // CBSE: 90-100 = 4.0, 80-89 = 3.7, 70-79 = 3.3, 60-69 = 2.7
          if (numericGrade >= 90) {
            usGpa = 4.0;
            usGrade = 'A+';
          } else if (numericGrade >= 80) {
            usGpa = 3.7;
            usGrade = 'A';
          } else if (numericGrade >= 70) {
            usGpa = 3.3;
            usGrade = 'A-';
          } else if (numericGrade >= 60) {
            usGpa = 2.7;
            usGrade = 'B';
          } else if (numericGrade >= 50) {
            usGpa = 2.3;
            usGrade = 'C+';
          } else if (numericGrade >= 40) {
            usGpa = 2.0;
            usGrade = 'C';
          } else {
            usGpa = 1.0;
            usGrade = 'D';
          }
          break;

        case 'ICSE':
          // ICSE: Slightly higher scale than CBSE
          if (numericGrade >= 90) {
            usGpa = 4.0;
            usGrade = 'A+';
          } else if (numericGrade >= 80) {
            usGpa = 3.8;
            usGrade = 'A';
          } else if (numericGrade >= 70) {
            usGpa = 3.4;
            usGrade = 'A-';
          } else if (numericGrade >= 60) {
            usGpa = 2.9;
            usGrade = 'B+';
          } else if (numericGrade >= 50) {
            usGpa = 2.5;
            usGrade = 'B';
          } else if (numericGrade >= 40) {
            usGpa = 2.1;
            usGrade = 'C+';
          } else {
            usGpa = 1.0;
            usGrade = 'D';
          }
          break;

        case 'State Board':
          // State boards vary, use general conversion with lower confidence
          if (numericGrade >= 90) {
            usGpa = 4.0;
            usGrade = 'A+';
          } else if (numericGrade >= 80) {
            usGpa = 3.6;
            usGrade = 'A';
          } else if (numericGrade >= 70) {
            usGpa = 3.1;
            usGrade = 'A-';
          } else if (numericGrade >= 60) {
            usGpa = 2.6;
            usGrade = 'B';
          } else if (numericGrade >= 50) {
            usGpa = 2.2;
            usGrade = 'C+';
          } else {
            usGpa = 1.8;
            usGrade = 'C';
          }
          confidence = 'low';
          break;

        case 'IB':
          // IB: support 45-point scale or 1-7 per subject
          if (numericGrade > 7) {
            if (numericGrade >= 42) {
              usGpa = 4.0;
              usGrade = 'A+';
            } else if (numericGrade >= 38) {
              usGpa = 3.7;
              usGrade = 'A';
            } else if (numericGrade >= 34) {
              usGpa = 3.3;
              usGrade = 'A-';
            } else if (numericGrade >= 30) {
              usGpa = 3.0;
              usGrade = 'B+';
            } else if (numericGrade >= 26) {
              usGpa = 2.7;
              usGrade = 'B';
            } else if (numericGrade >= 22) {
              usGpa = 2.3;
              usGrade = 'B-';
            } else {
              usGpa = 2.0;
              usGrade = 'C';
            }
          } else {
            if (numericGrade >= 7) {
              usGpa = 4.0;
              usGrade = 'A+';
            } else if (numericGrade >= 6) {
              usGpa = 3.7;
              usGrade = 'A';
            } else if (numericGrade >= 5) {
              usGpa = 3.3;
              usGrade = 'A-';
            } else if (numericGrade >= 4) {
              usGpa = 3.0;
              usGrade = 'B+';
            } else if (numericGrade >= 3) {
              usGpa = 2.7;
              usGrade = 'B';
            } else {
              usGpa = 2.3;
              usGrade = 'B-';
            }
          }
          confidence = 'high';
          break;

        case 'IGCSE':
          // IGCSE: A* = 4.0, A = 3.7, B = 3.3, etc.
          if (numericGrade >= 90 || indianGrade === 'A*') {
            usGpa = 4.0;
            usGrade = 'A+';
          } else if (numericGrade >= 80 || indianGrade === 'A') {
            usGpa = 3.7;
            usGrade = 'A';
          } else if (numericGrade >= 70 || indianGrade === 'B') {
            usGpa = 3.3;
            usGrade = 'A-';
          } else if (numericGrade >= 60 || indianGrade === 'C') {
            usGpa = 3.0;
            usGrade = 'B+';
          } else {
            usGpa = 2.7;
            usGrade = 'B';
          }
          break;

        default:
          usGpa = 3.0;
          usGrade = 'B+';
          confidence = 'low';
      }

      return {
        indianGrade: indianGrade.toString(),
        indianSystem: system,
        usGpa: Math.round(usGpa * 100) / 100, // Round to 2 decimals
        usGrade,
        confidence,
        stateContext,
      };
    } catch (error) {
      logError(error as Error, {
        component: 'CredentialEvaluationService',
        action: 'convertGradeToGPA',
        indianGrade,
        system,
      });
      // Return default conversion
      return {
        indianGrade: indianGrade.toString(),
        indianSystem: system,
        usGpa: 3.0,
        usGrade: 'B+',
        confidence: 'low',
        stateContext,
      };
    }
  }

  /**
   * Parse letter grade to numeric (CBSE/ICSE)
   */
  private static parseLetterGrade(grade: string, system: string): number {
    const gradeMap: Record<string, number> = {
      'A1': 95,
      'A2': 85,
      'B1': 75,
      'B2': 65,
      'C1': 55,
      'C2': 45,
      'D1': 35,
      'D2': 25,
      'E': 15,
    };

    const normalized = grade.toUpperCase().trim();
    return gradeMap[normalized] || 70; // Default to 70 if unknown
  }

  /**
   * Calculate overall GPA from multiple grades
   */
  static calculateOverallGPA(
    grades: Array<{ grade: string | number; system: 'CBSE' | 'ICSE' | 'State Board' | 'IB' | 'IGCSE'; credits?: number }>
  ): number {
    try {
      let totalPoints = 0;
      let totalCredits = 0;

      for (const gradeData of grades) {
        const conversion = this.convertGradeToGPA(gradeData.grade, gradeData.system);
        const credits = gradeData.credits || 1; // Default to 1 credit if not specified
        totalPoints += conversion.usGpa * credits;
        totalCredits += credits;
      }

      if (totalCredits === 0) return 0;
      return Math.round((totalPoints / totalCredits) * 100) / 100;
    } catch (error) {
      logError(error as Error, {
        component: 'CredentialEvaluationService',
        action: 'calculateOverallGPA',
      });
      return 0;
    }
  }

  /**
   * Get credential evaluation service recommendations
   */
  static getEvaluationServices(): CredentialEvaluation[] {
    return [
      {
        evaluationService: 'WES',
        required: true,
        processingTime: '7-20 business days',
        cost: 205, // USD
        documentsRequired: [
          'Official transcripts from all institutions',
          'Degree certificates',
          'Mark sheets',
          'English translations (if applicable)',
        ],
        website: 'https://www.wes.org',
      },
      {
        evaluationService: 'ECE',
        required: false,
        processingTime: '10-15 business days',
        cost: 195, // USD
        documentsRequired: [
          'Official transcripts',
          'Degree certificates',
          'English translations',
        ],
        website: 'https://www.ece.org',
      },
    ];
  }

  /**
   * Get transcript requirements for a school
   */
  static getTranscriptRequirements(schoolName: string): TranscriptRequirements {
    // In a real implementation, this would query school-specific requirements
    return {
      school: schoolName,
      documents: [
        {
          document: 'Official High School Transcript',
          required: true,
          description: 'Complete transcript with all grades from 9th-12th grade',
          format: 'certified_copy',
        },
        {
          document: 'Board Exam Results',
          required: true,
          description: '10th and 12th board exam mark sheets',
          format: 'certified_copy',
        },
        {
          document: 'English Translation',
          required: true,
          description: 'If transcripts are not in English, certified English translation required',
          format: 'certified_copy',
        },
        {
          document: 'Credential Evaluation',
          required: false,
          description: 'WES or ECE evaluation (check school requirements)',
          format: 'certified_copy',
        },
      ],
      submissionMethod: 'both',
      deadline: null,
    };
  }

  /**
   * Get grade conversion guide
   */
  static getGradeConversionGuide(): Record<string, {
    indianRange: string;
    usGpa: number;
    usGrade: string;
  }> {
    return {
      'CBSE_A1': { indianRange: '90-100%', usGpa: 4.0, usGrade: 'A+' },
      'CBSE_A2': { indianRange: '80-89%', usGpa: 3.7, usGrade: 'A' },
      'CBSE_B1': { indianRange: '70-79%', usGpa: 3.3, usGrade: 'A-' },
      'CBSE_B2': { indianRange: '60-69%', usGpa: 2.7, usGrade: 'B' },
      'CBSE_C1': { indianRange: '50-59%', usGpa: 2.3, usGrade: 'C+' },
      'CBSE_C2': { indianRange: '35-49%', usGpa: 2.0, usGrade: 'C' },
      'ICSE_A1': { indianRange: '90-100%', usGpa: 4.0, usGrade: 'A+' },
      'ICSE_A2': { indianRange: '80-89%', usGpa: 3.8, usGrade: 'A' },
      'ICSE_B1': { indianRange: '70-79%', usGpa: 3.4, usGrade: 'A-' },
      'ICSE_B2': { indianRange: '60-69%', usGpa: 2.9, usGrade: 'B+' },
      'IB_7': { indianRange: '7', usGpa: 4.0, usGrade: 'A+' },
      'IB_6': { indianRange: '6', usGpa: 3.7, usGrade: 'A' },
      'IB_5': { indianRange: '5', usGpa: 3.3, usGrade: 'A-' },
      'IB_4': { indianRange: '4', usGpa: 3.0, usGrade: 'B+' },
    };
  }

  /**
   * Recommend credential evaluation service
   */
  static getCredentialServiceRecommendation(): {
    primary: 'WES' | 'ECE';
    alternative: 'WES' | 'ECE';
    processingTime: string;
    notes: string[];
  } {
    return {
      primary: 'WES',
      alternative: 'ECE',
      processingTime: '4-6 weeks',
      notes: [
        'WES is accepted by most universities as the default evaluator.',
        'ECE is a common alternative if WES is not accepted.',
      ],
    };
  }

  /**
   * Estimate evaluation timeline in days
   */
  static estimateEvaluationTimeline(params?: {
    documentCollectionDays?: number;
    processingDays?: number;
    bufferDays?: number;
  }): {
    documentCollectionDays: number;
    processingDays: number;
    bufferDays: number;
    totalDays: number;
  } {
    const documentCollectionDays = params?.documentCollectionDays ?? 14;
    const processingDays = params?.processingDays ?? 28;
    const bufferDays = params?.bufferDays ?? 7;
    return {
      documentCollectionDays,
      processingDays,
      bufferDays,
      totalDays: documentCollectionDays + processingDays + bufferDays,
    };
  }
}
