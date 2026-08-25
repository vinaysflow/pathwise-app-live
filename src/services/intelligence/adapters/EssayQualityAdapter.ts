/**
 * Essay Quality Adapter — NoOp implementation
 *
 * Plan: LanguageTool or equivalent OSS for grammar/style/readability as auxiliary signals.
 * Current: pass-through returning empty signals. Core Vidya guidance unchanged.
 */

import { CircuitBreaker } from '../../../lib/circuitBreaker';
import type {
  IEssayQualityAdapter,
  EssayQualityInput,
  EssayQualitySignals,
} from './types';
import type { HealthStatus } from '../../../lib/circuitBreaker';

const EMPTY_SIGNALS: EssayQualitySignals = {};

/** NoOp essay quality — returns empty signals */
export class NoOpEssayQualityAdapter implements IEssayQualityAdapter {
  readonly name = 'noop-essay-quality';
  private readonly breaker: CircuitBreaker;

  constructor() {
    this.breaker = new CircuitBreaker(this.name, () => this.healthCheck());
  }

  async analyze(_input: EssayQualityInput): Promise<EssayQualitySignals> {
    const { value, fromFallback } = await this.breaker.execute(
      async () => EMPTY_SIGNALS,
      EMPTY_SIGNALS
    );
    return value;
  }

  async healthCheck(): Promise<HealthStatus> {
    return 'ok';
  }

  getCircuitBreaker(): CircuitBreaker {
    return this.breaker;
  }
}

let _instance: IEssayQualityAdapter | null = null;

export function getEssayQualityAdapter(): IEssayQualityAdapter {
  if (!_instance) {
    _instance = new NoOpEssayQualityAdapter();
  }
  return _instance;
}
