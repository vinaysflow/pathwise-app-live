/**
 * Notification Scheduler Service
 *
 * Manages pre-calculated notification schedules for deadlines.
 * Creates schedule entries when applications/scholarships are added/updated.
 * Provides hybrid scheduling: pre-calculated + daily reconciliation.
 *
 * Usage:
 *   - Call scheduleForApplication() when application is created/updated
 *   - Call scheduleForScholarship() when scholarship is added to user
 *   - Call reschedule() when deadline changes
 *   - Call cancelSchedule() when application/scholarship is removed
 */

import { supabase } from '../../lib/supabase';

export interface NotificationSchedule {
  id?: string;
  userId: string;
  notificationType: 'application_deadline' | 'scholarship_deadline';
  relatedId: string;
  deadlineDate: Date;
  notifyDate: Date;
  daysBefore: number;
  sent?: boolean;
  sentAt?: Date;
}

export interface NotificationPreferences {
  userId: string;
  emailEnabled: boolean;
  inAppEnabled: boolean;
  pushEnabled: boolean;
  calendarExportEnabled: boolean;
  notify14Days: boolean;
  notify7Days: boolean;
  notify3Days: boolean;
  notify1Day: boolean;
  notifyHighValue: boolean;
  notifyMediumValue: boolean;
  notifyLowValue: boolean;
  preferredTime: string;
  timezone: string;
}

export class NotificationScheduler {
  // Default notification tiers (days before deadline)
  private static readonly DEFAULT_TIERS = [14, 7, 3, 1];

  /**
   * Schedule notifications for an application deadline
   */
  static async scheduleForApplication(
    userId: string,
    applicationId: string,
    deadline: Date
  ): Promise<void> {
    console.log(`📅 Scheduling notifications for application ${applicationId}`);

    try {
      // Get user preferences
      const prefs = await this.getOrCreatePreferences(userId);

      // Determine which tiers to schedule based on preferences
      const tiers = this.DEFAULT_TIERS.filter(days => {
        const prefKey = `notify_${days}_days` as keyof typeof prefs;
        return prefs[prefKey] !== false;
      });

      if (tiers.length === 0) {
        console.log('⏭️  User has all notification tiers disabled');
        return;
      }

      // Calculate notification dates
      const schedules = tiers.map(days => {
        const notifyDate = new Date(deadline);
        notifyDate.setDate(notifyDate.getDate() - days);

        return {
          user_id: userId,
          notification_type: 'application_deadline' as const,
          related_id: applicationId,
          deadline_date: this.formatDate(deadline),
          notify_date: this.formatDate(notifyDate),
          days_before: days
        };
      }).filter(schedule => {
        // Only schedule future notifications
        const notifyDate = new Date(schedule.notify_date);
        return notifyDate >= new Date();
      });

      if (schedules.length === 0) {
        console.log('⏭️  No future notification dates (deadline may have passed)');
        return;
      }

      // Insert schedules (ON CONFLICT DO NOTHING to handle duplicates)
      const { data, error } = await supabase
        .from('notification_schedule')
        .upsert(schedules, {
          onConflict: 'user_id,related_id,days_before,notification_type',
          ignoreDuplicates: true
        });

      if (error) {
        console.error('❌ Error scheduling notifications:', error);
        throw error;
      }

      console.log(`✅ Scheduled ${schedules.length} notifications for application ${applicationId}`);
    } catch (error) {
      console.error('❌ Error in scheduleForApplication:', error);
      throw error;
    }
  }

