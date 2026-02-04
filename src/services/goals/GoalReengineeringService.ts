/**
 * Goal Reengineering Service
 * 
 * Calculates requirements, analyzes gaps, and generates action plans
 * with comprehensive fallback logic leveraging existing systems.
 * 
 * Key Features:
 * - 5-tier fallback for requirements (leverages SmartDataAggregator)
 * - 3-tier fallback for gap analysis (real → proxy → forward-looking)
 * - Confidence-aware action plan generation
 * - International student adjustments (India)
 * - Progress tracking
 */

import { SmartDataAggregator } from '../data/SmartDataAggregator';
import { ConfidenceCalculator } from '../matching/utils/confidenceCalculator';
import { CredentialEvaluationService } from '../india/CredentialEvaluationService';
import { convertActToSat } from '../classification/utils/classificationHelpers';
import { logError } from '../../utils/monitoring';
import type { StudentProfile } from '../../types/StudentProfile.types';
import type { School } from '../../types/School.types';
import type {
  StudentGoal,
  RequirementsWithConfidence,
  GapAnalysisWithConfidence,
  ActionPlanWithConfidence,
  ActionPlanItem
} from '../../types/GoalTypes';

/**
 * Helper types for internal use
 */
interface ValidationResult {
  isValid: boolean;
  confidence: number;
  missingFields: string[];
  warnings: string[];
}

interface ProfileValidation {
  hasAcademicData: boolean;
  hasProxyData: boolean;
  confidence: number;
  dataSources: string[];
}

interface CurrentStateWithConfidence {
  gpa: number | null;
  sat: number | null;
  confidence: number;
  source: 'real' | 'estimated';
}

/**
 * Goal Reengineering Service
 */
export class GoalReengineeringService {
  /**
   * Calculate requirements with 5-tier fallback
   * Leverages SmartDataAggregator for robust data access
   */
  static async calculateRequirements(
    targetSchool: School,
    targetMajor: string,
    country: 'US' | 'India'
  ): Promise<RequirementsWithConfidence> {
    try {
      // Input validation
      if (!targetSchool) {
        logError(new Error('Target school is required'), {
          component: 'GoalReengineeringService',
          action: 'calculateRequirements'
        });
        return this.getDefaultRequirements(targetMajor, country);
      }

      // STEP 1: Validate school data quality
      const validation = this.validateSchoolData(targetSchool);
      if (!validation.isValid) {
        // Use benchmarks as last resort
        return this.getBenchmarkRequirements(targetSchool, targetMajor, country);
      }

      // STEP 2: Get academic data (leverages SmartDataAggregator 5-tier fallback)
      const academicData = SmartDataAggregator.getAcademicData(targetSchool);
      
      // STEP 3: Get program data (leverages SmartDataAggregator fallback)
      const programData = SmartDataAggregator.getProgramData(targetSchool);
      
      // STEP 4: Calculate base requirements
      let requirements: RequirementsWithConfidence = {
        academic: {
          targetGPA: academicData.gpa75 || academicData.gpa25 || 3.5,
          targetSAT: academicData.sat75 || academicData.sat25 || 1200,
          targetACT: this.convertSATToACT(academicData.sat75 || academicData.sat25 || 1200),
        },
        confidence: academicData.confidence,
        source: academicData.source,
        sourceDetails: academicData.sourceDetails,
        warnings: validation.warnings
      };

      // STEP 5: Apply major-specific adjustments (if program data available)
      if (targetMajor && programData.programs.length > 0) {
        const majorAdjustment = this.getMajorAdjustment(targetMajor, programData);
        requirements.academic.targetSAT = Math.ceil(
          requirements.academic.targetSAT! * majorAdjustment.satMultiplier
        );
        requirements.academic.targetGPA = Math.min(4.0,
          requirements.academic.targetGPA + majorAdjustment.gpaBoost
        );
        // Reduce confidence slightly for adjustments
        requirements.confidence = Math.max(requirements.confidence - 5, 10);
        requirements.warnings = [
          ...(requirements.warnings || []),
          'Requirements adjusted based on major competitiveness'
        ];
      }

      // STEP 6: Apply international adjustments (India)
      if (country === 'India') {
        requirements = this.applyInternationalAdjustments(requirements, targetMajor);
      }

      // STEP 7: Add test prep requirements (India)
      if (country === 'India') {
        requirements.testPrep = {
          toeflTarget: (targetSchool as any).toefl_min_score || 100,
          ieltsTarget: (targetSchool as any).ielts_min_score || 7.0,
        };
      }

      return requirements;

    } catch (error) {
      logError(error as Error, {
        component: 'GoalReengineeringService',
        action: 'calculateRequirements',
        metadata: {
          schoolName: targetSchool?.name,
          major: targetMajor,
          country
        }
      });
      // Graceful degradation: return default requirements
      return this.getDefaultRequirements(targetMajor, country);
    }
  }

