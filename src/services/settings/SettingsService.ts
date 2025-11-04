/**
 * Settings Service
 *
 * Service for managing user settings, preferences, and activity logging.
 *
 * Component #47: Settings System
 */

import { supabase } from '../../lib/supabaseClient';
import {
  UserSettings,
  ActivityLog,
  transformSettingsFromDB,
  transformActivityFromDB
} from '../../types/settings';

export class SettingsService {
  /**
   * Get user settings
   */
  static async getSettings(userId: string): Promise<UserSettings | null> {
    const { data, error } = await supabase
      .from('user_settings')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error || !data) return null;
    return transformSettingsFromDB(data);
  }

  /**
   * Create default settings for a new user
   */
  static async createSettings(userId: string): Promise<UserSettings> {
    const { data, error } = await supabase
      .from('user_settings')
      .insert([{ user_id: userId }])
      .select()
      .single();

    if (error) throw error;
    return transformSettingsFromDB(data);
  }

  /**
   * Update user settings
   */
  static async updateSettings(
    userId: string,
    updates: Partial<UserSettings>
  ): Promise<UserSettings> {
    const dbUpdates: any = {};

    // Display preferences
    if (updates.theme !== undefined) dbUpdates.theme = updates.theme;
    if (updates.language !== undefined) dbUpdates.language = updates.language;
    if (updates.timezone !== undefined) dbUpdates.timezone = updates.timezone;
    if (updates.dateFormat !== undefined) dbUpdates.date_format = updates.dateFormat;

    // Notification preferences
    if (updates.emailNotifications !== undefined)
      dbUpdates.email_notifications = updates.emailNotifications;
    if (updates.pushNotifications !== undefined)
      dbUpdates.push_notifications = updates.pushNotifications;
    if (updates.smsNotifications !== undefined)
      dbUpdates.sms_notifications = updates.smsNotifications;
    if (updates.deadlineReminders !== undefined)
      dbUpdates.deadline_reminders = updates.deadlineReminders;
    if (updates.reminderDaysBefore !== undefined)
      dbUpdates.reminder_days_before = updates.reminderDaysBefore;
    if (updates.weeklyDigest !== undefined)
      dbUpdates.weekly_digest = updates.weeklyDigest;

    // Privacy preferences
    if (updates.profileVisibility !== undefined)
      dbUpdates.profile_visibility = updates.profileVisibility;
    if (updates.showTestScores !== undefined)
      dbUpdates.show_test_scores = updates.showTestScores;
    if (updates.showGpa !== undefined)
      dbUpdates.show_gpa = updates.showGpa;

    // Application preferences
    if (updates.autoSave !== undefined)
      dbUpdates.auto_save = updates.autoSave;
    if (updates.autoSaveInterval !== undefined)
      dbUpdates.auto_save_interval = updates.autoSaveInterval;
    if (updates.defaultApplicationType !== undefined)
      dbUpdates.default_application_type = updates.defaultApplicationType;

    // Dashboard preferences
    if (updates.dashboardWidgets !== undefined)
      dbUpdates.dashboard_widgets = updates.dashboardWidgets;
    if (updates.showRecommendations !== undefined)
      dbUpdates.show_recommendations = updates.showRecommendations;
    if (updates.showDeadlines !== undefined)
      dbUpdates.show_deadlines = updates.showDeadlines;
    if (updates.showProgress !== undefined)
      dbUpdates.show_progress = updates.showProgress;

    dbUpdates.updated_at = new Date().toISOString();

    const { data, error } = await supabase
      .from('user_settings')
      .update(dbUpdates)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;
    return transformSettingsFromDB(data);
  }

  /**
   * Get or create settings (convenience method)
   */
  static async getOrCreateSettings(userId: string): Promise<UserSettings> {
    let settings = await this.getSettings(userId);
    if (!settings) {
      settings = await this.createSettings(userId);
    }
    return settings;
  }

  /**
   * Log user activity
   */
  static async logActivity(activity: Partial<ActivityLog>): Promise<void> {
    await supabase.from('activity_log').insert([
      {
        user_id: activity.userId,
        action: activity.action,
        entity_type: activity.entityType,
        entity_id: activity.entityId,
        metadata: activity.metadata,
        ip_address: activity.ipAddress,
        user_agent: activity.userAgent
      }
    ]);
  }

  /**
   * Get activity log for a user
   */
  static async getActivityLog(
    userId: string,
    limit: number = 50
  ): Promise<ActivityLog[]> {
    const { data, error } = await supabase
      .from('activity_log')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data.map(transformActivityFromDB);
  }

  /**
   * Get activity log by type
   */
  static async getActivityByType(
    userId: string,
    entityType: string,
    limit: number = 20
  ): Promise<ActivityLog[]> {
    const { data, error } = await supabase
      .from('activity_log')
      .select('*')
      .eq('user_id', userId)
      .eq('entity_type', entityType)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data.map(transformActivityFromDB);
  }

  /**
   * Delete old activity logs (cleanup)
   */
  static async cleanupActivityLogs(
    userId: string,
    daysToKeep: number = 90
  ): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

    const { data, error } = await supabase
      .from('activity_log')
      .delete()
      .eq('user_id', userId)
      .lt('created_at', cutoffDate.toISOString())
      .select();

    if (error) throw error;
    return data?.length || 0;
  }
}

export default SettingsService;