  /**
   * Schedule notifications for a scholarship deadline
   */
  static async scheduleForScholarship(
    userId: string,
    scholarshipId: string,
    deadline: Date,
    value: number
  ): Promise<void> {
    console.log(`📅 Scheduling notifications for scholarship ${scholarshipId} ($${value})`);

    try {
      // Get user preferences
      const prefs = await this.getOrCreatePreferences(userId);

      // Check if user wants notifications for this scholarship value tier
      const tier = value >= 5000 ? 'high' : value >= 1000 ? 'medium' : 'low';
      const valuePrefKey = `notify_${tier}_value` as keyof typeof prefs;

      if (prefs[valuePrefKey] === false) {
        console.log(`⏭️  User has disabled ${tier}-value scholarship notifications`);
        return;
      }

      // Determine which tiers to schedule based on preferences
      const tiers = this.DEFAULT_TIERS.filter(days => {
        const prefKey = `notify_${days}_days` as keyof typeof prefs;
        return prefs[prefKey] !== false;
      });

      if (tiers.length === 0) {
        console.log('⏭️  User has all notification tiers disabled');
        return;
      }

      // Calculate notification dates
      const schedules = tiers.map(days => {
        const notifyDate = new Date(deadline);
        notifyDate.setDate(notifyDate.getDate() - days);

        return {
          user_id: userId,
          notification_type: 'scholarship_deadline' as const,
          related_id: scholarshipId,
          deadline_date: this.formatDate(deadline),
          notify_date: this.formatDate(notifyDate),
          days_before: days
        };
      }).filter(schedule => {
        // Only schedule future notifications
        const notifyDate = new Date(schedule.notify_date);
        return notifyDate >= new Date();
      });

      if (schedules.length === 0) {
        console.log('⏭️  No future notification dates (deadline may have passed)');
        return;
      }

      // Insert schedules
      const { error } = await supabase
        .from('notification_schedule')
        .upsert(schedules, {
          onConflict: 'user_id,related_id,days_before,notification_type',
          ignoreDuplicates: true
        });

      if (error) {
        console.error('❌ Error scheduling notifications:', error);
        throw error;
      }

      console.log(`✅ Scheduled ${schedules.length} notifications for scholarship ${scholarshipId}`);
    } catch (error) {
      console.error('❌ Error in scheduleForScholarship:', error);
      throw error;
    }
  }

  /**
   * Reschedule notifications when deadline changes
   */
  static async rescheduleForApplication(
    applicationId: string,
    newDeadline: Date
  ): Promise<void> {
    console.log(`🔄 Rescheduling notifications for application ${applicationId}`);

    try {
      // Get existing schedule to find user_id
      const { data: existing, error: fetchError } = await supabase
        .from('notification_schedule')
        .select('user_id, sent')
        .eq('related_id', applicationId)
        .eq('notification_type', 'application_deadline')
        .limit(1)
        .single();

      if (fetchError || !existing) {
        console.log('⚠️  No existing schedule found, creating new one');
        // This shouldn't happen, but handle gracefully
        return;
      }

      const userId = existing.user_id;

      // Delete old schedule (unsent notifications only)
      await supabase
        .from('notification_schedule')
        .delete()
        .eq('related_id', applicationId)
        .eq('notification_type', 'application_deadline')
        .eq('sent', false);

      // Create new schedule with updated deadline
      await this.scheduleForApplication(userId, applicationId, newDeadline);

      console.log(`✅ Rescheduled notifications for application ${applicationId}`);
    } catch (error) {
      console.error('❌ Error in rescheduleForApplication:', error);
      throw error;
    }
  }

  /**
   * Reschedule notifications for scholarship
   */
  static async rescheduleForScholarship(
    scholarshipId: string,
    newDeadline: Date,
    value: number
  ): Promise<void> {
    console.log(`🔄 Rescheduling notifications for scholarship ${scholarshipId}`);

    try {
      // Get existing schedule to find user_id
      const { data: existing, error: fetchError } = await supabase
        .from('notification_schedule')
        .select('user_id')
        .eq('related_id', scholarshipId)
        .eq('notification_type', 'scholarship_deadline')
        .limit(1)
        .single();

      if (fetchError || !existing) {
        console.log('⚠️  No existing schedule found');
        return;
      }

      const userId = existing.user_id;

      // Delete old schedule (unsent notifications only)
      await supabase
        .from('notification_schedule')
        .delete()
        .eq('related_id', scholarshipId)
        .eq('notification_type', 'scholarship_deadline')
        .eq('sent', false);

      // Create new schedule with updated deadline
      await this.scheduleForScholarship(userId, scholarshipId, newDeadline, value);

      console.log(`✅ Rescheduled notifications for scholarship ${scholarshipId}`);
    } catch (error) {
      console.error('❌ Error in rescheduleForScholarship:', error);
      throw error;
    }
  }

