/**
 * DataManagement Types
 *
 * Type definitions for user data backup and restore functionality
 */

/**
 * User profile data
 */
export interface UserProfile {
  formData: Record<string, any>;
  applicationResults: any[];
  xp: number;
  premiumInsights: boolean;
}

/**
 * User application data
 */
export interface UserApplicationData {
  outcomes: any[];
  historicalData: Record<string, any>;
  historicalDataTimestamp?: string;
}

/**
 * Export metadata
 */
export interface ExportMetadata {
  exportDate: string;
  version: string;
  source: string;
}

/**
 * Complete user data structure for export/import
 */
export interface UserData {
  profile: UserProfile;
  data: UserApplicationData;
  metadata: ExportMetadata;
}

/**
 * Props for DataManagement component
 */
export interface DataManagementProps {
  onDataImported?: () => void;
  onDataExported?: () => void;
}

/**
 * Data summary for display
 */
export interface DataSummary {
  hasProfileData: boolean;
  outcomesCount: number;
  historicalDataCount: number;
}

/**
 * LocalStorage keys used by the application
 */
export const STORAGE_KEYS = {
  FORM_DATA: 'pathwise_formData',
  USER_RESULTS: 'pathwise_user_results',
  XP: 'pathwise_xp',
  PREMIUM_INSIGHTS: 'pathwise_premium_insights',
  OUTCOMES: 'pathwise_outcomes',
  HISTORICAL_DATA: 'pathwise_historical_data',
  HISTORICAL_DATA_TIMESTAMP: 'pathwise_historical_data_timestamp'
} as const;

/**
 * Export configuration constants
 */
export const EXPORT_CONFIG = {
  VERSION: '2.0',
  SOURCE: 'MyPathWiz College Planning Platform',
  FILE_PREFIX: 'mypathwiz-backup',
  FILE_EXTENSION: '.json'
} as const;

/**
 * Message display durations (in milliseconds)
 */
export const MESSAGE_DURATION = {
  SUCCESS: 3000,
  ERROR: 5000,
  RELOAD_DELAY: 2000
} as const;
