/**
 * Notification Preferences Component
 *
 * Allows users to manage their deadline notification preferences
 * including channels (email, in-app, push), timing, and scholarship filters.
 */

import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface NotificationPreferencesState {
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

const DEFAULT_PREFERENCES: NotificationPreferencesState = {
  emailEnabled: true,
  inAppEnabled: true,
  pushEnabled: false,
  calendarExportEnabled: false,
  notify14Days: true,
  notify7Days: true,
  notify3Days: true,
  notify1Day: true,
  notifyHighValue: true,
  notifyMediumValue: true,
  notifyLowValue: false,
  preferredTime: '09:00:00',
  timezone: 'America/Los_Angeles'
};

const TIMEZONES = [
  { label: 'Pacific Time', value: 'America/Los_Angeles' },
  { label: 'Mountain Time', value: 'America/Denver' },
  { label: 'Central Time', value: 'America/Chicago' },
  { label: 'Eastern Time', value: 'America/New_York' },
  { label: 'Alaska', value: 'America/Anchorage' },
  { label: 'Hawaii', value: 'Pacific/Honolulu' }
];

export const NotificationPreferences: React.FC = () => {
  const { user } = useAuth();
  const [preferences, setPreferences] = useState<NotificationPreferencesState>(DEFAULT_PREFERENCES);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // Fetch preferences on mount
  useEffect(() => {
    if (user?.id) {
      loadPreferences();
    } else {
      // For guest users, load from localStorage
      const stored = localStorage.getItem('notification-preferences');
      if (stored) {
        try {
          setPreferences(JSON.parse(stored));
        } catch (e) {
          console.error('Failed to parse stored preferences:', e);
        }
      }
      setLoading(false);
    }
  }, [user?.id]);

  const loadPreferences = async () => {
    if (!user?.id) return;

    try {
      const { data, error } = await supabase
        .from('notification_preferences')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // No preferences found, use defaults
          console.log('No preferences found, using defaults');
        } else {
          throw error;
        }
      } else if (data) {
        setPreferences({
          emailEnabled: data.email_enabled,
          inAppEnabled: data.in_app_enabled,
          pushEnabled: data.push_enabled,
          calendarExportEnabled: data.calendar_export_enabled,
          notify14Days: data.notify_14_days,
          notify7Days: data.notify_7_days,
          notify3Days: data.notify_3_days,
          notify1Day: data.notify_1_day,
          notifyHighValue: data.notify_high_value,
          notifyMediumValue: data.notify_medium_value,
          notifyLowValue: data.notify_low_value,
          preferredTime: data.preferred_time || '09:00:00',
          timezone: data.timezone || 'America/Los_Angeles'
        });
      }
    } catch (error) {
      console.error('Error loading preferences:', error);
    } finally {
      setLoading(false);
    }
  };

  const savePreferences = async () => {
    setSaving(true);
    setSaveMessage(null);

    try {
      if (user?.id) {
        // Save to database for authenticated users
        const { error } = await supabase
          .from('notification_preferences')
          .upsert({
            user_id: user.id,
            email_enabled: preferences.emailEnabled,
            in_app_enabled: preferences.inAppEnabled,
            push_enabled: preferences.pushEnabled,
            calendar_export_enabled: preferences.calendarExportEnabled,
            notify_14_days: preferences.notify14Days,
            notify_7_days: preferences.notify7Days,
            notify_3_days: preferences.notify3Days,
            notify_1_day: preferences.notify1Day,
            notify_high_value: preferences.notifyHighValue,
            notify_medium_value: preferences.notifyMediumValue,
            notify_low_value: preferences.notifyLowValue,
            preferred_time: preferences.preferredTime,
            timezone: preferences.timezone
          });

        if (error) throw error;
      } else {
        // Save to localStorage for guest users
        localStorage.setItem('notification-preferences', JSON.stringify(preferences));
      }

      setSaveMessage({ type: 'success', text: 'Preferences saved successfully!' });
      setTimeout(() => setSaveMessage(null), 3000);
    } catch (error) {
      console.error('Error saving preferences:', error);
      setSaveMessage({ type: 'error', text: 'Failed to save preferences. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const updatePreference = (key: keyof NotificationPreferencesState, value: boolean | string) => {
    setPreferences(prev => ({ ...prev, [key]: value }));
  };

  if (loading) {
    return (
      <div className="glass rounded-xl p-6">
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="glass rounded-xl p-6">
      <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
        <span>🔔</span>
        Deadline Notifications
      </h2>

      {/* Notification Channels */}
      <div className="mb-6">
        <h3 className="text-white/90 text-sm font-semibold mb-3">Notification Channels</h3>
        <div className="space-y-3">
          <label className="flex items-center justify-between">
            <div>
              <span className="text-white/80 text-sm">Email Notifications</span>
              <p className="text-white/50 text-xs">Receive reminders via email</p>
            </div>
            <input
              type="checkbox"
              checked={preferences.emailEnabled}
              onChange={(e) => updatePreference('emailEnabled', e.target.checked)}
              className="rounded"
            />
          </label>

          <label className="flex items-center justify-between">
            <div>
              <span className="text-white/80 text-sm">In-App Notifications</span>
              <p className="text-white/50 text-xs">Show alerts in the app</p>
            </div>
            <input
              type="checkbox"
              checked={preferences.inAppEnabled}
              onChange={(e) => updatePreference('inAppEnabled', e.target.checked)}
              className="rounded"
            />
          </label>

          <label className="flex items-center justify-between">
            <div>
              <span className="text-white/80 text-sm">Push Notifications</span>
              <p className="text-white/50 text-xs">Browser/device notifications</p>
            </div>
            <input
              type="checkbox"
              checked={preferences.pushEnabled}
              onChange={(e) => updatePreference('pushEnabled', e.target.checked)}
              className="rounded"
              disabled
              title="Coming soon"
            />
          </label>

          <label className="flex items-center justify-between">
            <div>
              <span className="text-white/80 text-sm">Calendar Export</span>
              <p className="text-white/50 text-xs">Add to Google/Apple Calendar</p>
            </div>
            <input
              type="checkbox"
              checked={preferences.calendarExportEnabled}
              onChange={(e) => updatePreference('calendarExportEnabled', e.target.checked)}
              className="rounded"
            />
          </label>
        </div>
      </div>

      {/* Reminder Timing */}
      <div className="mb-6">
        <h3 className="text-white/90 text-sm font-semibold mb-3">Reminder Timing</h3>
        <p className="text-white/50 text-xs mb-3">When should we remind you before application deadlines?</p>
        <div className="space-y-3">
          <label className="flex items-center justify-between">
            <span className="text-white/80 text-sm">2 weeks before</span>
            <input
              type="checkbox"
              checked={preferences.notify14Days}
              onChange={(e) => updatePreference('notify14Days', e.target.checked)}
              className="rounded"
            />
          </label>

          <label className="flex items-center justify-between">
            <span className="text-white/80 text-sm">1 week before</span>
            <input
              type="checkbox"
              checked={preferences.notify7Days}
              onChange={(e) => updatePreference('notify7Days', e.target.checked)}
              className="rounded"
            />
          </label>

          <label className="flex items-center justify-between">
            <span className="text-white/80 text-sm">3 days before</span>
            <input
              type="checkbox"
              checked={preferences.notify3Days}
              onChange={(e) => updatePreference('notify3Days', e.target.checked)}
              className="rounded"
            />
          </label>

          <label className="flex items-center justify-between">
            <span className="text-white/80 text-sm">1 day before</span>
            <input
              type="checkbox"
              checked={preferences.notify1Day}
              onChange={(e) => updatePreference('notify1Day', e.target.checked)}
              className="rounded"
            />
          </label>
        </div>
      </div>

      {/* Scholarship Filters */}
      <div className="mb-6">
        <h3 className="text-white/90 text-sm font-semibold mb-3">Scholarship Notifications</h3>
        <p className="text-white/50 text-xs mb-3">Which scholarship values should trigger notifications?</p>
        <div className="space-y-3">
          <label className="flex items-center justify-between">
            <div>
              <span className="text-white/80 text-sm">High Value</span>
              <p className="text-white/50 text-xs">$5,000+</p>
            </div>
            <input
              type="checkbox"
              checked={preferences.notifyHighValue}
              onChange={(e) => updatePreference('notifyHighValue', e.target.checked)}
              className="rounded"
            />
          </label>

          <label className="flex items-center justify-between">
            <div>
              <span className="text-white/80 text-sm">Medium Value</span>
              <p className="text-white/50 text-xs">$1,000 - $4,999</p>
            </div>
            <input
              type="checkbox"
              checked={preferences.notifyMediumValue}
              onChange={(e) => updatePreference('notifyMediumValue', e.target.checked)}
              className="rounded"
            />
          </label>

          <label className="flex items-center justify-between">
            <div>
              <span className="text-white/80 text-sm">Low Value</span>
              <p className="text-white/50 text-xs">Under $1,000</p>
            </div>
            <input
              type="checkbox"
              checked={preferences.notifyLowValue}
              onChange={(e) => updatePreference('notifyLowValue', e.target.checked)}
              className="rounded"
            />
          </label>
        </div>
      </div>

      {/* Time and Timezone */}
      <div className="mb-6">
        <h3 className="text-white/90 text-sm font-semibold mb-3">Delivery Time</h3>
        <div className="space-y-3">
          <div>
            <label className="text-white/70 text-sm block mb-2">Preferred Time</label>
            <input
              type="time"
              value={preferences.preferredTime.substring(0, 5)}
              onChange={(e) => updatePreference('preferredTime', e.target.value + ':00')}
              className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm"
            />
            <p className="text-white/50 text-xs mt-1">When should we send daily notifications?</p>
          </div>

          <div>
            <label className="text-white/70 text-sm block mb-2">Timezone</label>
            <select
              value={preferences.timezone}
              onChange={(e) => updatePreference('timezone', e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm"
            >
              {TIMEZONES.map(tz => (
                <option key={tz.value} value={tz.value}>{tz.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className="space-y-3">
        <button
          onClick={savePreferences}
          disabled={saving}
          className={`w-full px-4 py-2 rounded-lg font-semibold transition-all ${
            saving
              ? 'bg-white/20 cursor-not-allowed'
              : 'bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 active:scale-95'
          } text-white`}
        >
          {saving ? 'Saving...' : 'Save Preferences'}
        </button>

        {saveMessage && (
          <div className={`px-4 py-2 rounded-lg text-sm ${
            saveMessage.type === 'success'
              ? 'bg-green-500/20 border border-green-500/30 text-green-200'
              : 'bg-red-500/20 border border-red-500/30 text-red-200'
          }`}>
            {saveMessage.text}
          </div>
        )}
      </div>

      {!user?.id && (
        <div className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
          <p className="text-yellow-200 text-xs">
            Sign in to sync your notification preferences across devices
          </p>
        </div>
      )}
    </div>
  );
};

export default NotificationPreferences;
