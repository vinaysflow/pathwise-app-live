/**
 * ============================================================================
 * MyPathWiz Scholarship Matching Engine
 * ============================================================================
 *
 * Copyright (c) 2025 MyPathWiz. All Rights Reserved.
 *
 * PROPRIETARY AND CONFIDENTIAL
 *
 * This code contains proprietary algorithms and intellectual property of
 * MyPathWiz. Unauthorized copying, distribution, modification, or use of
 * this code, via any medium, is strictly prohibited without explicit written
 * permission from MyPathWiz.
 */

import {
  Scholarship,
  ScholarshipMatch,
  StudentProfile,
  EligibilityCriterion
} from '../types';

/**
 * ScholarshipMatcher - Match scholarships to student profile
 */
export class ScholarshipMatcher {

  /**
   * Match scholarships to student
   */
  matchScholarships(
    student: StudentProfile,
    scholarships: Scholarship[]
  ): ScholarshipMatch[] {
    return scholarships
      .map(scholarship => this.evaluateScholarship(student, scholarship))
      .filter(match => match.eligibilityMet)
      .sort((a, b) => b.matchScore - a.matchScore);
  }

  /**
   * Evaluate single scholarship
   */
  evaluateScholarship(
    student: StudentProfile,
    scholarship: Scholarship
  ): ScholarshipMatch {
    const { eligibleCriteria, ineligibleCriteria } = this.checkEligibility(
      student,
      scholarship.eligibility
    );

    const eligibilityMet = ineligibleCriteria.length === 0;
    const totalCriteria = eligibleCriteria.length + ineligibleCriteria.length;
    const matchPercentage = totalCriteria > 0
      ? (eligibleCriteria.length / totalCriteria) * 100
      : 0;
    const matchScore = this.calculateMatchScore(eligibleCriteria, scholarship);

    return {
      scholarship,
      matchScore,
      matchPercentage,
      eligibilityMet,
      eligibleCriteria,
      ineligibleCriteria,
      recommended: eligibilityMet && matchScore >= 70
    };
  }

