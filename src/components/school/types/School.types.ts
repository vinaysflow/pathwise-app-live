/**
 * School Type Definitions — Backward-Compatibility Re-Exports
 *
 * The canonical source of truth for all School domain types is now:
 *   src/types/School.types.ts
 *
 * This file re-exports everything so that existing component-local imports
 * continue to work without changes.
 */

export type {
  SchoolClassification,
  PredictionData,
  NextStep,
  CareerOutcome,
  Demographics,
  NetPriceByIncome,
  School,
  StudentPercentiles,
  StudentData,
  FormData,
  SmartInsights,
} from '../../../types/School.types';
