/**
 * Retrieval Adapter — NoOp implementation
 *
 * Plan: pgvector + retrieval orchestrator behind this adapter.
 * Current: pass-through returning empty enrichment. Core logic runs without retrieval.
 */

import { CircuitBreaker } from '../../../lib/circuitBreaker';
import type { IRetrievalAdapter, RetrievalInput, RetrievalResult } from './types';
import type { HealthStatus } from '../../../lib/circuitBreaker';

const EMPTY_RESULT: RetrievalResult = {
  schoolIds: [],
  promptIds: [],
  scores: [],
  snippets: [],
};

/** NoOp retrieval — returns empty; used when pgvector not yet integrated */
export class NoOpRetrievalAdapter implements IRetrievalAdapter {
  readonly name = 'noop-retrieval';
  private readonly breaker: CircuitBreaker;

  constructor() {
    this.breaker = new CircuitBreaker(this.name, () => this.healthCheck());
  }

  async retrieve(_input: RetrievalInput): Promise<RetrievalResult> {
    const { value, fromFallback } = await this.breaker.execute(
      async () => EMPTY_RESULT,
      EMPTY_RESULT
    );
    return value;
  }

  async healthCheck(): Promise<HealthStatus> {
    // NoOp is always ok
    return 'ok';
  }

  /** For tests: verify fallback when circuit is forced open */
  getCircuitBreaker(): CircuitBreaker {
    return this.breaker;
  }
}

/** Singleton instance */
let _instance: IRetrievalAdapter | null = null;

export function getRetrievalAdapter(): IRetrievalAdapter {
  if (!_instance) {
    _instance = new NoOpRetrievalAdapter();
  }
  return _instance;
}