  /**
   * Check eligibility against criteria
   */
  private checkEligibility(
    student: StudentProfile,
    eligibility: Scholarship['eligibility']
  ): {
    eligibleCriteria: EligibilityCriterion[];
    ineligibleCriteria: EligibilityCriterion[]
  } {
    const eligible: EligibilityCriterion[] = [];
    const ineligible: EligibilityCriterion[] = [];

    // Check GPA
    if (eligibility.minGPA !== undefined) {
      if (student.gpa >= eligibility.minGPA) {
        eligible.push({
          criterion: 'GPA',
          status: 'met',
          message: `GPA requirement met (${student.gpa.toFixed(2)} >= ${eligibility.minGPA})`
        });
      } else {
        ineligible.push({
          criterion: 'GPA',
          status: 'not-met',
          message: `GPA too low (${student.gpa.toFixed(2)} < ${eligibility.minGPA})`
        });
      }
    }

    // Check SAT
    if (eligibility.minSAT !== undefined) {
      if (student.satScore !== undefined) {
        if (student.satScore >= eligibility.minSAT) {
          eligible.push({
            criterion: 'SAT',
            status: 'met',
            message: `SAT requirement met (${student.satScore} >= ${eligibility.minSAT})`
          });
        } else {
          ineligible.push({
            criterion: 'SAT',
            status: 'not-met',
            message: `SAT too low (${student.satScore} < ${eligibility.minSAT})`
          });
        }
      } else {
        ineligible.push({
          criterion: 'SAT',
          status: 'unknown',
          message: 'SAT score required but not provided'
        });
      }
    }

    // Check ACT
    if (eligibility.minACT !== undefined) {
      if (student.actScore !== undefined) {
        if (student.actScore >= eligibility.minACT) {
          eligible.push({
            criterion: 'ACT',
            status: 'met',
            message: `ACT requirement met (${student.actScore} >= ${eligibility.minACT})`
          });
        } else {
          ineligible.push({
            criterion: 'ACT',
            status: 'not-met',
            message: `ACT too low (${student.actScore} < ${eligibility.minACT})`
          });
        }
      }
    }

    // Check Major
    if (eligibility.majors && eligibility.majors.length > 0) {
      if (student.major && student.major.length > 0) {
        const matchingMajors = student.major.filter(m =>
          eligibility.majors!.some(em =>
            m.toLowerCase().includes(em.toLowerCase()) ||
            em.toLowerCase().includes(m.toLowerCase())
          )
        );

        if (matchingMajors.length > 0) {
          eligible.push({
            criterion: 'Major',
            status: 'met',
            message: `Major matches: ${matchingMajors.join(', ')}`
          });
        } else {
          ineligible.push({
            criterion: 'Major',
            status: 'not-met',
            message: `Major required: ${eligibility.majors.join(', ')}`
          });
        }
      } else {
        ineligible.push({
          criterion: 'Major',
          status: 'unknown',
          message: `Major required but not provided`
        });
      }
    }

    // Check State
    if (eligibility.states && eligibility.states.length > 0) {
      if (student.state) {
        if (eligibility.states.includes(student.state)) {
          eligible.push({
            criterion: 'State',
            status: 'met',
            message: `State requirement met: ${student.state}`
          });
        } else {
          ineligible.push({
            criterion: 'State',
            status: 'not-met',
            message: `State required: ${eligibility.states.join(', ')}`
          });
        }
      } else {
        ineligible.push({
          criterion: 'State',
          status: 'unknown',
          message: 'State required but not provided'
        });
      }
    }

    // Check Ethnicity
    if (eligibility.ethnicities && eligibility.ethnicities.length > 0) {
      if (student.ethnicity) {
        if (eligibility.ethnicities.includes(student.ethnicity)) {
          eligible.push({
            criterion: 'Ethnicity',
            status: 'met',
            message: `Ethnicity requirement met`
          });
        } else {
          ineligible.push({
            criterion: 'Ethnicity',
            status: 'not-met',
            message: `Ethnicity required: ${eligibility.ethnicities.join(', ')}`
          });
        }
      }
    }

    // Check Gender
    if (eligibility.genders && eligibility.genders.length > 0) {
      if (student.gender) {
        if (eligibility.genders.includes(student.gender)) {
          eligible.push({
            criterion: 'Gender',
            status: 'met',
            message: `Gender requirement met`
          });
        } else {
          ineligible.push({
            criterion: 'Gender',
            status: 'not-met',
            message: `Gender required: ${eligibility.genders.join(', ')}`
          });
        }
      }
    }

    // Check First Generation
    if (eligibility.firstGeneration !== undefined) {
      if (student.firstGeneration === eligibility.firstGeneration) {
        eligible.push({
          criterion: 'First Generation',
          status: 'met',
          message: 'First generation requirement met'
        });
      } else {
        ineligible.push({
          criterion: 'First Generation',
          status: 'not-met',
          message: 'Must be first-generation college student'
        });
      }
    }

    // Check Financial Need
    if (eligibility.financialNeed !== undefined) {
      if (student.financialNeed === eligibility.financialNeed) {
        eligible.push({
          criterion: 'Financial Need',
          status: 'met',
          message: 'Financial need requirement met'
        });
      } else {
        ineligible.push({
          criterion: 'Financial Need',
          status: 'not-met',
          message: 'Must demonstrate financial need'
        });
      }
    }

    // Check Class Year
    if (eligibility.classYear && eligibility.classYear.length > 0) {
      if (student.classYear) {
        if (eligibility.classYear.includes(student.classYear)) {
          eligible.push({
            criterion: 'Class Year',
            status: 'met',
            message: `Class year requirement met: ${student.classYear}`
          });
        } else {
          ineligible.push({
            criterion: 'Class Year',
            status: 'not-met',
            message: `Class year required: ${eligibility.classYear.join(', ')}`
          });
        }
      }
    }

    return { eligibleCriteria: eligible, ineligibleCriteria: ineligible };
  }

  /**
   * Calculate match score (0-100)
   */
  private calculateMatchScore(
    eligibleCriteria: EligibilityCriterion[],
    scholarship: Scholarship
  ): number {
    let score = 0;

    // Base score for meeting criteria
    score += eligibleCriteria.length * 10;

    // Bonus for higher amounts
    if (scholarship.amount >= 40000) score += 20;
    else if (scholarship.amount >= 20000) score += 15;
    else if (scholarship.amount >= 10000) score += 10;
    else if (scholarship.amount >= 5000) score += 5;

    // Bonus for renewable
    if (scholarship.isRenewable) score += 10;

    // Cap at 100
    return Math.min(100, score);
  }

  /**
   * Get recommended scholarships
   */
  getRecommendedScholarships(
    student: StudentProfile,
    scholarships: Scholarship[],
    limit: number = 10
  ): ScholarshipMatch[] {
    return this.matchScholarships(student, scholarships)
      .filter(m => m.recommended)
      .slice(0, limit);
  }

  /**
   * Get high-value scholarships
   */
  getHighValueScholarships(
    student: StudentProfile,
    scholarships: Scholarship[],
    minAmount: number = 10000
  ): ScholarshipMatch[] {
    return this.matchScholarships(student, scholarships)
      .filter(m => m.scholarship.amount >= minAmount);
  }
}
