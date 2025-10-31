/**
 * Essay Components
 *
 * Components for analyzing and providing feedback on college essays
 */

export { EssayAnalyzer } from './EssayAnalyzer';
export { analyzeEssay } from './analyzeEssay';
export type {
  EssayAnalysis,
  EssayAnalyzerProps
} from './EssayAnalyzer.types';
export {
  SCORE_THRESHOLDS,
  WORD_LISTS,
  SCORING_WEIGHTS,
  WORD_COUNT,
  STRUCTURE,
  DEFAULTS
} from './EssayAnalyzer.types';
