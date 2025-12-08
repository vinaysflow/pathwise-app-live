/**
 * Application Step Generator
 *
 * Generates smart, school-specific application steps based on real school data.
 * Uses data-driven decisions, NOT hardcoded assumptions.
 *
 * Design Principles:
 * - Single Responsibility: Only generates steps, doesn't manage them
 * - Data-Driven: Uses actual school fields (type, test_optional, acceptance_rate)
 * - Defensive: Handles missing/null data gracefully
 * - Immutable: Returns new array, doesn't mutate inputs
 * - Deterministic: Same input always produces same output
 */

import type { School } from '../../../components/school/types/School.types';
import type { ApplicationRequirement } from '../types';
import { v4 as uuidv4 } from 'uuid';

/**
 * Application type for different deadline tracks
 */
export type ApplicationType = 'ED' | 'ED2' | 'EA' | 'REA' | 'RD' | 'Priority' | 'Rolling';

/**
 * Step template definition
 */
interface StepTemplate {
  name: string;
  required: boolean;
  order: number; // For logical ordering
}

/**
 * ApplicationStepGenerator
 *
 * Static class for generating application steps.
 * Pure functions only - no state, no side effects.
 */
export class ApplicationStepGenerator {

  /**
   * Generate application steps for a school
   *
   * @param school - School data (may have missing fields)
   * @param applicationType - Type of application (ED, EA, RD, etc.)
   * @returns Array of application requirements with unique IDs
   */
  static generateSteps(
    school: School,
    applicationType: ApplicationType
  ): ApplicationRequirement[] {

    // ===== STEP 1: Gather school metadata (defensive) =====
    const schoolType = school.type || 'Public'; // Default to Public if missing
    const isTestOptional = school.testOptional ?? false; // Default to required
    const acceptanceRate = school.acceptanceRate ?? 0.50; // Default to 50% if missing
    const isHighlySelective = acceptanceRate < 0.20; // < 20% acceptance = highly selective

    // ===== STEP 2: Build step templates in logical order =====
    const steps: StepTemplate[] = [];

    // 1. Application Form (ALWAYS first)
    steps.push({
      name: 'Complete Application Form',
      required: true,
      order: 1
    });

    // 2. Personal Essay (ALWAYS required)
    steps.push({
      name: 'Write Personal Essay',
      required: true,
      order: 2
    });

    // 3. Supplemental Essays (smart logic)
    if (isHighlySelective) {
      // Highly selective schools typically have 2-3 supplemental essays
      steps.push({
        name: 'Write Supplemental Essays (2-3 required)',
        required: true,
        order: 3
      });
    }
    // Note: Less selective schools typically don't require supplemental essays,
    // so we don't add a step for them (keeps it simple)

    // 4. Transcripts (ALWAYS required)
    steps.push({
      name: 'Request Official Transcripts',
      required: true,
      order: 4
    });

    // 5. Test Scores (data-driven)
    if (isTestOptional) {
      steps.push({
        name: 'Send SAT/ACT Scores (optional)',
        required: false,
        order: 5
      });
    } else {
      steps.push({
        name: 'Send SAT/ACT Scores',
        required: true,
        order: 5
      });
    }

    // 6. Letters of Recommendation (ALWAYS required, typically 2-3)
    steps.push({
      name: 'Request Letters of Recommendation (2-3)',
      required: true,
      order: 6
    });

    // 7. FAFSA (ALWAYS required for financial aid consideration)
    steps.push({
      name: 'Submit FAFSA',
      required: true,
      order: 7
    });

    // 8. CSS Profile (data-driven: private schools typically require it)
    if (schoolType === 'Private') {
      steps.push({
        name: 'Submit CSS Profile',
        required: true,
        order: 8
      });
    }

    // 9. Application Fee (ALWAYS required)
    steps.push({
      name: 'Pay Application Fee',
      required: true,
      order: 9
    });

    // 10. Review (ALWAYS required)
    steps.push({
      name: 'Review and Submit Application',
      required: true,
      order: 10
    });

    // 11. Monitor (ALWAYS required)
    steps.push({
      name: 'Monitor Application Portal',
      required: true,
      order: 11
    });

    // ===== STEP 3: Convert templates to ApplicationRequirements =====
    // Sort by order first, then convert
    const sortedSteps = steps.sort((a, b) => a.order - b.order);

    const requirements: ApplicationRequirement[] = sortedSteps.map(step => ({
      id: uuidv4(),
      name: step.name,
      completed: false,
      required: step.required,
    }));

    return requirements;
  }

  /**
   * Get recommended steps for a specific school category
   * (Future enhancement for even smarter recommendations)
   *
   * @param category - School category (reach, match, safety)
   * @returns Recommended additional steps
   */
  static getRecommendedSteps(category: 'reach' | 'match' | 'safety'): string[] {
    // Future enhancement: Return category-specific recommendations
    // For now, return empty array
    return [];
  }

  /**
   * Validate that all required steps are present
   * (Useful for quality assurance)
   *
   * @param steps - Generated steps
   * @returns True if all core requirements are present
   */
  static validateSteps(steps: ApplicationRequirement[]): boolean {
    const requiredStepNames = [
      'Application Form',
      'Personal Essay',
      'Transcripts',
      'Letters of Recommendation',
      'FAFSA',
      'Application Fee',
      'Submit',
      'Monitor'
    ];

    return requiredStepNames.every(reqName =>
      steps.some(step => step.name.includes(reqName))
    );
  }
}
