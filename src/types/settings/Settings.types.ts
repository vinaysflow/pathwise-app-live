/**
 * Settings Types
 *
 * Type definitions for user settings, preferences, and activity logging.
 *
 * Component #47: Settings System
 */

/**
 * User Settings
 *
 * Complete user preferences and settings
 */
export interface UserSettings {
  id: string;
  userId: string;

  // Display preferences
  theme: 'light' | 'dark' | 'auto';
  language: string;
  timezone: string;
  dateFormat: string;

  // Notification preferences
  emailNotifications: boolean;
  pushNotifications: boolean;
  smsNotifications: boolean;
  deadlineReminders: boolean;
  reminderDaysBefore: number;
  weeklyDigest: boolean;

  // Privacy preferences
  profileVisibility: 'public' | 'private' | 'friends';
  showTestScores: boolean;
  showGpa: boolean;

  // Application preferences
  autoSave: boolean;
  autoSaveInterval: number; // seconds
  defaultApplicationType: string;

  // Dashboard preferences
  dashboardWidgets: string[];
  showRecommendations: boolean;
  showDeadlines: boolean;
  showProgress: boolean;

  createdAt: Date;
  updatedAt: Date;
}

/**
 * Activity Log Entry
 *
 * Records user actions for audit trail
 */
export interface ActivityLog {
  id: string;
  userId: string;
  action: string;
  entityType?: string;
  entityId?: string;
  metadata?: any;
  ipAddress?: string;
  userAgent?: string;
  createdAt: Date;
}

/**
 * Settings Category
 *
 * Available settings sections
 */
export type SettingsCategory =
  | 'display'
  | 'notifications'
  | 'privacy'
  | 'application'
  | 'dashboard'
  | 'account';

/**
 * Theme options
 */
export const THEME_OPTIONS = {
  LIGHT: 'light',
  DARK: 'dark',
  AUTO: 'auto'
} as const;

/**
 * Profile visibility options
 */
export const VISIBILITY_OPTIONS = {
  PUBLIC: 'public',
  PRIVATE: 'private',
  FRIENDS: 'friends'
} as const;

/**
 * Date format options
 */
export const DATE_FORMAT_OPTIONS = [
  'MM/DD/YYYY',
  'DD/MM/YYYY',
  'YYYY-MM-DD',
  'MMM DD, YYYY'
] as const;

/**
 * Timezone options (common US timezones)
 */
export const TIMEZONE_OPTIONS = [
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Anchorage',
  'Pacific/Honolulu'
] as const;

/**
 * Dashboard widget types
 */
export const DASHBOARD_WIDGETS = {
  UPCOMING_DEADLINES: 'upcoming_deadlines',
  RECENT_ACTIVITY: 'recent_activity',
  PROGRESS_TRACKER: 'progress_tracker',
  FINANCIAL_SUMMARY: 'financial_summary',
  RECOMMENDATIONS: 'recommendations',
  QUICK_STATS: 'quick_stats'
} as const;

/**
 * Transform database settings to TypeScript
 */
export const transformSettingsFromDB = (data: any): UserSettings => ({
  id: data.id,
  userId: data.user_id,
  theme: data.theme,
  language: data.language,
  timezone: data.timezone,
  dateFormat: data.date_format,
  emailNotifications: data.email_notifications,
  pushNotifications: data.push_notifications,
  smsNotifications: data.sms_notifications,
  deadlineReminders: data.deadline_reminders,
  reminderDaysBefore: data.reminder_days_before,
  weeklyDigest: data.weekly_digest,
  profileVisibility: data.profile_visibility,
  showTestScores: data.show_test_scores,
  showGpa: data.show_gpa,
  autoSave: data.auto_save,
  autoSaveInterval: data.auto_save_interval,
  defaultApplicationType: data.default_application_type,
  dashboardWidgets: data.dashboard_widgets || [],
  showRecommendations: data.show_recommendations,
  showDeadlines: data.show_deadlines,
  showProgress: data.show_progress,
  createdAt: new Date(data.created_at),
  updatedAt: new Date(data.updated_at)
});

/**
 * Transform database activity log to TypeScript
 */
export const transformActivityFromDB = (data: any): ActivityLog => ({
  id: data.id,
  userId: data.user_id,
  action: data.action,
  entityType: data.entity_type,
  entityId: data.entity_id,
  metadata: data.metadata,
  ipAddress: data.ip_address,
  userAgent: data.user_agent,
  createdAt: new Date(data.created_at)
});
