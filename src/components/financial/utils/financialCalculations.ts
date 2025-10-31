/**
 * Financial Aid Calculation Utilities
 *
 * Core functions for calculating Expected Family Contribution (EFC),
 * merit-based aid, and net price for college cost comparison
 */

import type {
  FamilyProfile,
  StudentProfile,
  SchoolCost,
  FinancialCalculation
} from '../types/Financial.types';

/**
 * Calculate Expected Family Contribution (EFC)
 *
 * Uses simplified federal methodology to estimate what a family
 * can contribute toward college costs
 *
 * Formula:
 * - Income Protection: $28k base + $7k per additional family member
 * - Income Contribution: 22% of available income (after protection)
 * - Asset Protection: $50k allowance
 * - Asset Contribution: 12% of available assets (after protection)
 * - Divided by number of family members in college
 * - Capped at 50% of family income
 *
 * @param familyIncome - Annual family income
 * @param familySize - Number of people in household
 * @param assets - Total family assets (savings, investments, etc.)
 * @param numInCollege - Number of family members in college
 * @returns Estimated Expected Family Contribution
 */
export const calculateEFC = (
  familyIncome: number,
  familySize: number,
  assets: number = 0,
  numInCollege: number = 1
): number => {
  try {
    // Income protection allowance: $28k base + $7k per family member beyond 2
    const incomeProtectionAllowance = 28000 + Math.max(0, familySize - 2) * 7000;
    const availableIncome = Math.max(0, familyIncome - incomeProtectionAllowance);

    // 22% of available income goes toward college costs
    const incomeContribution = availableIncome * 0.22;

    // Asset protection allowance: first $50k protected
    const assetProtectionAllowance = 50000;
    const availableAssets = Math.max(0, assets - assetProtectionAllowance);

    // 12% of available assets goes toward college costs
    const assetContribution = availableAssets * 0.12;

    // Total EFC divided by number in college, capped at 50% of income
    const totalContribution = incomeContribution + assetContribution;
    const efcPerStudent = totalContribution / Math.max(1, numInCollege);
    const cappedEFC = Math.min(efcPerStudent, familyIncome * 0.5);

    return Math.round(Math.max(0, cappedEFC));
  } catch (error) {
    console.error('Error calculating EFC:', error);
    return 0;
  }
};

/**
 * Calculate merit-based aid (academic scholarships)
 *
 * Estimates institutional merit aid based on student's academic profile
 * relative to the college's academic standards
 *
 * Merit Aid Tiers:
 * - 30% of tuition: GPA ≥ 3.8 AND SAT ≥ 1400
 * - 20% of tuition: GPA ≥ 3.5 AND SAT ≥ 1300
 * - 10% of tuition: GPA ≥ 3.3 AND SAT ≥ 1200
 * - +5% bonus: First-generation college student
 *
 * @param school - School cost information
 * @param studentProfile - Student academic profile
 * @returns Estimated merit aid amount
 */
export const calculateMeritAid = (
  school: SchoolCost,
  studentProfile: StudentProfile
): number => {
  try {
    // Parse GPA (handle both string and number)
    const gpa = typeof studentProfile.gpa === 'string'
      ? parseFloat(studentProfile.gpa)
      : studentProfile.gpa;

    // Parse SAT score (handle both string and number)
    let satScore = 0;
    if (studentProfile.sat) {
      satScore = typeof studentProfile.sat === 'string'
        ? parseInt(studentProfile.sat, 10)
        : studentProfile.sat;
    }

    // Convert ACT to SAT if SAT not provided
    if (satScore === 0 && studentProfile.act) {
      const actScore = typeof studentProfile.act === 'string'
        ? parseInt(studentProfile.act, 10)
        : studentProfile.act;

      // Simple ACT to SAT conversion (approximate)
      // More accurate conversion would use College Board concordance table
      satScore = Math.round(actScore * 40 + 600);
    }

    // Default to 1000 if no test scores provided
    const testScore = satScore > 0 ? satScore : 1000;

    // Determine merit aid tier
    let meritAid = 0;

    if (gpa >= 3.8 && testScore >= 1400) {
      // Top tier: 30% of tuition
      meritAid = school.tuition * 0.3;
    } else if (gpa >= 3.5 && testScore >= 1300) {
      // Middle tier: 20% of tuition
      meritAid = school.tuition * 0.2;
    } else if (gpa >= 3.3 && testScore >= 1200) {
      // Lower tier: 10% of tuition
      meritAid = school.tuition * 0.1;
    }

    // First-generation bonus: additional 5%
    if (studentProfile.firstGeneration) {
      meritAid += school.tuition * 0.05;
    }

    return Math.round(meritAid);
  } catch (error) {
    console.error('Error calculating merit aid:', error);
    return 0;
  }
};

/**
 * Calculate net price (what family actually pays)
 *
 * Comprehensive calculation including:
 * - Total cost of attendance (tuition + room/board/expenses)
 * - Expected Family Contribution (EFC)
 * - Need-based institutional aid (70% of demonstrated need)
 * - Merit-based aid (academic scholarships)
 * - Work-study opportunities (5% of cost, max $3k)
 * - Net price (cost minus all aid)
 *
 * @param school - School cost information
 * @param familyProfile - Family financial profile
 * @param studentProfile - Student academic profile
 * @returns Complete financial calculation breakdown
 */
export const calculateNetPrice = (
  school: SchoolCost,
  familyProfile: FamilyProfile,
  studentProfile: StudentProfile
): FinancialCalculation => {
  try {
    // Total cost of attendance (tuition + estimated $15k for room/board/expenses)
    const totalCost = school.tuition + 15000;

    // Calculate Expected Family Contribution
    const efc = calculateEFC(
      familyProfile.income,
      familyProfile.size,
      familyProfile.assets,
      familyProfile.numInCollege
    );

    // Calculate demonstrated need
    const demonstratedNeed = Math.max(0, totalCost - efc);

    // Need-based institutional aid (70% of demonstrated need met)
    // This is a typical rate for well-funded institutions
    const needBasedAid = Math.round(demonstratedNeed * 0.7);

    // Merit-based aid (academic scholarships)
    const meritAid = calculateMeritAid(school, studentProfile);

    // Work-study estimate (5% of cost of attendance, capped at $3,000/year)
    const workStudy = Math.min(3000, Math.round(totalCost * 0.05));

    // Calculate net price (what family actually pays)
    const netPrice = Math.max(
      0,
      totalCost - needBasedAid - meritAid - workStudy
    );

    // Calculate loan estimate (gap between net price and EFC)
    const loans = Math.max(0, netPrice - efc);

    return {
      totalCost,
      efc,
      needBasedAid,
      meritAid,
      workStudy,
      netPrice: Math.round(netPrice),
      breakdown: {
        grants: needBasedAid,
        scholarships: meritAid,
        workStudy,
        loans: Math.round(loans)
      }
    };
  } catch (error) {
    console.error('Error calculating net price:', error);
    return {
      totalCost: school.tuition + 15000,
      efc: 0,
      needBasedAid: 0,
      meritAid: 0,
      workStudy: 0,
      netPrice: school.tuition + 15000,
      breakdown: {
        grants: 0,
        scholarships: 0,
        workStudy: 0,
        loans: 0
      }
    };
  }
};