  /**
   * Analyze gaps with 3-tier fallback
   */
  static analyzeGaps(
    currentProfile: StudentProfile,
    requirements: RequirementsWithConfidence,
    hasAcademicData: boolean
  ): GapAnalysisWithConfidence {
    try {
      // STEP 1: Validate student profile
      const profileValidation = this.validateStudentProfile(currentProfile);
      
      // STEP 2: Get current state (multi-tier fallback)
      let currentState: CurrentStateWithConfidence | null = null;
      
      if (profileValidation.hasAcademicData) {
        // Tier 1: Real data (95% confidence)
        currentState = {
          gpa: currentProfile.gpa || null,
          sat: currentProfile.satScore || 
               (currentProfile.actScore ? convertActToSat(currentProfile.actScore) : null),
          confidence: 95,
          source: 'real'
        };
      } else if (profileValidation.hasProxyData) {
        // Tier 2: Proxy data (70% confidence)
        currentState = {
          gpa: this.estimateGPAFromProxy(currentProfile.middleSchoolGrades),
          sat: currentProfile.practiceTestScore || null,
          confidence: 70,
          source: 'estimated'
        };
      }
      
      // STEP 3: If no current state, return forward-looking only
      if (!currentState) {
        return {
          timeline: this.calculateTimeline(currentProfile.grade),
          confidence: 0,
          source: 'none',
          message: "We'll help you build your path from scratch!",
          academic: null
        };
      }
      
      // STEP 4: Calculate gaps (only if we have current state)
      const gaps: GapAnalysisWithConfidence = {
        academic: {
          gpaGap: currentState.gpa 
            ? requirements.academic.targetGPA - currentState.gpa 
            : null,
          satGap: currentState.sat 
            ? requirements.academic.targetSAT! - currentState.sat 
            : null,
        },
        timeline: this.calculateTimeline(
          currentProfile.grade,
          undefined // No deadline in requirements yet
        ),
        confidence: Math.min(currentState.confidence, requirements.confidence),
        source: `${currentState.source} + ${requirements.source}`
      };
      
      return gaps;
      
    } catch (error) {
      logError(error as Error, {
        component: 'GoalReengineeringService',
        action: 'analyzeGaps'
      });
      // Graceful degradation: return forward-looking roadmap
      return {
        timeline: this.calculateTimeline(currentProfile?.grade || '12th'),
        confidence: 0,
        source: 'error',
        message: 'Unable to calculate gaps. Here\'s a general roadmap to get started.',
        academic: null
      };
    }
  }

  /**
   * Generate action plan with confidence-aware logic
   */
  static generateActionPlan(
    gaps: GapAnalysisWithConfidence | null,
    requirements: RequirementsWithConfidence,
    currentProfile: StudentProfile,
    hasData: boolean
  ): ActionPlanWithConfidence {
    try {
      // High confidence (80-100): Specific, data-driven plan
      if (hasData && gaps && gaps.confidence >= 80) {
        return {
          items: this.generateGapBasedPlan(gaps, requirements, currentProfile),
          confidence: gaps.confidence,
          source: 'data-driven',
          note: 'Based on your current academic profile'
        };
      }
      
      // Medium confidence (50-79): General plan with some specifics
      if (hasData && gaps && gaps.confidence >= 50) {
        return {
          items: this.generateHybridPlan(gaps, requirements, currentProfile),
          confidence: gaps.confidence,
          source: 'estimated',
          note: 'Based on estimated data. Update as you get real grades!'
        };
      }
      
      // Low confidence (<50) or no data: Forward-looking roadmap
      return {
        items: this.generateForwardLookingPlan(requirements, currentProfile),
        confidence: Math.max(requirements.confidence, 20),
        source: 'roadmap',
        note: 'This is a general roadmap. Focus on building a strong foundation!'
      };
      
    } catch (error) {
      logError(error as Error, {
        component: 'GoalReengineeringService',
        action: 'generateActionPlan'
      });
      // Graceful degradation: return basic forward-looking plan
      return {
        items: this.getBasicRoadmap(currentProfile?.grade || '12th'),
        confidence: 10,
        source: 'default',
        note: 'Here\'s a general roadmap to get started.'
      };
    }
  }

