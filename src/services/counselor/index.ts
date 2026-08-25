/**
 * Counselor Service Barrel Export
 *
 * Public API for the counselor module.
 */

export { CounselorService } from './CounselorService';
export type { CounselorMessage, CounselorSession, CounselorResult } from './CounselorService';
export { ContextAssemblerService } from './ContextAssemblerService';
export { deriveCounselingStage } from './CounselingStageService';
export * from './StageTaxonomy';
export type {
  CounselorClientContext,
  StudentContext,
  ApplicationState,
  BehavioralSignals,
  SchoolPortfolioContext,
  CareerContext,
  CounselorSessionStartRequest,
  CounselorSessionStartResponse,
  CounselorSendMessageResponse,
  CounselorMessageMetadata,
} from './contracts/CounselorContract';
export { getMockCounselorContext } from './contracts/CounselorContract';
