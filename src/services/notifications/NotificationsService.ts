/**
 * Notifications Service
 *
 * Service for managing notifications and reminders.
 *
 * Component #49: Notifications System
 */

import { supabase } from '../../lib/supabaseClient';

export interface Notification {
  id: string;
  userId: string;
  type: 'deadline' | 'reminder' | 'update' | 'message';
  title: string;
  message: string;
  link?: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  read: boolean;
  readAt?: Date;
  sentVia: string[];
  metadata?: any;
  expiresAt?: Date;
  createdAt: Date;
}

export class NotificationsService {
  static async getNotifications(
    userId: string,
    unreadOnly: boolean = false
  ): Promise<Notification[]> {
    let query = supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (unreadOnly) {
      query = query.eq('read', false);
    }

    const { data, error } = await query.limit(50);

    if (error) throw error;
    return data.map(this.transformNotification);
  }

  static async createNotification(
    notification: Partial<Notification>
  ): Promise<Notification> {
    const { data, error } = await supabase
      .from('notifications')
      .insert([
        {
          user_id: notification.userId,
          type: notification.type,
          title: notification.title,
          message: notification.message,
          link: notification.link,
          priority: notification.priority || 'normal',
          sent_via: notification.sentVia || ['in_app'],
          metadata: notification.metadata
        }
      ])
      .select()
      .single();

    if (error) throw error;
    return this.transformNotification(data);
  }

  static async markAsRead(notificationId: string): Promise<void> {
    await supabase
      .from('notifications')
      .update({ read: true, read_at: new Date().toISOString() })
      .eq('id', notificationId);
  }

  static async markAllAsRead(userId: string): Promise<void> {
    await supabase
      .from('notifications')
      .update({ read: true, read_at: new Date().toISOString() })
      .eq('user_id', userId)
      .eq('read', false);
  }

  static async deleteNotification(notificationId: string): Promise<void> {
    await supabase.from('notifications').delete().eq('id', notificationId);
  }

  static async checkDeadlines(userId: string): Promise<void> {
    const { data: applications } = await supabase
      .from('list_schools')
      .select('*, schools(name)')
      .eq('user_id', userId)
      .eq('application_status', 'in_progress')
      .gte('deadline', new Date().toISOString())
      .lte(
        'deadline',
        new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString()
      );

    if (!applications) return;

    for (const app of applications) {
      const daysUntil = Math.ceil(
        (new Date(app.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      );

      await this.createNotification({
        userId,
        type: 'deadline',
        title: `Deadline Approaching: ${app.school_name}`,
        message: `Your application deadline is in ${daysUntil} days (${new Date(app.deadline).toLocaleDateString()})`,
        link: `/schools/${app.school_id}`,
        priority:
          daysUntil <= 3 ? 'urgent' : daysUntil <= 7 ? 'high' : 'normal',
        metadata: { schoolId: app.school_id, daysUntil }
      });
    }
  }

  private static transformNotification(data: any): Notification {
    return {
      id: data.id,
      userId: data.user_id,
      type: data.type,
      title: data.title,
      message: data.message,
      link: data.link,
      priority: data.priority,
      read: data.read,
      readAt: data.read_at ? new Date(data.read_at) : undefined,
      sentVia: data.sent_via || [],
      metadata: data.metadata,
      expiresAt: data.expires_at ? new Date(data.expires_at) : undefined,
      createdAt: new Date(data.created_at)
    };
  }
}

export default NotificationsService;
