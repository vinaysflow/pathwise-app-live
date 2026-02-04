import { GoalReengineeringService } from './GoalReengineeringService';
import { classifySchool } from '../classification/classifySchool';
import { EnhancedMatchingService } from '../matching/EnhancedMatchingService';
import { CredentialEvaluationService } from '../india/CredentialEvaluationService';
import { getValidationMessage } from '../../utils/gradeMessaging';
import type { School } from '../../types/School.types';
import type { StudentProfile } from '../../types/StudentProfile.types';
import type {
  ValidationResult,
  GapAnalysis,
  IndiaValidationFactors,
  ActionItem,
  ActionPlan
} from '../../types/ValidationResult.types';

interface ValidateGoalOptions {
  grade: string;
  country: 'US' | 'India';
}

export class GoalValidationOrchestrator {
  /**
   * Main validation method - orchestrates all validation steps
   */
  static async validateGoal(
    school: School,
    major: string | string[],
    profile: StudentProfile,
    options: ValidateGoalOptions
  ): Promise<ValidationResult> {
    const { grade, country } = options;
    const primaryMajor = Array.isArray(major) ? major[0] : major;

    try {
      // 1. Get requirements from existing service
      const requirements = await GoalReengineeringService.calculateRequirements(
        school,
        primaryMajor,
        country
      );

      // 2. Analyze gaps from existing service
      const rawGaps = GoalReengineeringService.analyzeGaps(
        profile,
        requirements,
        !!profile.gpa
      );

      // 3. Transform gaps to our format
      const gaps = this.transformGaps(rawGaps, profile, requirements);

      // 4. Get classification from existing service
      const classificationResult = classifySchool(profile, school);
      const classification = classificationResult.category || 'reach';

      // 5. Apply grade-aware messaging
      const message = getValidationMessage(
        classification,
        grade,
        school,
        country,
        gaps
      );

      // 6. Get alternatives if message says to show them
      let alternatives: School[] = [];
      if (message.showAlternatives) {
        try {
          alternatives = await EnhancedMatchingService.findSimilarSchools(
            school,
            profile,
            5
          );
        } catch (error) {
          console.warn('Could not fetch alternative schools:', error);
          alternatives = [];
        }
      }

      // 7. Generate action plan
      const actionPlan = this.generateActionPlan(gaps, requirements, profile, grade, country);

      // 8. Get first action
      const firstAction = actionPlan.milestones[0] || this.getDefaultFirstAction(grade, country);

      // 9. India-specific validation
      let india: IndiaValidationFactors | undefined;
      if (country === 'India') {
        india = await this.validateIndiaFactors(school, profile, requirements);
      }

      // 10. Calculate years to improve
      const yearsToImprove = this.getYearsToImprove(grade);

      return {
        school,
        major: primaryMajor,
        classification,
        message,
        gaps,
        alternatives,
        firstAction,
        actionPlan,
        yearsToImprove: message.emphasizeTimeline ? yearsToImprove : undefined,
        india
      };
    } catch (error) {
      console.error('Validation error:', error);
      // Return a safe fallback
      return this.getFallbackValidation(school, primaryMajor, grade, country);
    }
  }

  /**
   * Validate multiple schools at once
   */
  static async validateMultipleGoals(
    schools: School[],
    major: string | string[],
    profile: StudentProfile,
    options: ValidateGoalOptions
  ): Promise<ValidationResult[]> {
    const results = await Promise.all(
      schools.map((school) =>
        this.validateGoal(school, major, profile, options)
      )
    );
    return results;
  }

