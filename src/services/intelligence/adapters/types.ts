/**
 * Intelligence Adapter Types
 *
 * Bounded interfaces for leverage-layer components.
 * All adapters must have healthCheck and are consumed through circuit-breaker.
 */

import type { HealthStatus } from '../../../lib/circuitBreaker';

/** Retrieval result for school/prompt relevance */
export interface RetrievalResult {
  schoolIds?: string[];
  promptIds?: string[];
  scores?: number[];
  /** Optional reranked snippets for context enrichment */
  snippets?: Array<{ text: string; score: number }>;
}

/** Input for retrieval adapter */
export interface RetrievalInput {
  userId: string;
  query?: string;
  schoolIds?: string[];
  limit?: number;
}

/** Essay quality signals (auxiliary only — not final guidance) */
export interface EssayQualitySignals {
  grammarIssues?: number;
  readabilityScore?: number;
  styleWarnings?: string[];
}

/** Essay quality adapter input */
export interface EssayQualityInput {
  text: string;
  prompt?: string;
  wordLimit?: number;
}

/**
 * Retrieval adapter interface.
 * Replacement: custom embedding + ranking pipeline.
 */
export interface IRetrievalAdapter {
  readonly name: string;
  retrieve(input: RetrievalInput): Promise<RetrievalResult>;
  healthCheck(): Promise<HealthStatus>;
}

/**
 * Essay quality adapter interface.
 * Replacement: custom essay analysis pipeline.
 */
export interface IEssayQualityAdapter {
  readonly name: string;
  analyze(input: EssayQualityInput): Promise<EssayQualitySignals>;
  healthCheck(): Promise<HealthStatus>;
}
