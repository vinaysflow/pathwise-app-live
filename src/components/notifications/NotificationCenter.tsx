/**
 * Notification Center Component
 *
 * Display and manage user notifications.
 *
 * Component #49: Notifications System
 */

import React, { useState, useEffect } from 'react';
import { NotificationsService, Notification } from '../../services/notifications/NotificationsService';

interface NotificationCenterProps {
  userId: string;
}

export function NotificationCenter({ userId }: NotificationCenterProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadNotifications();
  }, [filter, userId]);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const data = await NotificationsService.getNotifications(
        userId,
        filter === 'unread'
      );
      setNotifications(data);
    } catch (error) {
      console.error('Failed to load notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (id: string) => {
    await NotificationsService.markAsRead(id);
    loadNotifications();
  };

  const handleMarkAllAsRead = async () => {
    await NotificationsService.markAllAsRead(userId);
    loadNotifications();
  };

  const handleDelete = async (id: string) => {
    await NotificationsService.deleteNotification(id);
    loadNotifications();
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="text-center py-12">Loading notifications...</div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Notifications</h1>
          {unreadCount > 0 && (
            <p className="text-gray-600">{unreadCount} unread</p>
          )}
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => setFilter(filter === 'all' ? 'unread' : 'all')}
            className="px-4 py-2 border rounded-lg hover:bg-gray-50"
          >
            {filter === 'all' ? 'Show Unread' : 'Show All'}
          </button>

          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllAsRead}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Mark All Read
            </button>
          )}
        </div>
      </div>

      <div className="space-y-3">
        {notifications.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            {filter === 'unread' ? 'No unread notifications' : 'No notifications'}
          </div>
        ) : (
          notifications.map((notification) => (
            <NotificationCard
              key={notification.id}
              notification={notification}
              onMarkAsRead={() => handleMarkAsRead(notification.id)}
              onDelete={() => handleDelete(notification.id)}
            />
          ))
        )}
      </div>
    </div>
  );
}

interface NotificationCardProps {
  notification: Notification;
  onMarkAsRead: () => void;
  onDelete: () => void;
}

function NotificationCard({
  notification,
  onMarkAsRead,
  onDelete
}: NotificationCardProps) {
  const priorityColors = {
    low: 'border-gray-300',
    normal: 'border-blue-300',
    high: 'border-orange-300',
    urgent: 'border-red-300'
  };

  const typeIcons = {
    deadline: '⏰',
    reminder: '🔔',
    update: '📢',
    message: '💬'
  };

  return (
    <div
      className={`p-4 bg-white rounded-lg border-l-4 ${
        priorityColors[notification.priority]
      } ${!notification.read ? 'shadow-md' : 'opacity-75'}`}
    >
      <div className="flex justify-between items-start">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-2xl">{typeIcons[notification.type]}</span>
            <h3
              className={`font-bold ${
                !notification.read ? 'text-gray-900' : 'text-gray-600'
              }`}
            >
              {notification.title}
            </h3>
            {!notification.read && (
              <span className="px-2 py-0.5 bg-blue-100 text-blue-800 text-xs rounded-full">
                NEW
              </span>
            )}
          </div>

          <p className="text-gray-700 mb-2">{notification.message}</p>

          <div className="flex items-center gap-4 text-sm text-gray-500">
            <span>
              {new Date(notification.createdAt).toLocaleString()}
            </span>
            {notification.link && (
              <a
                href={notification.link}
                className="text-blue-600 hover:underline"
              >
                View →
              </a>
            )}
          </div>
        </div>

        <div className="flex gap-2">
          {!notification.read && (
            <button
              onClick={onMarkAsRead}
              className="px-3 py-1 text-sm border rounded hover:bg-gray-50"
              title="Mark as read"
            >
              ✓
            </button>
          )}
          <button
            onClick={onDelete}
            className="px-3 py-1 text-sm text-red-600 hover:bg-red-50 rounded"
            title="Delete"
          >
            ×
          </button>
        </div>
      </div>
    </div>
  );
}

export default NotificationCenter;
