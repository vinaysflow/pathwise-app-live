/**
 * Counselor Service Barrel Export
 *
 * Public API for the counselor module.
 */

export { CounselorService } from './CounselorService';
export type { CounselorMessage, CounselorSession, CounselorResult } from './CounselorService';
export { ContextAssemblerService } from './ContextAssemblerService';
export type {
  CounselorClientContext,
  StudentContext,
  ApplicationState,
  BehavioralSignals,
  CareerContext,
  CounselorSessionStartRequest,
  CounselorSessionStartResponse,
  CounselorSendMessageResponse,
  CounselorMessageMetadata,
} from './contracts/CounselorContract';
export { getMockCounselorContext } from './contracts/CounselorContract';
