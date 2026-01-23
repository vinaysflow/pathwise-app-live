/**
 * Goal Recommendation Service
 * 
 * Generates recommendations based on user goals:
 * - Schools that align with goal requirements
 * - Actions to improve goal progress
 * - Similar goals for inspiration
 */

import { SchoolService } from '../schools/SchoolService';
import { SmartDataAggregator } from '../data/SmartDataAggregator';
import { logError } from '../../utils/monitoring';
import type { StudentGoal } from '../../types/GoalTypes';
import type { StudentProfile } from '../../types/StudentProfile.types';
import type { School } from '../../types/School.types';

/**
 * Recommended school with match reason
 */
export interface RecommendedSchool {
  school: School;
  matchReason: string;
  matchScore: number; // 0-100
  category: 'similar' | 'safety' | 'reach' | 'target';
}

/**
 * Action recommendation
 */
export interface ActionRecommendation {
  id: string;
  type: 'academic' | 'test-prep' | 'extracurricular' | 'application' | 'timeline';
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  dueDate?: string;
  estimatedHours: number;
}

/**
 * Goal Recommendation Service
 */
export class GoalRecommendationService {
  /**
   * Get schools that align with goal requirements
   */
  static async getRecommendedSchools(
    goal: StudentGoal,
    allSchools: School[],
    currentProfile: StudentProfile
  ): Promise<RecommendedSchool[]> {
    try {
      if (!goal.requirements) {
        return [];
      }

      const requirements = goal.requirements;
      const recommendations: RecommendedSchool[] = [];

      // Filter schools that match goal requirements
      for (const school of allSchools) {
        const academicData = SmartDataAggregator.getAcademicData(school, currentProfile);
        let matchScore = 0;
        let matchReasons: string[] = [];
        let category: RecommendedSchool['category'] = 'target';

        // Check GPA match
        if (academicData.gpa75 && requirements.academic.targetGPA) {
          const gpaDiff = Math.abs(academicData.gpa75 - requirements.academic.targetGPA);
          if (gpaDiff <= 0.3) {
            matchScore += 30;
            matchReasons.push('GPA requirements match');
          } else if (gpaDiff <= 0.5) {
            matchScore += 15;
            matchReasons.push('GPA requirements close');
          }
        }

        // Check SAT match
        if (academicData.sat75 && requirements.academic.targetSAT) {
          const satDiff = Math.abs(academicData.sat75 - requirements.academic.targetSAT);
          if (satDiff <= 50) {
            matchScore += 30;
            matchReasons.push('SAT requirements match');
          } else if (satDiff <= 100) {
            matchScore += 15;
            matchReasons.push('SAT requirements close');
          }
        }

        // Check major match
        if (goal.targetMajor && school.strengths) {
          const major = Array.isArray(goal.targetMajor) ? goal.targetMajor[0] : goal.targetMajor;
          const majorLower = major.toLowerCase();
          const strengths = Array.isArray(school.strengths) 
            ? school.strengths.map(s => s.toLowerCase())
            : [String(school.strengths).toLowerCase()];
          
          if (strengths.some(s => s.includes(majorLower) || majorLower.includes(s))) {
            matchScore += 25;
            matchReasons.push(`Offers ${major} program`);
          }
        }

        // Check if similar to target school
        if (goal.targetSchoolId && school.id === goal.targetSchoolId) {
          // Skip the target school itself
          continue;
        }

        // Determine category
        if (academicData.gpa75 && requirements.academic.targetGPA) {
          if (academicData.gpa75 > requirements.academic.targetGPA + 0.3) {
            category = 'reach';
          } else if (academicData.gpa75 < requirements.academic.targetGPA - 0.3) {
            category = 'safety';
          }
        }

        // Only include schools with some match
        if (matchScore > 0) {
          recommendations.push({
            school,
            matchReason: matchReasons.join(', '),
            matchScore,
            category
          });
        }
      }

      // Sort by match score and return top 10
      return recommendations
        .sort((a, b) => b.matchScore - a.matchScore)
        .slice(0, 10);

    } catch (error) {
      logError(error as Error, {
        component: 'GoalRecommendationService',
        action: 'getRecommendedSchools'
      });
      return [];
    }
  }

