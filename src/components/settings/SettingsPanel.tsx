/**
 * Settings Panel Component
 *
 * Complete settings management with tabs for display, notifications,
 * privacy, and application preferences.
 *
 * Component #47: Settings System
 */

import React, { useState, useEffect } from 'react';
import { SettingsService } from '../../services/settings/SettingsService';
import { UserSettings } from '../../types/settings/Settings.types';
import toast from 'react-hot-toast';

interface SettingsPanelProps {
  userId: string;
}

export function SettingsPanel({ userId }: SettingsPanelProps) {
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [activeTab, setActiveTab] = useState<string>('display');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSettings();
  }, [userId]);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const data = await SettingsService.getOrCreateSettings(userId);
      setSettings(data);
    } catch (error) {
      console.error('Failed to load settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateSetting = async (updates: Partial<UserSettings>) => {
    if (!settings) return;

    setSaving(true);
    try {
      const updated = await SettingsService.updateSettings(userId, updates);
      setSettings(updated);

      // Log the activity
      await SettingsService.logActivity({
        userId,
        action: 'settings_updated',
        entityType: 'settings',
        metadata: updates
      });
    } catch (error) {
      console.error('Failed to update settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: 'display', label: 'Display', icon: '🎨' },
    { id: 'notifications', label: 'Notifications', icon: '🔔' },
    { id: 'privacy', label: 'Privacy', icon: '🔒' },
    { id: 'application', label: 'Application', icon: '📝' }
  ];

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="text-center py-12">Loading settings...</div>
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="text-center py-12 text-red-600">
          Failed to load settings
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Settings</h1>

      {saving && (
        <div className="mb-4 p-3 bg-blue-50 text-blue-700 rounded-lg">
          Saving changes...
        </div>
      )}

      <div className="flex gap-6">
        {/* Sidebar */}
        <div className="w-48 space-y-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full text-left px-4 py-2 rounded-lg transition ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'hover:bg-gray-100'
              }`}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 bg-white p-6 rounded-lg shadow">
          {activeTab === 'display' && (
            <DisplaySettings settings={settings} onUpdate={updateSetting} />
          )}
          {activeTab === 'notifications' && (
            <NotificationSettings settings={settings} onUpdate={updateSetting} />
          )}
          {activeTab === 'privacy' && (
            <PrivacySettings settings={settings} onUpdate={updateSetting} />
          )}
          {activeTab === 'application' && (
            <ApplicationSettings settings={settings} onUpdate={updateSetting} />
          )}
        </div>
      </div>
    </div>
  );
}

// Display Settings Component
function DisplaySettings({ settings, onUpdate }: any) {
  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold">Display Settings</h2>

      <div>
        <label className="block font-medium mb-2">Theme</label>
        <select
          value={settings.theme}
          onChange={(e) => onUpdate({ theme: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg"
        >
          <option value="light">☀️ Light</option>
          <option value="dark">🌙 Dark</option>
          <option value="auto">🔄 Auto (System)</option>
        </select>
        <p className="text-sm text-gray-500 mt-1">
          Choose your preferred color scheme
        </p>
      </div>

      <div>
        <label className="block font-medium mb-2">Date Format</label>
        <select
          value={settings.dateFormat}
          onChange={(e) => onUpdate({ dateFormat: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg"
        >
          <option value="MM/DD/YYYY">MM/DD/YYYY (12/31/2025)</option>
          <option value="DD/MM/YYYY">DD/MM/YYYY (31/12/2025)</option>
          <option value="YYYY-MM-DD">YYYY-MM-DD (2025-12-31)</option>
          <option value="MMM DD, YYYY">MMM DD, YYYY (Dec 31, 2025)</option>
        </select>
      </div>

      <div>
        <label className="block font-medium mb-2">Timezone</label>
        <select
          value={settings.timezone}
          onChange={(e) => onUpdate({ timezone: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg"
        >
          <option value="America/New_York">Eastern Time (ET)</option>
          <option value="America/Chicago">Central Time (CT)</option>
          <option value="America/Denver">Mountain Time (MT)</option>
          <option value="America/Los_Angeles">Pacific Time (PT)</option>
          <option value="America/Anchorage">Alaska Time (AKT)</option>
          <option value="Pacific/Honolulu">Hawaii Time (HST)</option>
        </select>
      </div>

      <div>
        <label className="block font-medium mb-2">Language</label>
        <select
          value={settings.language}
          onChange={(e) => onUpdate({ language: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg"
        >
          <option value="en">English</option>
          <option value="es">Español</option>
          <option value="fr">Français</option>
          <option value="zh">中文</option>
        </select>
      </div>
    </div>
  );
}

// Notification Settings Component
function NotificationSettings({ settings, onUpdate }: any) {
  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold">Notification Settings</h2>

      <div className="space-y-4">
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.emailNotifications}
            onChange={(e) => onUpdate({ emailNotifications: e.target.checked })}
            className="w-5 h-5"
          />
          <div>
            <div className="font-medium">Email Notifications</div>
            <div className="text-sm text-gray-500">
              Receive updates via email
            </div>
          </div>
        </label>

        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.pushNotifications}
            onChange={(e) => onUpdate({ pushNotifications: e.target.checked })}
            className="w-5 h-5"
          />
          <div>
            <div className="font-medium">Push Notifications</div>
            <div className="text-sm text-gray-500">
              Browser notifications for important updates
            </div>
          </div>
        </label>

        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.smsNotifications}
            onChange={(e) => onUpdate({ smsNotifications: e.target.checked })}
            className="w-5 h-5"
          />
          <div>
            <div className="font-medium">SMS Notifications</div>
            <div className="text-sm text-gray-500">
              Text messages for urgent deadlines
            </div>
          </div>
        </label>
      </div>

      <hr />

      <div className="space-y-4">
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.deadlineReminders}
            onChange={(e) => onUpdate({ deadlineReminders: e.target.checked })}
            className="w-5 h-5"
          />
          <div>
            <div className="font-medium">Deadline Reminders</div>
            <div className="text-sm text-gray-500">
              Get notified before application deadlines
            </div>
          </div>
        </label>

        {settings.deadlineReminders && (
          <div>
            <label className="block font-medium mb-2">
              Remind me before deadlines
            </label>
            <select
              value={settings.reminderDaysBefore}
              onChange={(e) =>
                onUpdate({ reminderDaysBefore: Number(e.target.value) })
              }
              className="w-full px-3 py-2 border rounded-lg"
            >
              <option value="1">1 day before</option>
              <option value="3">3 days before</option>
              <option value="7">1 week before</option>
              <option value="14">2 weeks before</option>
              <option value="30">1 month before</option>
            </select>
          </div>
        )}

        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.weeklyDigest}
            onChange={(e) => onUpdate({ weeklyDigest: e.target.checked })}
            className="w-5 h-5"
          />
          <div>
            <div className="font-medium">Weekly Digest</div>
            <div className="text-sm text-gray-500">
              Summary of your progress every Sunday
            </div>
          </div>
        </label>
      </div>
    </div>
  );
}

// Privacy Settings Component
function PrivacySettings({ settings, onUpdate }: any) {
  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold">Privacy Settings</h2>

      <div>
        <label className="block font-medium mb-2">Profile Visibility</label>
        <select
          value={settings.profileVisibility}
          onChange={(e) => onUpdate({ profileVisibility: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg"
        >
          <option value="private">🔒 Private - Only me</option>
          <option value="friends">👥 Friends Only</option>
          <option value="public">🌐 Public - Everyone</option>
        </select>
        <p className="text-sm text-gray-500 mt-1">
          Control who can see your profile information
        </p>
      </div>

      <hr />

      <div className="space-y-4">
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.showGpa}
            onChange={(e) => onUpdate({ showGpa: e.target.checked })}
            className="w-5 h-5"
          />
          <div>
            <div className="font-medium">Show GPA on profile</div>
            <div className="text-sm text-gray-500">
              Display your GPA to others
            </div>
          </div>
        </label>

        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.showTestScores}
            onChange={(e) => onUpdate({ showTestScores: e.target.checked })}
            className="w-5 h-5"
          />
          <div>
            <div className="font-medium">Show test scores on profile</div>
            <div className="text-sm text-gray-500">
              Display your SAT/ACT scores to others
            </div>
          </div>
        </label>
      </div>

      <div className="p-4 bg-gray-50 rounded-lg">
        <h3 className="font-medium mb-2">Data Privacy</h3>
        <p className="text-sm text-gray-600 mb-3">
          We take your privacy seriously. Your data is encrypted and never sold
          to third parties. Read our{' '}
          <a href="/privacy" className="text-blue-600 hover:underline">
            Privacy Policy
          </a>{' '}
          for more details.
        </p>
      </div>
    </div>
  );
}

// Application Settings Component
function ApplicationSettings({ settings, onUpdate }: any) {
  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold">Application Settings</h2>

      <div className="space-y-4">
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.autoSave}
            onChange={(e) => onUpdate({ autoSave: e.target.checked })}
            className="w-5 h-5"
          />
          <div>
            <div className="font-medium">Auto-save applications</div>
            <div className="text-sm text-gray-500">
              Automatically save your work as you type
            </div>
          </div>
        </label>

        {settings.autoSave && (
          <div>
            <label className="block font-medium mb-2">Auto-save interval</label>
            <select
              value={settings.autoSaveInterval}
              onChange={(e) =>
                onUpdate({ autoSaveInterval: Number(e.target.value) })
              }
              className="w-full px-3 py-2 border rounded-lg"
            >
              <option value="30">Every 30 seconds</option>
              <option value="60">Every 1 minute</option>
              <option value="120">Every 2 minutes</option>
              <option value="300">Every 5 minutes</option>
            </select>
          </div>
        )}
      </div>

      <hr />

      <div>
        <label className="block font-medium mb-2">
          Default Application Type
        </label>
        <select
          value={settings.defaultApplicationType}
          onChange={(e) =>
            onUpdate({ defaultApplicationType: e.target.value })
          }
          className="w-full px-3 py-2 border rounded-lg"
        >
          <option value="early_decision">Early Decision (ED)</option>
          <option value="early_action">Early Action (EA)</option>
          <option value="regular_decision">Regular Decision (RD)</option>
          <option value="rolling">Rolling Admission</option>
        </select>
        <p className="text-sm text-gray-500 mt-1">
          This will be pre-selected when creating new applications
        </p>
      </div>

      <hr />

      <div className="space-y-4">
        <h3 className="font-medium">Dashboard Widgets</h3>

        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.showDeadlines}
            onChange={(e) => onUpdate({ showDeadlines: e.target.checked })}
            className="w-5 h-5"
          />
          <div>
            <div className="font-medium">Show Upcoming Deadlines</div>
            <div className="text-sm text-gray-500">
              Display deadline widget on dashboard
            </div>
          </div>
        </label>

        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.showProgress}
            onChange={(e) => onUpdate({ showProgress: e.target.checked })}
            className="w-5 h-5"
          />
          <div>
            <div className="font-medium">Show Progress Tracker</div>
            <div className="text-sm text-gray-500">
              Display application progress on dashboard
            </div>
          </div>
        </label>

        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.showRecommendations}
            onChange={(e) => onUpdate({ showRecommendations: e.target.checked })}
            className="w-5 h-5"
          />
          <div>
            <div className="font-medium">Show Recommendations</div>
            <div className="text-sm text-gray-500">
              Display recommendation status widget
            </div>
          </div>
        </label>
      </div>
    </div>
  );
}

export default SettingsPanel;