  /**
   * Transform raw gaps from GoalReengineeringService to our format
   */
  private static transformGaps(
    rawGaps: any,
    profile: StudentProfile,
    requirements: any
  ): GapAnalysis {
    const targetGpa = requirements?.academic?.targetGPA ?? undefined;
    const targetSat = requirements?.academic?.targetSAT ?? undefined;
    const targetAct = requirements?.academic?.targetACT ?? undefined;

    return {
      academic: {
        currentGpa: profile.gpa,
        targetGpa,
        gpaGap: rawGaps.academic?.gpaGap,
        currentSat: profile.satScore,
        targetSat,
        satGap: rawGaps.academic?.satGap,
        currentAct: profile.actScore,
        targetAct,
        actGap: rawGaps.academic?.actGap
      },
      activities: rawGaps.activities ? {
        currentStrength: rawGaps.activities.current || 0,
        targetStrength: rawGaps.activities.target || 5,
        gap: rawGaps.activities.gap || 0,
        recommendations: rawGaps.activities.recommendations || []
      } : undefined,
      overall: {
        readiness: this.calculateReadiness(rawGaps),
        confidence: this.mapConfidence(rawGaps.confidence)
      }
    };
  }

  /**
   * Calculate overall readiness percentage
   */
  private static calculateReadiness(gaps: any): number {
    if (!gaps.academic) return 50; // Default if no academic data

    let total = 0;
    let count = 0;

    // GPA contribution (40% weight)
    if (gaps.academic.gpaGap !== undefined) {
      const gpaScore = Math.max(0, 100 - (gaps.academic.gpaGap * 100));
      total += gpaScore * 0.4;
      count += 0.4;
    }

    // SAT contribution (30% weight)
    if (gaps.academic.satGap !== undefined) {
      const satScore = Math.max(0, 100 - (gaps.academic.satGap / 10));
      total += satScore * 0.3;
      count += 0.3;
    }

    // Activities contribution (30% weight)
    if (gaps.activities?.gap !== undefined) {
      const activityScore = Math.max(0, 100 - (gaps.activities.gap * 20));
      total += activityScore * 0.3;
      count += 0.3;
    }

    return count > 0 ? Math.round(total / count) : 50;
  }

  private static mapConfidence(confidence: any): 'high' | 'medium' | 'low' {
    if (typeof confidence === 'number') {
      if (confidence >= 70) return 'high';
      if (confidence >= 40) return 'medium';
      return 'low';
    }
    if (confidence === 'high' || confidence === 'medium' || confidence === 'low') {
      return confidence;
    }
    return 'medium';
  }

  /**
   * Generate action plan based on gaps and grade
   */
  private static generateActionPlan(
    gaps: GapAnalysis,
    requirements: any,
    profile: StudentProfile,
    grade: string,
    country: string
  ): ActionPlan {
    const milestones: ActionItem[] = [];
    const isIndia = country === 'India';

    // Academic actions
    if (gaps.academic?.gpaGap && gaps.academic.gpaGap > 0.1) {
      milestones.push({
        id: 'gpa-improvement',
        title: 'Focus on GPA Improvement',
        description: `Your current GPA is ${gaps.academic.currentGpa?.toFixed(2) || 'unknown'}. Target: ${gaps.academic.targetGpa?.toFixed(2) || '4.0'}. Focus on challenging courses and strong grades.`,
        category: 'academic',
        priority: gaps.academic.gpaGap > 0.3 ? 'high' : 'medium'
      });
    }

    // Testing actions
    if (!profile.satScore && grade !== '9th') {
      const fallbackTargetSat = gaps.academic?.targetSat || requirements?.academic?.targetSAT || 1400;
      milestones.push({
        id: 'sat-prep',
        title: grade === '11th' ? 'Prepare for SAT' : 'Start SAT Prep',
        description: grade === '11th'
          ? 'Register for SAT and begin focused preparation. Target score: ' + fallbackTargetSat
          : 'Start familiarizing yourself with SAT format and content',
        category: 'testing',
        priority: grade === '11th' ? 'high' : 'medium'
      });
    } else if (gaps.academic?.satGap && gaps.academic.satGap > 50) {
      milestones.push({
        id: 'sat-improvement',
        title: 'Improve SAT Score',
        description: `Current: ${gaps.academic.currentSat}. Target: ${gaps.academic.targetSat}. Consider retaking.`,
        category: 'testing',
        priority: gaps.academic.satGap > 100 ? 'high' : 'medium'
      });
    }

    // India-specific: TOEFL
    if (isIndia && !(profile as any).toeflScore) {
      milestones.push({
        id: 'toefl-prep',
        title: 'Prepare for TOEFL',
        description: 'Most US universities require TOEFL 100+ for international students. Start preparation now.',
        category: 'testing',
        priority: grade === '11th' ? 'high' : 'medium'
      });
    }

    // Activities
    if (gaps.activities && gaps.activities.gap > 2) {
      milestones.push({
        id: 'activities',
        title: 'Strengthen Extracurricular Profile',
        description: 'Focus on 2-3 activities where you can show leadership and deep involvement.',
        category: 'activities',
        priority: 'medium'
      });
    }

    // Grade-specific additions
    if (grade === '9th') {
      milestones.push({
        id: 'explore',
        title: 'Explore Activities',
        description: "Try different clubs and activities to find what you're passionate about.",
        category: 'activities',
        priority: 'low'
      });
    } else if (grade === '11th') {
      milestones.push({
        id: 'college-research',
        title: 'Research Colleges',
        description: 'Visit campuses (virtually or in-person) and attend info sessions.',
        category: 'applications',
        priority: 'medium'
      });
      milestones.push({
        id: 'recommendations',
        title: 'Build Teacher Relationships',
        description: 'Connect with teachers who can write strong recommendation letters.',
        category: 'applications',
        priority: 'medium'
      });
    }

    // India financial documentation
    if (isIndia && grade === '11th') {
      milestones.push({
        id: 'financial-docs',
        title: 'Start Financial Documentation',
        description: 'Begin gathering bank statements, tax returns, and sponsor information.',
        category: 'financial',
        priority: 'medium'
      });
    }

    // Sort by priority
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    milestones.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);

