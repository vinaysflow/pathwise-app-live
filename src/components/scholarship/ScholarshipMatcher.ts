/**
 * Scholarship Matching Algorithm
 *
 * Matches students with scholarships based on eligibility criteria
 * and calculates match scores, ROI, and other metrics
 */

import { SCHOLARSHIPS } from './ScholarshipDatabase';
import type {
  Scholarship,
  ScholarshipMatch,
  StudentProfile,
  MatchResult
} from './types/Scholarship.types';

const devLog = (...args: unknown[]) => { if (import.meta.env.DEV) devLog(...args); };

/**
 * Calculate scholarship match score for a student
 *
 * Scoring breakdown:
 * - GPA: 30 points (lenient partial credit)
 * - Major: 25 points
 * - Demographics: 20 points
 * - Income: 15 points
 * - Deadline proximity: 10 points
 *
 * @param scholarship - The scholarship to evaluate
 * @param studentProfile - Student's profile data
 * @returns Match result with score, missing requirements, and warnings
 */
export const calculateScholarshipMatch = (
  scholarship: Scholarship,
  studentProfile: StudentProfile
): MatchResult => {
  let score = 0;
  const maxScore = 100;
  const missingRequirements: string[] = [];
  const mayNotQualify: string[] = [];

  // Calculate days until deadline first (to filter expired scholarships)
  const deadline = new Date(scholarship.deadline);
  const now = new Date();
  const daysUntilDeadline = Math.floor((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  // Don't show expired scholarships
  if (daysUntilDeadline < 0) {
    return { score: 0, missingRequirements, mayNotQualify, daysUntilDeadline };
  }

  // Parse GPA if it's a string
  const studentGPA = typeof studentProfile.gpa === 'string'
    ? parseFloat(studentProfile.gpa)
    : (studentProfile.gpa || 0);

  // GPA Check (30 points) - More lenient
  if (scholarship.eligibility.gpa > 0) {
    if (studentGPA >= scholarship.eligibility.gpa) {
      score += 30;
    } else if (studentGPA > 0) {
      // Award partial points if close
      const gpaGap = scholarship.eligibility.gpa - studentGPA;
      if (gpaGap <= 0.3) {
        score += 15;
        mayNotQualify.push(`GPA slightly below minimum (${scholarship.eligibility.gpa}+)`);
      } else {
        score += 5;
        mayNotQualify.push(`GPA requirement: ${scholarship.eligibility.gpa}+`);
      }
    } else {
      score += 10; // Benefit of doubt if GPA not provided
      missingRequirements.push(`GPA requirement: ${scholarship.eligibility.gpa}+`);
    }
  } else {
    score += 30; // No GPA requirement
  }

  // Major Match (25 points) - Show even if major not selected
  if (scholarship.eligibility.majors.includes('all')) {
    score += 25;
  } else {
    const studentMajors = Array.isArray(studentProfile.actualMajor)
      ? studentProfile.actualMajor
      : (studentProfile.actualMajor ? [studentProfile.actualMajor] : []);

    const hasMatchingMajor = studentMajors.length > 0 && studentMajors.some(major =>
      scholarship.eligibility.majors.some(eligMajor =>
        major && (major.toLowerCase().includes(eligMajor.toLowerCase()) ||
                  eligMajor.toLowerCase().includes(major.toLowerCase()))
      )
    );

    if (hasMatchingMajor) {
      score += 25;
    } else if (studentMajors.length === 0 || !studentMajors[0]) {
      score += 12; // Give benefit of doubt
      missingRequirements.push(`Prefers ${scholarship.eligibility.majors.join(' or ')} majors`);
    } else {
      score += 8; // Minimal points even if doesn't match
      mayNotQualify.push(`Prefers ${scholarship.eligibility.majors.join(' or ')} majors`);
    }
  }

  // Demographics (20 points) - Show as preference, not hard requirement
  if (scholarship.eligibility.demographics.includes('all')) {
    score += 20;
  } else {
    let demographicMatch = false;

    if (scholarship.eligibility.demographics.includes('first-gen') && studentProfile.firstGeneration) {
      score += 20;
      demographicMatch = true;
    }
    if (scholarship.eligibility.demographics.includes('urm') && studentProfile.demographics) {
      score += 20;
      demographicMatch = true;
    }

    if (!demographicMatch) {
      if (!studentProfile.demographics && !studentProfile.firstGeneration) {
        score += 10; // Benefit of doubt
        missingRequirements.push(`May prefer: ${scholarship.eligibility.demographics.join(' or ')}`);
      } else {
        score += 5;
        mayNotQualify.push(`Prefers ${scholarship.eligibility.demographics.join(' or ')}`);
      }
    }
  }

  // Income Requirements (15 points) - Show as informational
  if (scholarship.eligibility.income === 'low') {
    if (studentProfile.familyIncome) {
      if (['<$30,000', '$30,000-$50,000'].includes(studentProfile.familyIncome)) {
        score += 15;
      } else if (['$50,000-$75,000'].includes(studentProfile.familyIncome)) {
        score += 8;
        mayNotQualify.push('May prefer lower income families');
      } else {
        score += 5;
        mayNotQualify.push('Typically for lower income families');
      }
    } else {
      score += 10; // Benefit of doubt
      missingRequirements.push('Income eligibility not specified');
    }
  } else {
    score += 15; // No income requirement
  }

  // Deadline Proximity (10 points) - Always award if not expired
  if (daysUntilDeadline > 0 && daysUntilDeadline < 365) {
    score += 10;
  }

  return {
    score: Math.round((score / maxScore) * 100),
    missingRequirements,
    mayNotQualify,
    daysUntilDeadline
  };
};

/**
 * Get scholarship count for a specific school
 *
 * Used by UI components to show scholarship badges on school cards
 *
 * @param schoolName - Name of the school
 * @param studentProfile - Student's profile data
 * @param debug - Enable debug logging
 * @returns Count of matching scholarships (>50% match score)
 */
export const getScholarshipsForSchool = (
  schoolName: string,
  studentProfile: StudentProfile,
  debug: boolean = false
): number => {
  try {
    if (debug) {
      devLog('🔍 getScholarshipsForSchool DEBUG:', {
        schoolName,
        homeState: studentProfile.homeState,
        gpa: studentProfile.gpa,
        actualMajor: studentProfile.actualMajor,
        familyIncome: studentProfile.familyIncome
      });
    }

    // Filter scholarships that are school-specific or state-specific ONLY
    // EXCLUDE national scholarships for badge count
    const relevantScholarships = SCHOLARSHIPS.filter(scholarship => {
      // School-specific scholarships
      if (scholarship.schoolRestrictions && scholarship.schoolRestrictions.length > 0) {
        return scholarship.schoolRestrictions.includes(schoolName);
      }

      // State-specific scholarships (with safety check)
      if (scholarship.stateRestrictions && scholarship.stateRestrictions.length > 0) {
        // Don't show state-specific scholarships if student hasn't selected a home state
        if (!studentProfile.homeState || studentProfile.homeState === '') {
          if (debug && scholarship.name.includes('Cal Grant')) {
            devLog(`❌ Rejecting ${scholarship.name} - no home state selected`);
          }
          return false;
        }

        const stateMatch = scholarship.stateRestrictions.includes(studentProfile.homeState);
        if (debug && scholarship.name.includes('Cal Grant')) {
          devLog(`🔍 Cal Grant check: ${scholarship.name} requires ${scholarship.stateRestrictions.join(', ')}, student from ${studentProfile.homeState}, match: ${stateMatch}`);
        }
        return stateMatch;
      }

      // CHANGED: Exclude national scholarships from badge count
      return false;
    });

    if (debug) {
      devLog(`  Found ${relevantScholarships.length} relevant scholarships (school + state)`);
      relevantScholarships.slice(0, 3).forEach(s => {
        devLog(`    - ${s.name} (${s.type})`);
      });
    }

    // Calculate match score for each relevant scholarship
    const matchingScholarships = relevantScholarships.filter(scholarship => {
      const matchResult = calculateScholarshipMatch(scholarship, studentProfile);
      if (debug && matchResult.score > 50) {
        devLog(`    ✅ ${scholarship.name}: ${matchResult.score}%`);
      } else if (debug && matchResult.score > 0) {
        devLog(`    ❌ ${scholarship.name}: ${matchResult.score}% (below 50% threshold)`);
      }
      return matchResult.score > 50; // Only count scholarships with >50% match
    });

    if (debug) {
      devLog(`  ${matchingScholarships.length} scholarships matched with >50% score`);
    }

    return matchingScholarships.length;
  } catch (error) {
    console.error('Error counting scholarships for school:', error);
    return 0;
  }
};

/**
 * Find all matching scholarships for a student
 *
 * Main matching function that filters scholarships by eligibility,
 * calculates ROI, and sorts by priority (State > School > National)
 *
 * @param studentProfile - Student's profile data
 * @param matchedSchools - Object containing matched schools by tier
 * @returns Array of matched scholarships sorted by priority and ROI
 */
export const findScholarshipMatches = (
  studentProfile: StudentProfile,
  matchedSchools?: Record<string, any[]>
): ScholarshipMatch[] => {
  try {
    // Get matched schools from context
    const matchedSchoolsList = matchedSchools ? Object.values(matchedSchools).flat() : [];
    const matchedSchoolNames = matchedSchoolsList.map((s: any) => s.name);

    devLog('🔍 Scholarship filtering DEBUG:', {
      studentHomeState: studentProfile.homeState,
      matchedSchoolNames: matchedSchoolNames.slice(0, 3),
      totalScholarships: SCHOLARSHIPS.length
    });

    // Filter relevant scholarships first based on state/school restrictions
    const relevantScholarships = SCHOLARSHIPS.filter(scholarship => {
      // National scholarships - always include
      if (!scholarship.stateRestrictions && !scholarship.schoolRestrictions) {
        return true;
      }

      // State-specific scholarships - MUST match student's home state
      if (scholarship.stateRestrictions && scholarship.stateRestrictions.length > 0) {
        // Don't show state-specific scholarships if student hasn't selected a home state
        if (!studentProfile.homeState || studentProfile.homeState === '') {
          if (scholarship.name.includes('Cal Grant')) {
            devLog(`❌ Rejecting ${scholarship.name} - no home state selected`);
          }
          return false;
        }

        const stateMatch = scholarship.stateRestrictions.includes(studentProfile.homeState);
        if (!stateMatch && scholarship.name.includes('Cal Grant')) {
          devLog(`❌ Rejecting ${scholarship.name} - student from ${studentProfile.homeState}, scholarship requires ${scholarship.stateRestrictions.join(', ')}`);
        }
        return stateMatch;
      }

      // School-specific scholarships
      if (scholarship.schoolRestrictions && scholarship.schoolRestrictions.length > 0) {
        return scholarship.schoolRestrictions.some(school =>
          matchedSchoolNames.includes(school)
        );
      }

      return false;
    });

    devLog(`✅ Filtered to ${relevantScholarships.length} relevant scholarships`);
    const calGrants = relevantScholarships.filter(s => s.name.includes('Cal Grant'));
    if (calGrants.length > 0) {
      devLog(`⚠️  Cal Grants found: ${calGrants.map(s => s.name).join(', ')}`);
    }

    const scholarshipMatches = relevantScholarships
      .map(scholarship => {
        try {
          const matchResult = calculateScholarshipMatch(scholarship, studentProfile);

          // Add null check to prevent undefined errors
          if (!matchResult || typeof matchResult.score === 'undefined') {
            console.warn('Invalid match result for scholarship:', scholarship.name, matchResult);
            return null;
          }

          // ENHANCED: ROI calculation with renewal value and match quality
          const baseROI = scholarship.estimatedHours > 0
            ? (scholarship.amount / scholarship.estimatedHours)
            : scholarship.amount;

          // Adjust for renewal value
          const totalValue = scholarship.renewable
            ? scholarship.amount * scholarship.yearsRenewable
            : scholarship.amount;
          const adjustedROI = scholarship.estimatedHours > 0
            ? (totalValue / scholarship.yearsRenewable / scholarship.estimatedHours)
            : totalValue;

          // Penalize if low match score
          const matchPenalty = matchResult.score < 70 ? 0.8 : 1.0;
          const roi = Math.round(adjustedROI * matchPenalty);

          // Enhanced cross-referencing (optional)
          const schoolMatches: any[] = [];
          if (scholarship.schoolRestrictions && scholarship.schoolRestrictions.length > 0) {
            const matchingSchools = matchedSchoolsList.filter((school: any) =>
              scholarship.schoolRestrictions!.includes(school.name)
            );
            schoolMatches.push(...matchingSchools);
          }

          return {
            ...scholarship,
            matchScore: matchResult.score,
            missingRequirements: matchResult.missingRequirements,
            mayNotQualify: matchResult.mayNotQualify,
            daysUntilDeadline: matchResult.daysUntilDeadline,
            roi,
            totalValue,
            schoolMatches: schoolMatches,
            isSchoolSpecific: !!(scholarship.schoolRestrictions && scholarship.schoolRestrictions.length > 0),
            isStateSpecific: !!(scholarship.stateRestrictions && scholarship.stateRestrictions.length > 0)
          } as ScholarshipMatch;
        } catch (error) {
          console.error('Error calculating scholarship match for:', scholarship.name, error);
          return null;
        }
      })
      .filter((s): s is ScholarshipMatch =>
        s !== null && s.matchScore > 20 && (s?.daysUntilDeadline || 0) > 0
      ) // Show if score > 20% and not expired
      .sort((a, b) => {
        // 3-TIER PRIORITY SORTING: State > School > National

        // Tier 1: State-specific scholarships (highest priority)
        const aIsState = a.isStateSpecific || false;
        const bIsState = b.isStateSpecific || false;
        if (aIsState !== bIsState) return aIsState ? -1 : 1;

        // Tier 2: School-specific scholarships (medium priority)
        const aIsSchool = a.isSchoolSpecific || false;
        const bIsSchool = b.isSchoolSpecific || false;
        if (aIsSchool !== bIsSchool) return aIsSchool ? -1 : 1;

        // Tier 3: Within same tier, sort by ROI (value per hour)
        return b.roi - a.roi;
      });

    // Count scholarships by type for debugging
    const nationalCount = relevantScholarships.filter(s => !s.stateRestrictions && !s.schoolRestrictions).length;
    const stateCount = relevantScholarships.filter(s => s.stateRestrictions && s.stateRestrictions.length > 0).length;
    const schoolCount = relevantScholarships.filter(s => s.schoolRestrictions && s.schoolRestrictions.length > 0).length;

    devLog(`💰 Scholarship Filtering Results:`, {
      totalScholarships: SCHOLARSHIPS.length,
      relevantScholarships: relevantScholarships.length,
      matched: scholarshipMatches.length,
      homeState: studentProfile.homeState,
      matchedSchools: matchedSchoolNames.length,
      breakdown: { national: nationalCount, state: stateCount, school: schoolCount },
      top5Value: scholarshipMatches.slice(0, 5).map(s => `${s.name}: $${s.amount}`)
    });

    return scholarshipMatches;
  } catch (error) {
    console.error('Error finding scholarship matches:', error);
    return [];
  }
};
