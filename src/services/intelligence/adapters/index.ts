/**
 * Intelligence Adapters — Zero-User Acceleration Layer
 *
 * All leverage tools are accessed only via these adapters.
 * See docs/LEVERAGE_REPLACEMENT_MAP.md for replacement paths.
 */

export { getRetrievalAdapter, NoOpRetrievalAdapter } from './RetrievalAdapter';
export { getEssayQualityAdapter, NoOpEssayQualityAdapter } from './EssayQualityAdapter';
export type {
  IRetrievalAdapter,
  IEssayQualityAdapter,
  RetrievalResult,
  RetrievalInput,
  EssayQualitySignals,
  EssayQualityInput,
} from './types';
