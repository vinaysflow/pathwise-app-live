/**
 * Financial Fit Scorer
 *
 * Calculates financial fit score based on budget, income, and cost data.
 * Maximum score: 35 points (enhanced Nov 2024: added value savings bonus)
 */

import type { StudentProfile, School } from '../types';
import { mapIncomeLevel } from '../utils/incomeMapping';
import { parseBudget } from '../utils/budgetParsing';

/**
 * Scoring weights and thresholds for financial fit calculation
 */
const FINANCIAL_FIT_CONFIG = {
  // Maximum points per category
  AFFORDABILITY_MAX_POINTS: 15,
  DEBT_RATIO_MAX_POINTS: 5,
  IN_STATE_BONUS_POINTS: 8, // ENHANCED: Increased from 5 to 8 for stronger value signal
  VALUE_SAVINGS_BONUS_MAX: 7, // NEW: Bonus for schools significantly under budget

  // Affordability ratio thresholds (budget/cost)
  AFFORDABILITY_EXCELLENT_THRESHOLD: 1.2,
  AFFORDABILITY_GOOD_THRESHOLD: 1.0,
  AFFORDABILITY_FAIR_THRESHOLD: 0.8,

  // Affordability scoring tiers
  AFFORDABILITY_EXCELLENT_POINTS: 15,
  AFFORDABILITY_GOOD_POINTS: 12,
  AFFORDABILITY_FAIR_POINTS: 8,
  AFFORDABILITY_POOR_POINTS: 4,

  // Debt-to-earnings ratio thresholds (4-year cost / starting salary)
  DEBT_RATIO_EXCELLENT_THRESHOLD: 1.5,
  DEBT_RATIO_GOOD_THRESHOLD: 2.5,

  // Debt ratio scoring tiers
  DEBT_RATIO_EXCELLENT_POINTS: 5,
  DEBT_RATIO_GOOD_POINTS: 3,
  DEBT_RATIO_ACCEPTABLE_POINTS: 1,

  // NEW: Value savings bonus thresholds (how much under budget)
  VALUE_SAVINGS_EXCEPTIONAL_THRESHOLD: 0.5, // Cost is 50% of budget or less
  VALUE_SAVINGS_EXCELLENT_THRESHOLD: 0.7,   // Cost is 70% of budget or less
  VALUE_SAVINGS_GOOD_THRESHOLD: 0.85,       // Cost is 85% of budget or less

  // Out-of-state tuition estimate if not available
  OUT_OF_STATE_PREMIUM: 20000,
} as const;

/**
 * Calculates financial fit score between student budget and school cost
 *
 * VALUE-DRIVEN SCORING - Evaluates four factors:
 * 1. Affordability match (15 points max) - Compares budget to actual net price
 * 2. Debt-to-earnings ratio (5 points max) - Compares 4-year cost to starting salary
 * 3. In-state bonus (8 points max) - ENHANCED bonus for in-state public schools
 * 4. Value savings bonus (7 points max) - NEW! Rewards schools significantly under budget
 *
 * Maximum possible score: 35 points (up from 25)
 *
 * @param student - Student financial profile
 * @param school - School cost and financial aid data
 * @returns Financial fit score (0-35 points)
 *
 * @example
 * calculateFinancialFit(
 *   { budget: 60000, familyIncome: "75k-110k", homeState: "CA" },
 *   { averageNetPriceByIncome: { "75k-110k": 50000 }, stateCode: "CA", careerOutcomes: { medianStartingSalary: 70000 } }
 * ) // Returns ~30-35 points (includes value bonus)
 */