  /**
   * Track progress from StudentProfile updates
   */
  static trackProgress(
    goal: StudentGoal,
    profile: StudentProfile
  ): StudentGoal['progress'] {
    try {
      const currentGPA = profile.gpa;
      const currentSAT = profile.satScore || 
        (profile.actScore ? convertActToSat(profile.actScore) : null);
      
      // Calculate completion percentage based on action plan
      const actionPlan = goal.actionPlan?.items || [];
      const completedItems = actionPlan.filter(item => item.completed);
      const completionPercentage = actionPlan.length > 0
        ? Math.round((completedItems.length / actionPlan.length) * 100)
        : 0;
      
      return {
        currentGPA,
        currentSAT,
        currentAPs: profile.currentCourses?.filter(c => c.includes('AP')) || [],
        milestonesCompleted: completedItems.map(item => item.id),
        lastUpdated: new Date().toISOString(),
        completionPercentage
      };
    } catch (error) {
      logError(error as Error, {
        component: 'GoalReengineeringService',
        action: 'trackProgress'
      });
      return {
        milestonesCompleted: [],
        lastUpdated: new Date().toISOString(),
        completionPercentage: 0
      };
    }
  }

  // ============================================
  // Helper Methods (with fallbacks)
  // ============================================

  /**
   * Validate school data quality
   */
  private static validateSchoolData(school: School): ValidationResult {
    const missing: string[] = [];
    const warnings: string[] = [];
    let confidence = 100;
    
    // Check critical fields
    if (!school.gpa25 && !school.gpa75 && !(school as any).gpa_25 && !(school as any).gpa_75) {
      missing.push('GPA ranges');
      confidence -= 30;
    }
    
    if (!school.sat25 && !school.sat75 && !(school as any).sat_25th && !(school as any).sat_75th) {
      missing.push('SAT ranges');
      confidence -= 40;
    }
    
    const acceptanceRate = (school as any).acceptance_rate ?? (school as any).ar ?? school.acceptanceRate;
    const hasAcceptanceRate = typeof acceptanceRate === 'number' && acceptanceRate > 0;
    if (!hasAcceptanceRate) {
      warnings.push('Acceptance rate missing - using 50% default');
      confidence -= 20;
    }
    
    // Check if we have enough data to calculate requirements
    const hasMinimalData = 
      (school.gpa25 || school.gpa75 || (school as any).gpa_25 || (school as any).gpa_75 ||
       school.sat25 || school.sat75 || (school as any).sat_25th || (school as any).sat_75th) ||
      hasAcceptanceRate;
    
    return {
      isValid: !!hasMinimalData,
      confidence: Math.max(0, confidence),
      missingFields: missing,
      warnings: warnings
    };
  }

  /**
   * Validate student profile data
   */
  private static validateStudentProfile(profile: StudentProfile): ProfileValidation {
    const sources: string[] = [];
    let confidence = 0;
    
    // Check real data
    if (profile.gpa) {
      sources.push('Real GPA');
      confidence += 50;
    }
    
    if (profile.satScore || profile.actScore) {
      sources.push('Real test scores');
      confidence += 40;
    }
    
    // Check proxy data
    if (profile.middleSchoolGrades) {
      sources.push('Middle school grades (estimated)');
      confidence += 20;
    }
    
    if (profile.practiceTestScore) {
      sources.push('Practice test (estimated)');
      confidence += 15;
    }
    
    return {
      hasAcademicData: confidence >= 50,
      hasProxyData: confidence >= 20 && confidence < 50,
      confidence: Math.min(100, confidence),
      dataSources: sources
    };
  }

  /**
   * Estimate GPA from middle school grades proxy
   */
  private static estimateGPAFromProxy(
    middleSchoolGrades?: StudentProfile['middleSchoolGrades']
  ): number | null {
    if (!middleSchoolGrades) return null;
    
    const estimates: Record<string, number> = {
      'mostly-as': 3.7,
      'mix-ab': 3.5,
      'mostly-bs': 3.2,
      'mix-bc': 2.9,
      'other': 3.0,
    };
    
    return estimates[middleSchoolGrades] || null;
  }