  /**
   * Get actions to improve goal progress
   */
  static getActionRecommendations(
    goal: StudentGoal,
    currentProfile: StudentProfile
  ): ActionRecommendation[] {
    try {
      const recommendations: ActionRecommendation[] = [];
      const gaps = goal.gaps;
      const requirements = goal.requirements;

      if (!gaps || !requirements) {
        return [];
      }

      // GPA gap actions
      if (gaps.academic?.gpaGap && gaps.academic.gpaGap > 0) {
        recommendations.push({
          id: 'gpa-improvement',
          type: 'academic',
          title: `Raise GPA by ${gaps.academic.gpaGap.toFixed(2)} points`,
          description: `Focus on getting A's in all classes to reach target GPA of ${requirements.academic.targetGPA.toFixed(2)}`,
          priority: gaps.academic.gpaGap > 0.5 ? 'high' : 'medium',
          estimatedHours: Math.ceil(gaps.academic.gpaGap * 20), // ~20 hours per 0.1 GPA
        });
      }

      // SAT gap actions
      if (gaps.academic?.satGap && gaps.academic.satGap > 0) {
        recommendations.push({
          id: 'sat-prep',
          type: 'test-prep',
          title: `Improve SAT score by ${gaps.academic.satGap} points`,
          description: `Start SAT prep ${gaps.timeline.monthsUntilTest} months before test date`,
          priority: gaps.academic.satGap > 100 ? 'high' : 'medium',
          estimatedHours: Math.ceil(gaps.academic.satGap / 10), // ~1 hour per 10 points
        });
      }

      // AP gap actions
      if (gaps.academic?.apGap && gaps.academic.apGap.length > 0) {
        recommendations.push({
          id: 'ap-courses',
          type: 'academic',
          title: `Take AP courses: ${gaps.academic.apGap.join(', ')}`,
          description: `These AP courses will strengthen your application`,
          priority: 'medium',
          estimatedHours: gaps.academic.apGap.length * 120, // ~120 hours per AP course
        });
      }

      // Timeline actions
      if (gaps.timeline.monthsUntilDeadline <= 6) {
        recommendations.push({
          id: 'deadline-approaching',
          type: 'timeline',
          title: 'Application deadline approaching',
          description: `You have ${gaps.timeline.monthsUntilDeadline} months until the deadline. Start preparing application materials now.`,
          priority: gaps.timeline.monthsUntilDeadline <= 3 ? 'high' : 'medium',
          estimatedHours: 40,
        });
      }

      // Test prep timeline
      if (gaps.timeline.monthsUntilTest <= 3 && gaps.academic?.satGap && gaps.academic.satGap > 0) {
        recommendations.push({
          id: 'test-soon',
          type: 'test-prep',
          title: 'Test date approaching',
          description: `Your test is in ${gaps.timeline.monthsUntilTest} months. Intensify your prep now.`,
          priority: 'high',
          estimatedHours: 20,
        });
      }

      return recommendations;

    } catch (error) {
      logError(error as Error, {
        component: 'GoalRecommendationService',
        action: 'getActionRecommendations'
      });
      return [];
    }
  }

  /**
   * Get similar goals (for inspiration)
   */
  static getSimilarGoals(
    goal: StudentGoal,
    allGoals: StudentGoal[]
  ): StudentGoal[] {
    try {
      // Filter out the current goal
      const otherGoals = allGoals.filter(g => g.id !== goal.id);

      // Find goals with similar characteristics
      const similar: Array<{ goal: StudentGoal; similarity: number }> = [];

      for (const otherGoal of otherGoals) {
        let similarity = 0;

        // Same priority
        if (otherGoal.priority === goal.priority) {
          similarity += 30;
        }

        // Same major
        if (goal.targetMajor && otherGoal.targetMajor) {
          const goalMajor = Array.isArray(goal.targetMajor) ? goal.targetMajor[0] : goal.targetMajor;
          const otherMajor = Array.isArray(otherGoal.targetMajor) ? otherGoal.targetMajor[0] : otherGoal.targetMajor;
          if (goalMajor.toLowerCase() === otherMajor.toLowerCase()) {
            similarity += 40;
          }
        }

        // Similar GPA requirements
        if (goal.requirements?.academic?.targetGPA && otherGoal.requirements?.academic?.targetGPA) {
          const gpaDiff = Math.abs(
            goal.requirements.academic.targetGPA - otherGoal.requirements.academic.targetGPA
          );
          if (gpaDiff <= 0.2) {
            similarity += 30;
          }
        }

        if (similarity > 0) {
          similar.push({ goal: otherGoal, similarity });
        }
      }

      // Sort by similarity and return top 3
      return similar
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, 3)
        .map(item => item.goal);

    } catch (error) {
      logError(error as Error, {
        component: 'GoalRecommendationService',
        action: 'getSimilarGoals'
      });
      return [];
    }
  }
}