export function calculateFinancialFit(student: StudentProfile, school: School): number {
  try {
    let score = 0;

    const studentBudget = parseBudget(student.budget);
    console.log('  Budget parsing:', student.budget, '→', studentBudget);

    // Income-based net price matching (15 points) - Use existing data structure
    if (school.averageNetPriceByIncome && student.familyIncome) {
      const incomeLevel = mapIncomeLevel(student.familyIncome);
      console.log('  Income mapping:', student.familyIncome, '→', incomeLevel);
      console.log('  Available income brackets:', Object.keys(school.averageNetPriceByIncome));
      const netPrice = school.averageNetPriceByIncome[incomeLevel];
      if (netPrice && netPrice > 0) {
        const affordabilityRatio = studentBudget / netPrice;
        console.log('  Detailed financial data - Net price:', netPrice, 'Affordability ratio:', affordabilityRatio);

        if (affordabilityRatio >= FINANCIAL_FIT_CONFIG.AFFORDABILITY_EXCELLENT_THRESHOLD) {
          score += FINANCIAL_FIT_CONFIG.AFFORDABILITY_EXCELLENT_POINTS;
        } else if (affordabilityRatio >= FINANCIAL_FIT_CONFIG.AFFORDABILITY_GOOD_THRESHOLD) {
          score += FINANCIAL_FIT_CONFIG.AFFORDABILITY_GOOD_POINTS;
        } else if (affordabilityRatio >= FINANCIAL_FIT_CONFIG.AFFORDABILITY_FAIR_THRESHOLD) {
          score += FINANCIAL_FIT_CONFIG.AFFORDABILITY_FAIR_POINTS;
        } else {
          score += FINANCIAL_FIT_CONFIG.AFFORDABILITY_POOR_POINTS;
        }
      } else {
        console.log('  No net price data for income level:', incomeLevel);
      }
    } else if (school.tuitionInState || school.tuitionOutState || school.averageNetPrice || school.tuition) {
      // FALLBACK: Smart pricing based on school type and data availability
      // - Public schools: Use residency-aware tuition (respects in-state vs out-of-state)
      // - Private schools: Use avg_net_price (accounts for financial aid)
      // - Then fall back to whatever is available

      let cost: number;
      let pricingMethod: string;

      const isPublicSchool = school.type?.toLowerCase() === 'public';
      const hasResidencyPricing = school.tuitionInState && school.tuitionOutState;
      const hasAvgNetPrice = school.averageNetPrice;

      if (isPublicSchool && hasResidencyPricing) {
        // PUBLIC SCHOOL: Use residency-aware pricing (critical for accurate public school costs)
        const isInState = student.homeState === school.stateCode;
        cost = isInState ? school.tuitionInState : school.tuitionOutState;
        pricingMethod = isInState ? 'tuition_in_state' : 'tuition_out_of_state';
      } else if (!isPublicSchool && hasAvgNetPrice) {
        // PRIVATE SCHOOL: Use avg_net_price (accounts for generous financial aid packages)
        cost = school.averageNetPrice;
        pricingMethod = 'avg_net_price';
      } else if (hasResidencyPricing) {
        // Fallback: Has residency pricing but not public, still use it
        const isInState = student.homeState === school.stateCode;
        cost = isInState ? school.tuitionInState : school.tuitionOutState;
        pricingMethod = isInState ? 'tuition_in_state' : 'tuition_out_of_state';
      } else if (hasAvgNetPrice) {
        // Fallback: Use avg_net_price if available
        cost = school.averageNetPrice;
        pricingMethod = 'avg_net_price';
      } else {
        // Final fallback to generic tuition (legacy support)
        cost = school.tuition + (student.homeState !== school.stateCode ? FINANCIAL_FIT_CONFIG.OUT_OF_STATE_PREMIUM : 0);
        pricingMethod = 'tuition_fallback';
      }

      const affordabilityRatio = studentBudget / cost;
      console.log(`  Fallback financial data - Method: ${pricingMethod}, Cost: $${cost.toLocaleString()}, Affordability ratio: ${affordabilityRatio.toFixed(4)}`);

      if (affordabilityRatio >= 1.5) {
        score += FINANCIAL_FIT_CONFIG.AFFORDABILITY_EXCELLENT_POINTS;
      } else if (affordabilityRatio >= FINANCIAL_FIT_CONFIG.AFFORDABILITY_EXCELLENT_THRESHOLD) {
        score += FINANCIAL_FIT_CONFIG.AFFORDABILITY_GOOD_POINTS;
      } else if (affordabilityRatio >= FINANCIAL_FIT_CONFIG.AFFORDABILITY_GOOD_THRESHOLD) {
        score += FINANCIAL_FIT_CONFIG.AFFORDABILITY_FAIR_POINTS;
      } else if (affordabilityRatio >= FINANCIAL_FIT_CONFIG.AFFORDABILITY_FAIR_THRESHOLD) {
        score += FINANCIAL_FIT_CONFIG.AFFORDABILITY_POOR_POINTS;
      } else {
        score += FINANCIAL_FIT_CONFIG.AFFORDABILITY_POOR_POINTS;
      }
    } else {
      console.log('  No financial data available for school');
    }

    // Debt-to-earnings ratio (5 points) - FIXED with realistic thresholds
    // Ratio = (Total 4-year cost) / (Annual starting salary)
    // Good: <1.5x salary, Acceptable: <2.5x, Poor: >2.5x
    if (school.careerOutcomes && school.careerOutcomes.medianStartingSalary && school.averageNetPrice) {
      const totalCost = school.averageNetPrice * 4; // 4 years of net price
      const salary = school.careerOutcomes.medianStartingSalary;
      const debtRatio = totalCost / salary;
      console.log('  Debt-to-earnings ratio:', debtRatio, 'Total cost:', totalCost, 'Salary:', salary);

      // FIXED thresholds to be realistic
      if (debtRatio < FINANCIAL_FIT_CONFIG.DEBT_RATIO_EXCELLENT_THRESHOLD) {
        score += FINANCIAL_FIT_CONFIG.DEBT_RATIO_EXCELLENT_POINTS; // Cost < 1.5x starting salary = Excellent
      } else if (debtRatio < FINANCIAL_FIT_CONFIG.DEBT_RATIO_GOOD_THRESHOLD) {
        score += FINANCIAL_FIT_CONFIG.DEBT_RATIO_GOOD_POINTS; // Cost < 2.5x starting salary = Good
      } else {
        score += FINANCIAL_FIT_CONFIG.DEBT_RATIO_ACCEPTABLE_POINTS; // Cost > 2.5x starting salary = Acceptable
      }
    }

    // In-state/out-of-state logic (8 points) - ENHANCED
    if (student.homeState === school.stateCode) {
      console.log('  In-state bonus! +8 points (ENHANCED)');
      score += FINANCIAL_FIT_CONFIG.IN_STATE_BONUS_POINTS;
    }

    // NEW: Value Savings Bonus (7 points max) - Reward schools significantly under budget
    // This incentivizes affordable options and helps students see financial value
    if (school.averageNetPrice || school.tuitionInState || school.tuitionOutState) {
      let actualCost: number;

      // Get actual cost using same logic as affordability calculation
      if (school.averageNetPriceByIncome && student.familyIncome) {
        const incomeLevel = mapIncomeLevel(student.familyIncome);
        actualCost = school.averageNetPriceByIncome[incomeLevel] || 0;
      } else {
        const isPublicSchool = school.type?.toLowerCase() === 'public';
        const hasResidencyPricing = school.tuitionInState && school.tuitionOutState;
        const isInState = student.homeState === school.stateCode;

        if (isPublicSchool && hasResidencyPricing) {
          actualCost = isInState ? school.tuitionInState : school.tuitionOutState;
        } else if (school.averageNetPrice) {
          actualCost = school.averageNetPrice;
        } else if (hasResidencyPricing) {
          actualCost = isInState ? school.tuitionInState : school.tuitionOutState;
        } else {
          actualCost = (school.tuition || 0) + (isInState ? 0 : FINANCIAL_FIT_CONFIG.OUT_OF_STATE_PREMIUM);
        }
      }

      if (actualCost > 0 && studentBudget > 0) {
        const costToBudgetRatio = actualCost / studentBudget;
        const annualSavings = Math.max(0, studentBudget - actualCost);

        if (costToBudgetRatio <= FINANCIAL_FIT_CONFIG.VALUE_SAVINGS_EXCEPTIONAL_THRESHOLD) {
          score += 7; // Exceptional value - cost is 50% or less of budget
          console.log(`  💰 VALUE BONUS: Exceptional! +7 points (saves $${(annualSavings / 1000).toFixed(0)}K/yr)`);
        } else if (costToBudgetRatio <= FINANCIAL_FIT_CONFIG.VALUE_SAVINGS_EXCELLENT_THRESHOLD) {
          score += 5; // Excellent value - cost is 70% or less of budget
          console.log(`  💰 VALUE BONUS: Excellent! +5 points (saves $${(annualSavings / 1000).toFixed(0)}K/yr)`);
        } else if (costToBudgetRatio <= FINANCIAL_FIT_CONFIG.VALUE_SAVINGS_GOOD_THRESHOLD) {
          score += 3; // Good value - cost is 85% or less of budget
          console.log(`  💰 VALUE BONUS: Good! +3 points (saves $${(annualSavings / 1000).toFixed(0)}K/yr)`);
        }
      }
    }

    console.log('  Final FinancialFit score:', score);
    return Math.min(
      FINANCIAL_FIT_CONFIG.AFFORDABILITY_MAX_POINTS +
        FINANCIAL_FIT_CONFIG.DEBT_RATIO_MAX_POINTS +
        FINANCIAL_FIT_CONFIG.IN_STATE_BONUS_POINTS +
        FINANCIAL_FIT_CONFIG.VALUE_SAVINGS_BONUS_MAX,
      score
    );
  } catch (error) {
    console.warn('Error in calculateFinancialFit:', (error as Error).message);
    return 0;
  }
}