  /**
   * Get major competitiveness multiplier
   */
  private static getMajorCompetitiveness(major: string): number {
    const competitiveMajors = ['Computer Science', 'Engineering', 'Medicine', 'Pre-Med'];
    const majorLower = major.toLowerCase();
    if (competitiveMajors.some(m => majorLower.includes(m.toLowerCase()))) {
      return 1.15; // 15% higher SAT needed
    }
    return 1.10; // 10% default
  }

  /**
   * Apply international student adjustments
   */
  private static applyInternationalAdjustments(
    requirements: RequirementsWithConfidence,
    major: string
  ): RequirementsWithConfidence {
    const multiplier = this.getMajorCompetitiveness(major);
    
    return {
      ...requirements,
      academic: {
        ...requirements.academic,
        targetSAT: Math.ceil(requirements.academic.targetSAT! * multiplier),
        targetGPA: Math.min(4.0, requirements.academic.targetGPA + 0.1),
      },
      confidence: Math.max(requirements.confidence - 5, 10),
      warnings: [
        ...(requirements.warnings || []),
        'Requirements adjusted for international student competitiveness'
      ]
    };
  }

  /**
   * Get default requirements when all else fails
   */
  private static getDefaultRequirements(
    major: string,
    country: 'US' | 'India'
  ): RequirementsWithConfidence {
    const multiplier = country === 'India' ? 1.15 : 1.0;
    const majorMultiplier = this.getMajorCompetitiveness(major);
    
    return {
      academic: {
        targetGPA: 3.5,
        targetSAT: Math.ceil(1200 * multiplier * majorMultiplier),
        targetACT: Math.ceil(24 * multiplier * majorMultiplier),
      },
      confidence: 10,
      source: 'default',
      note: 'Requirements are general estimates. Actual requirements may vary significantly.',
      warnings: ['Using default requirements - school data not available']
    };
  }

  /**
   * Get benchmark requirements
   */
  private static getBenchmarkRequirements(
    school: School,
    major: string,
    country: 'US' | 'India'
  ): RequirementsWithConfidence {
    const academicData = SmartDataAggregator.getAcademicData(school);
    
    return {
      academic: {
        targetGPA: academicData.gpa75 || academicData.gpa25 || 3.5,
        targetSAT: academicData.sat75 || academicData.sat25 || 1200,
        targetACT: this.convertSATToACT(academicData.sat75 || academicData.sat25 || 1200),
      },
      confidence: 20,
      source: 'benchmark',
      note: 'Requirements estimated from national benchmarks. Actual requirements may vary significantly.',
      warnings: ['School data incomplete - using benchmark estimates']
    };
  }

  /**
   * Convert SAT to ACT
   */
  private static convertSATToACT(sat: number): number {
    // Rough conversion: SAT 1200 ≈ ACT 24, SAT 1600 ≈ ACT 36
    if (sat <= 800) return 12;
    if (sat >= 1600) return 36;
    return Math.round(12 + (sat - 800) / 20);
  }

  /**
   * Calculate timeline
   */
  private static calculateTimeline(
    grade?: string,
    deadline?: string
  ): { monthsUntilDeadline: number; monthsUntilTest: number } {
    let monthsUntilDeadline = 12;
    
    if (deadline) {
      const deadlineDate = new Date(deadline);
      const now = new Date();
      monthsUntilDeadline = Math.max(0, 
        Math.round((deadlineDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24 * 30))
      );
    } else {
      // Estimate from grade
      const gradeMonths: Record<string, number> = {
        '9th': 36,
        '10th': 24,
        '11th': 12,
        '12th': 6,
      };
      monthsUntilDeadline = gradeMonths[grade || '12th'] || 12;
    }
    
    // Estimate test date (typically 6-12 months before deadline)
    const monthsUntilTest = Math.max(3, monthsUntilDeadline - 6);
    
    return { monthsUntilDeadline, monthsUntilTest };
  }

