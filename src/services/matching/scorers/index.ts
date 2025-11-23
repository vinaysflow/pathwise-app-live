/**
 * Scoring function exports for matching algorithm
 */

export { calculateAcademicFit } from './academicFit';
export { calculateFinancialFit } from './financialFit';
export { calculateProgramFit } from './programFitWrapper'; // ← Uses feature-flagged V1/V2 switcher
export { calculateCampusFit } from './campusFit';
export { calculateOutcomesFit } from './outcomesFit';
export { calculateActivityFit } from './activityFit';
