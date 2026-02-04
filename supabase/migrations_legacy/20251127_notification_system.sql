-- ============================================================================
-- NOTIFICATION SYSTEM MIGRATION
-- ============================================================================
-- Created: 2025-11-27
-- Purpose: Implement comprehensive notification system for deadline tracking
--
-- Creates 3 tables:
--   1. notifications - Stores all notifications (in-app, email, push)
--   2. notification_preferences - User preferences for notification channels
--   3. notification_schedule - Pre-calculated notification schedules
--
-- ============================================================================

-- Enable uuid-ossp extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- TABLE 1: notifications
-- ============================================================================
-- Stores all notifications sent to users (in-app, email, push)
-- Used for: In-app notification center, audit trail
-- ============================================================================

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('deadline', 'reminder', 'update', 'message')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  priority TEXT NOT NULL CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  read BOOLEAN DEFAULT FALSE,
  sent_via TEXT[] DEFAULT '{}',  -- Array of channels: ['email', 'in_app', 'push']
  metadata JSONB,  -- { applicationId, scholarshipId, deadlineDate, daysUntil, schoolName }
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  read_at TIMESTAMP WITH TIME ZONE
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications(user_id, read) WHERE read = FALSE;
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type);

-- RLS policies
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Users can only view their own notifications
CREATE POLICY "Users can view own notifications"
  ON notifications
  FOR SELECT
  USING (auth.uid() = user_id);

-- Users can update their own notifications (mark as read)
CREATE POLICY "Users can update own notifications"
  ON notifications
  FOR UPDATE
  USING (auth.uid() = user_id);

-- System/service role can insert notifications
CREATE POLICY "Service role can insert notifications"
  ON notifications
  FOR INSERT
  WITH CHECK (true);

-- ============================================================================
-- TABLE 2: notification_preferences
-- ============================================================================
-- Stores user preferences for notification channels and thresholds
-- Used for: Settings page, determining what notifications to send
-- ============================================================================

CREATE TABLE IF NOT EXISTS notification_preferences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Channel preferences
  email_enabled BOOLEAN DEFAULT TRUE,
  in_app_enabled BOOLEAN DEFAULT TRUE,
  push_enabled BOOLEAN DEFAULT FALSE,
  calendar_export_enabled BOOLEAN DEFAULT FALSE,

  -- Timing preferences (days before deadline)
  notify_14_days BOOLEAN DEFAULT TRUE,
  notify_7_days BOOLEAN DEFAULT TRUE,
  notify_3_days BOOLEAN DEFAULT TRUE,
  notify_1_day BOOLEAN DEFAULT TRUE,

  -- Scholarship value thresholds
  notify_high_value BOOLEAN DEFAULT TRUE,    -- $5K+
  notify_medium_value BOOLEAN DEFAULT TRUE,  -- $1K-$5K
  notify_low_value BOOLEAN DEFAULT FALSE,    -- <$1K

  -- Scheduling preferences
  preferred_time TIME DEFAULT '09:00:00',  -- Local time for notifications
  timezone TEXT DEFAULT 'America/Los_Angeles',

  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_notification_preferences_user_id ON notification_preferences(user_id);

-- RLS policies
ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;

-- Users can view their own preferences
CREATE POLICY "Users can view own preferences"
  ON notification_preferences
  FOR SELECT
  USING (auth.uid() = user_id);

-- Users can insert their own preferences
CREATE POLICY "Users can insert own preferences"
  ON notification_preferences
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own preferences
CREATE POLICY "Users can update own preferences"
  ON notification_preferences
  FOR UPDATE
  USING (auth.uid() = user_id);

-- ============================================================================
-- TABLE 3: notification_schedule
-- ============================================================================
-- Pre-calculated notification schedule for deadlines
-- Used for: Efficient cron job processing, avoiding complex queries
-- ============================================================================

CREATE TABLE IF NOT EXISTS notification_schedule (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  notification_type TEXT NOT NULL CHECK (notification_type IN ('application_deadline', 'scholarship_deadline')),
  related_id UUID NOT NULL,  -- application_id or scholarship_id
  deadline_date DATE NOT NULL,
  notify_date DATE NOT NULL,  -- When to send notification
  days_before INTEGER NOT NULL,
  sent BOOLEAN DEFAULT FALSE,
  sent_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance (critical for cron job efficiency)
CREATE INDEX IF NOT EXISTS idx_notification_schedule_notify_date ON notification_schedule(notify_date) WHERE sent = FALSE;
CREATE INDEX IF NOT EXISTS idx_notification_schedule_user_id ON notification_schedule(user_id);
CREATE INDEX IF NOT EXISTS idx_notification_schedule_related_id ON notification_schedule(related_id);
CREATE INDEX IF NOT EXISTS idx_notification_schedule_user_sent ON notification_schedule(user_id, sent);

-- Unique constraint to prevent duplicate notifications
CREATE UNIQUE INDEX IF NOT EXISTS idx_notification_schedule_unique
  ON notification_schedule(user_id, related_id, days_before, notification_type);

-- RLS policies
ALTER TABLE notification_schedule ENABLE ROW LEVEL SECURITY;

-- Users can view their own schedules
CREATE POLICY "Users can view own schedules"
  ON notification_schedule
  FOR SELECT
  USING (auth.uid() = user_id);

-- Service role can manage schedules
CREATE POLICY "Service role can manage schedules"
  ON notification_schedule
  FOR ALL
  USING (true);

-- ============================================================================
-- TRIGGER: Auto-update updated_at timestamp
-- ============================================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_notification_preferences_updated_at
  BEFORE UPDATE ON notification_preferences
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- SEED DEFAULT PREFERENCES FOR EXISTING USERS
-- ============================================================================
-- Create default notification preferences for all existing users
-- ============================================================================

INSERT INTO notification_preferences (user_id)
SELECT id FROM auth.users
WHERE id NOT IN (SELECT user_id FROM notification_preferences)
ON CONFLICT (user_id) DO NOTHING;

-- ============================================================================
-- COMMENTS (Documentation for future reference)
-- ============================================================================

COMMENT ON TABLE notifications IS 'Stores all notifications sent to users (in-app, email, push). Used for notification center and audit trail.';
COMMENT ON TABLE notification_preferences IS 'User preferences for notification channels, timing, and thresholds.';
COMMENT ON TABLE notification_schedule IS 'Pre-calculated notification schedule for efficient cron processing.';

COMMENT ON COLUMN notifications.sent_via IS 'Array of channels notification was sent via: [email, in_app, push]';
COMMENT ON COLUMN notifications.metadata IS 'JSON metadata: { applicationId, scholarshipId, deadlineDate, daysUntil, schoolName }';

COMMENT ON COLUMN notification_preferences.notify_high_value IS 'Notify for scholarships $5K+';
COMMENT ON COLUMN notification_preferences.notify_medium_value IS 'Notify for scholarships $1K-$5K';
COMMENT ON COLUMN notification_preferences.notify_low_value IS 'Notify for scholarships <$1K';

COMMENT ON INDEX idx_notification_schedule_notify_date IS 'Critical for cron job performance - queries unsent notifications for today';
COMMENT ON INDEX idx_notification_schedule_unique IS 'Prevents duplicate notifications for same user/deadline/tier';

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================
-- Next steps:
--   1. Run this migration: supabase db push
--   2. Verify tables created: SELECT * FROM notifications LIMIT 1;
--   3. Create Edge Functions for cron processing
-- ============================================================================