  /**
   * Generate gap-based action plan
   */
  private static generateGapBasedPlan(
    gaps: GapAnalysisWithConfidence,
    requirements: RequirementsWithConfidence,
    profile: StudentProfile
  ): ActionPlanItem[] {
    const items: ActionPlanItem[] = [];
    const grade = profile.grade || '12th';
    let itemId = 1;
    
    // GPA gap actions
    if (gaps.academic?.gpaGap && gaps.academic.gpaGap > 0) {
      items.push({
        id: `gpa-improvement-${itemId++}`,
        category: 'academic',
        task: `Raise GPA by ${gaps.academic.gpaGap.toFixed(2)} points`,
        description: `Focus on getting A's in all classes to reach target GPA of ${requirements.academic.targetGPA}`,
        priority: 'high',
        gradeLevel: grade,
        estimatedHours: Math.ceil(gaps.academic.gpaGap * 20), // ~20 hours per 0.1 GPA
        completed: false
      });
    }
    
    // SAT gap actions
    if (gaps.academic?.satGap && gaps.academic.satGap > 0) {
      items.push({
        id: `sat-prep-${itemId++}`,
        category: 'test-prep',
        task: `Improve SAT score by ${gaps.academic.satGap} points`,
        description: `Start SAT prep ${gaps.timeline.monthsUntilTest} months before test date`,
        priority: 'high',
        gradeLevel: grade === '9th' ? '10th' : grade,
        estimatedHours: Math.ceil(gaps.academic.satGap / 10), // ~1 hour per 10 points
        completed: false
      });
    }
    
    return items;
  }

  /**
   * Generate hybrid plan (some data, some estimates)
   */
  private static generateHybridPlan(
    gaps: GapAnalysisWithConfidence,
    requirements: RequirementsWithConfidence,
    profile: StudentProfile
  ): ActionPlanItem[] {
    // Similar to gap-based but with less specificity
    const items = this.generateGapBasedPlan(gaps, requirements, profile);
    let itemId = items.length + 1;
    
    // Add general guidance items
    items.push({
      id: `general-guidance-${itemId++}`,
      category: 'academic',
      task: 'Focus on maintaining strong grades',
      description: 'Aim for A\'s in all classes to build a strong foundation',
      priority: 'medium',
      gradeLevel: profile.grade || '12th',
      estimatedHours: 0, // Ongoing
      completed: false
    });
    
    return items;
  }

  /**
   * Generate forward-looking roadmap (no current data)
   */
  private static generateForwardLookingPlan(
    requirements: RequirementsWithConfidence,
    profile: StudentProfile
  ): ActionPlanItem[] {
    const grade = profile.grade || '12th';
    const items: ActionPlanItem[] = [];
    let itemId = 1;
    
    items.push({
      id: `build-foundation-${itemId++}`,
      category: 'academic',
      task: 'Focus on getting A\'s in all classes',
      description: 'Build a strong academic foundation in 9th grade',
      priority: 'high',
      gradeLevel: grade,
      estimatedHours: 0, // Ongoing
      completed: false
    });
    
    items.push({
      id: `explore-interests-${itemId++}`,
      category: 'extracurricular',
      task: 'Explore different subjects to find interests',
      description: 'Try different courses to discover what you\'re passionate about',
      priority: 'medium',
      gradeLevel: grade,
      estimatedHours: 0,
      completed: false
    });
    
    items.push({
      id: `plan-tests-${itemId++}`,
      category: 'test-prep',
      task: 'Plan for PSAT in 10th grade',
      description: 'PSAT is good practice for SAT and can qualify you for National Merit',
      priority: 'low',
      gradeLevel: grade === '9th' ? '10th' : '11th',
      estimatedHours: 0,
      completed: false
    });
    
    return items;
  }

  /**
   * Get basic roadmap (fallback)
   */
  private static getBasicRoadmap(grade: string): ActionPlanItem[] {
    return [
      {
        id: 'basic-1',
        category: 'academic',
        task: 'Focus on strong grades',
        description: 'Maintain good grades throughout high school',
        priority: 'high',
        gradeLevel: grade,
        estimatedHours: 0,
        completed: false
      },
      {
        id: 'basic-2',
        category: 'test-prep',
        task: 'Plan for standardized tests',
        description: 'Research SAT/ACT and plan test dates',
        priority: 'medium',
        gradeLevel: grade,
        estimatedHours: 0,
        completed: false
      }
    ];
  }

  /**
   * Get major adjustment factors
   */
  private static getMajorAdjustment(
    major: string,
    programData: any
  ): { satMultiplier: number; gpaBoost: number } {
    const competitiveness = this.getMajorCompetitiveness(major);
    
    return {
      satMultiplier: competitiveness,
      gpaBoost: competitiveness > 1.1 ? 0.1 : 0.05
    };
  }
}