  /**
   * Cancel all notifications for an application (when deleted)
   */
  static async cancelScheduleForApplication(applicationId: string): Promise<void> {
    console.log(`🗑️  Canceling notifications for application ${applicationId}`);

    try {
      const { error } = await supabase
        .from('notification_schedule')
        .delete()
        .eq('related_id', applicationId)
        .eq('notification_type', 'application_deadline')
        .eq('sent', false);

      if (error) {
        console.error('❌ Error canceling schedule:', error);
        throw error;
      }

      console.log(`✅ Canceled notifications for application ${applicationId}`);
    } catch (error) {
      console.error('❌ Error in cancelScheduleForApplication:', error);
      throw error;
    }
  }

  /**
   * Cancel all notifications for a scholarship (when removed from user)
   */
  static async cancelScheduleForScholarship(scholarshipId: string, userId: string): Promise<void> {
    console.log(`🗑️  Canceling notifications for scholarship ${scholarshipId}`);

    try {
      const { error } = await supabase
        .from('notification_schedule')
        .delete()
        .eq('related_id', scholarshipId)
        .eq('user_id', userId)
        .eq('notification_type', 'scholarship_deadline')
        .eq('sent', false);

      if (error) {
        console.error('❌ Error canceling schedule:', error);
        throw error;
      }

      console.log(`✅ Canceled notifications for scholarship ${scholarshipId}`);
    } catch (error) {
      console.error('❌ Error in cancelScheduleForScholarship:', error);
      throw error;
    }
  }

  /**
   * Get or create user notification preferences
   */
  private static async getOrCreatePreferences(userId: string): Promise<any> {
    try {
      const { data: existing, error: fetchError } = await supabase
        .from('notification_preferences')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (existing && !fetchError) {
        return existing;
      }

      // Create default preferences
      const { data: created, error: createError } = await supabase
        .from('notification_preferences')
        .insert({
          user_id: userId,
          email_enabled: true,
          in_app_enabled: true,
          push_enabled: false,
          calendar_export_enabled: false,
          notify_14_days: true,
          notify_7_days: true,
          notify_3_days: true,
          notify_1_day: true,
          notify_high_value: true,
          notify_medium_value: true,
          notify_low_value: false,
          preferred_time: '09:00:00',
          timezone: 'America/Los_Angeles'
        })
        .select()
        .single();

      if (createError) {
        console.error('❌ Error creating preferences:', createError);
        // Return defaults if creation fails
        return {
          notify_14_days: true,
          notify_7_days: true,
          notify_3_days: true,
          notify_1_day: true,
          notify_high_value: true,
          notify_medium_value: true,
          notify_low_value: false
        };
      }

      return created;
    } catch (error) {
      console.error('❌ Error in getOrCreatePreferences:', error);
      // Return defaults
      return {
        notify_14_days: true,
        notify_7_days: true,
        notify_3_days: true,
        notify_1_day: true,
        notify_high_value: true,
        notify_medium_value: true,
        notify_low_value: false
      };
    }
  }

  /**
   * Format date as YYYY-MM-DD (required for DATE columns in PostgreSQL)
   */
  private static formatDate(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  /**
   * Get upcoming scheduled notifications for a user
   */
  static async getUpcomingNotifications(userId: string): Promise<NotificationSchedule[]> {
    const { data, error } = await supabase
      .from('notification_schedule')
      .select('*')
      .eq('user_id', userId)
      .eq('sent', false)
      .gte('notify_date', this.formatDate(new Date()))
      .order('notify_date', { ascending: true });

    if (error) throw error;

    return data.map(item => ({
      id: item.id,
      userId: item.user_id,
      notificationType: item.notification_type,
      relatedId: item.related_id,
      deadlineDate: new Date(item.deadline_date),
      notifyDate: new Date(item.notify_date),
      daysBefore: item.days_before,
      sent: item.sent,
      sentAt: item.sent_at ? new Date(item.sent_at) : undefined
    }));
  }
}

export default NotificationScheduler;