    return {
      milestones,
      timeline: {
        start: new Date().toISOString(),
        end: this.getTimelineEnd(grade)
      }
    };
  }

  /**
   * Get timeline end date based on grade
   */
  private static getTimelineEnd(grade: string): string {
    const now = new Date();
    const yearsToAdd = grade === '9th' ? 4 : grade === '10th' ? 3 : grade === '11th' ? 2 : 1;
    const endDate = new Date(now.getFullYear() + yearsToAdd, 4, 1); // May of senior year
    return endDate.toISOString();
  }

  /**
   * Get default first action if no specific actions generated
   */
  private static getDefaultFirstAction(grade: string, country: string): ActionItem {
    if (grade === '9th') {
      return {
        id: 'default-9th',
        title: 'Focus on Your Grades',
        description: 'Your GPA starts counting now. Focus on building strong study habits and doing well in your classes.',
        category: 'academic',
        priority: 'high'
      };
    } else if (grade === '10th') {
      return {
        id: 'default-10th',
        title: 'Take Challenging Courses',
        description: 'Sign up for honors or AP courses for junior year to strengthen your academic profile.',
        category: 'academic',
        priority: 'high'
      };
    } else {
      return {
        id: 'default-11th',
        title: country === 'India' ? 'Register for SAT' : 'Start Test Prep',
        description: country === 'India'
          ? 'Register for an upcoming SAT test date in India. Aim for spring of junior year.'
          : 'Begin focused SAT/ACT preparation. Consider a study schedule or prep course.',
        category: 'testing',
        priority: 'high'
      };
    }
  }

  /**
   * Get years remaining to improve
   */
  private static getYearsToImprove(grade: string): number {
    switch (grade) {
      case '9th': return 4;
      case '10th': return 3;
      case '11th': return 2;
      default: return 1;
    }
  }

  /**
   * Validate India-specific factors
   */
  private static async validateIndiaFactors(
    school: School,
    profile: StudentProfile,
    requirements: any
  ): Promise<IndiaValidationFactors> {
    // Get board system from profile
    const boardSystem = (profile as any).indianBoardSystem || 'CBSE';

    // Convert GPA if we have percentage
    let convertedGPA = profile.gpa || 0;
    let gpaConversionConfidence: 'high' | 'medium' | 'low' = 'medium';

    if ((profile as any).indianPercentage) {
      try {
        const conversion = CredentialEvaluationService.convertGradeToGPA(
          (profile as any).indianPercentage,
          boardSystem
        );
        convertedGPA = conversion.usGpa;
        gpaConversionConfidence = conversion.confidence;
      } catch (error) {
        console.warn('GPA conversion failed:', error);
      }
    }

    // Check TOEFL requirements
    const toeflMinimum = 100; // Most competitive schools require 100+
    const currentToefl = (profile as any).toeflScore || null;
    const toeflGap = currentToefl ? Math.max(0, toeflMinimum - currentToefl) : toeflMinimum;

    // Check IELTS alternative
    const ieltsMinimum = 7.0;
    const currentIelts = (profile as any).ieltsScore || null;
    const ieltsGap = currentIelts ? Math.max(0, ieltsMinimum - currentIelts) : ieltsMinimum;

    // Determine documents needed
    const documentsNeeded: string[] = [];
    const documentsCompleted: string[] = [];

    if (!(profile as any).hasCredentialEvaluation) {
      documentsNeeded.push('WES/ECE credential evaluation');
    } else {
      documentsCompleted.push('Credential evaluation');
    }

    if (!(profile as any).hasBankStatements) {
      documentsNeeded.push('Bank statements (6 months)');
    } else {
      documentsCompleted.push('Bank statements');
    }

    if (!(profile as any).hasAffidavit) {
      documentsNeeded.push('Affidavit of support');
    } else {
      documentsCompleted.push('Affidavit of support');
    }

    if (!(profile as any).hasPassportCopy) {
      documentsNeeded.push('Passport copy');
    } else {
      documentsCompleted.push('Passport copy');
    }

    // Estimate costs (simplified - would use actual school data in production)
    const estimatedYearlyCost = school.tuitionInState || school.tuitionOutState || school.tuition || 50000;
    const estimatedTotalCost = estimatedYearlyCost * 4;

    // International-friendly score (based on available data)
    const intlStudentPercent = (school as any).internationalStudentPercent || 10;
    const internationalFriendlyScore = Math.min(10, Math.round(intlStudentPercent / 2) + 3);

    // Financial aid availability (simplified)
    const needBlindForInternational = false; // Only a few schools are need-blind for intl
    const financialAidAvailable = true; // Most schools offer some aid
    const meetsFullNeed = false; // Conservative default

    return {
      boardSystem,
      gpaConversionConfidence,
      convertedGPA,
      originalPercentage: (profile as any).indianPercentage,

      toeflRequired: true,
      toeflMinimum,
      currentToeflScore: currentToefl,
      toeflGap,
      ieltsAlternative: {
        minimum: ieltsMinimum,
        currentScore: currentIelts,
        gap: ieltsGap
      },

      estimatedTotalCost,
      estimatedYearlyCost,
      financialAidAvailable,
      needBlindForInternational,
      meetsFullNeed,
      documentsNeeded,
      documentsCompleted,

      internationalAcceptanceRate: null, // Would need school-specific data
      internationalStudentPercent: intlStudentPercent,
      requiresCredentialEvaluation: true,
      acceptedCredentialServices: ['WES', 'ECE', 'NACES members'],
      internationalFriendlyScore,

      visaTimelineCompatible: true,
      i20ProcessingTime: '2-4 weeks after deposit',
      recommendedApplicationRound: 'either',

      interviewRequired: (school as any).interviewRequired || false,
      interviewFormat: 'virtual',
      additionalEssaysRequired: true,
      cssProfileRequired: financialAidAvailable
    };
  }

  /**
   * Fallback validation if main validation fails
   */
  private static getFallbackValidation(
    school: School,
    major: string,
    grade: string,
    country: string
  ): ValidationResult {
    return {
      school,
      major,
      classification: 'reach', // Conservative default
      message: {
        headline: `Let's explore ${school.name}`,
        subtext: 'We need more information to give you accurate guidance. Complete your profile for personalized recommendations.',
        tone: grade === '9th' ? 'encouraging' : 'realistic-optimistic',
        showAlternatives: false,
        emphasizeTimeline: grade !== '11th'
      },
      gaps: {
        overall: {
          readiness: 50,
          confidence: 'low'
        }
      },
      alternatives: [],
      firstAction: this.getDefaultFirstAction(grade, country),
      yearsToImprove: this.getYearsToImprove(grade)
    };
  }
}
