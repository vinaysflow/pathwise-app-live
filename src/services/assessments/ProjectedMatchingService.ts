/**
 * Projected Matching Service
 *
 * Allows Grade 9-11 students to see projected college matches based on assessment goals.
 * Extracts target GPA/SAT from assessment recommendations and creates projected profiles.
 */

import type { StudentProfile } from '../../types/StudentProfile.types';
import type { School } from '../../types/School.types';
import { classifySchool } from '../classification/classifySchool';
import { logError } from '../../utils/monitoring';

/**
 * Projected matching result
 */
export interface ProjectedMatchingResult {
  /** Target GPA from assessment */
  targetGPA: number;
  /** Target SAT from assessment */
  targetSAT: number | null;
  /** Schools that improve from Reach to Match/Safety */
  improvedSchools: ImprovedSchool[];
  /** Encouraging message */
  message: string;
}

/**
 * School with current and projected classifications
 */
export interface ImprovedSchool {
  school: School;
  currentCategory: 'safety' | 'match' | 'reach';
  projectedCategory: 'safety' | 'match' | 'reach';
  currentProbability: number;
  projectedProbability: number;
}

/**
 * Extract target GPA and SAT from assessment recommendations
 * Looks for patterns like "aim for 3.5 GPA" or "target 1400 SAT"
 */
function extractTargetsFromRecommendations(recommendations: string[]): {
  targetGPA: number | null;
  targetSAT: number | null;
} {
  let targetGPA: number | null = null;
  let targetSAT: number | null = null;

  const gpaPattern = /(?:aim|target|goal|reach|achieve).*?(\d\.\d+).*?(?:gpa|grade)/i;
  const satPattern = /(?:aim|target|goal|reach|achieve).*?(\d{3,4}).*?(?:sat|score)/i;

  for (const rec of recommendations) {
    // Try to extract GPA
    if (!targetGPA) {
      const gpaMatch = rec.match(gpaPattern);
      if (gpaMatch) {
        const gpa = parseFloat(gpaMatch[1]);
        if (gpa >= 2.0 && gpa <= 4.5) {
          targetGPA = gpa;
        }
      }
    }

    // Try to extract SAT
    if (!targetSAT) {
      const satMatch = rec.match(satPattern);
      if (satMatch) {
        const sat = parseInt(satMatch[1]);
        if (sat >= 800 && sat <= 1600) {
          targetSAT = sat;
        }
      }
    }
  }

  // Default targets if not found in recommendations
  if (!targetGPA) {
    // Default: aim for 0.3 GPA improvement
    targetGPA = null; // Will be calculated from current GPA
  }

  if (!targetSAT) {
    // Default: aim for 100-200 point improvement
    targetSAT = null; // Will be calculated from current SAT
  }

  return { targetGPA, targetSAT };
}

/**
 * Create projected profile with target stats
 */
function createProjectedProfile(
  currentProfile: StudentProfile,
  targetGPA: number | null,
  targetSAT: number | null
): StudentProfile {
  const projected = { ...currentProfile };

  // Set target GPA (default: +0.3 if current GPA exists, else 3.5)
  if (targetGPA !== null) {
    projected.gpa = targetGPA;
  } else if (currentProfile.gpa) {
    projected.gpa = Math.min(4.0, currentProfile.gpa + 0.3);
  } else {
    projected.gpa = 3.5; // Default target
  }

  // Set target SAT (default: +150 if current SAT exists, else 1300)
  if (targetSAT !== null) {
    projected.satScore = targetSAT;
  } else if (currentProfile.satScore) {
    projected.satScore = Math.min(1600, currentProfile.satScore + 150);
  } else if (currentProfile.actScore) {
    // Convert ACT to SAT estimate (+150 points)
    const actToSat = (act: number) => {
      const conversion: Record<number, number> = {
        36: 1600, 35: 1540, 34: 1500, 33: 1460, 32: 1420,
        31: 1380, 30: 1340, 29: 1300, 28: 1260, 27: 1220,
      };
      return conversion[act] || act * 40 + 400;
    };
    projected.satScore = Math.min(1600, actToSat(currentProfile.actScore) + 150);
  } else {
    projected.satScore = 1300; // Default target
  }

  return projected;
}

/**
 * Generate projected matching results for Grade 9-11 students
 *
 * @param currentProfile - Current student profile
 * @param schools - List of schools to evaluate
 * @param recommendations - Assessment recommendations (from MicroAssessmentService)
 * @returns ProjectedMatchingResult with improved schools
 */
export function generateProjectedMatches(
  currentProfile: StudentProfile,
  schools: School[],
  recommendations: string[] = []
): ProjectedMatchingResult {
  try {
    // Extract target GPA/SAT from recommendations
    const { targetGPA, targetSAT } = extractTargetsFromRecommendations(recommendations);

    // Create projected profile
    const projectedProfile = createProjectedProfile(currentProfile, targetGPA, targetSAT);

    // Classify schools with both current and projected profiles
    const improvedSchools: ImprovedSchool[] = [];

    for (const school of schools) {
      try {
        const currentClassification = classifySchool(currentProfile, school, true);
        const projectedClassification = classifySchool(projectedProfile, school, true);

        const currentCategory = currentClassification.category;
        const projectedCategory = projectedClassification.category;

        // Check if school improves from Reach to Match/Safety
        const improves = currentCategory === 'reach' && 
                        (projectedCategory === 'match' || projectedCategory === 'safety');

        // Also include schools that improve from Match to Safety
        const improvesToSafety = currentCategory === 'match' && projectedCategory === 'safety';

        if (improves || improvesToSafety) {
          improvedSchools.push({
            school,
            currentCategory,
            projectedCategory,
            currentProbability: currentClassification.chance,
            projectedProbability: projectedClassification.chance,
          });
        }
      } catch (error) {
        // Skip schools that can't be classified
        logError('Error classifying school for projected match', error as Error, {
          schoolName: school.name,
        });
      }
    }

    // Sort by improvement (largest probability increase first)
    improvedSchools.sort((a, b) => 
      (b.projectedProbability - b.currentProbability) - 
      (a.projectedProbability - a.currentProbability)
    );

    // Generate encouraging message
    const finalGPA = projectedProfile.gpa || 0;
    const finalSAT = projectedProfile.satScore || 0;
    let message = `By achieving a ${finalGPA.toFixed(1)} GPA`;
    if (finalSAT > 0) {
      message += ` and ${finalSAT} SAT score`;
    }
    message += `, you could unlock ${improvedSchools.length} additional school${improvedSchools.length !== 1 ? 's' : ''} as Match or Safety options!`;

    return {
      targetGPA: finalGPA,
      targetSAT: finalSAT,
      improvedSchools,
      message,
    };
  } catch (error) {
    logError('Error generating projected matches', error as Error);
    return {
      targetGPA: 0,
      targetSAT: null,
      improvedSchools: [],
      message: 'Error generating projected matches',
    };
  }
}
