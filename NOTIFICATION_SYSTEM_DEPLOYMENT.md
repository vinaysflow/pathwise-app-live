# Notification System Deployment Guide

## Overview

This guide walks you through deploying the deadline notification system for PathWiz. The system automatically sends email and in-app notifications for application and scholarship deadlines.

**Status:** Week 1 MVP Complete (Backend Infrastructure)
**Next Steps:** Deploy Edge Function → Set up cron job → Test → Week 2 (Frontend)

---

## What Was Built (Week 1 - Day 1-3)

### ✅ Completed Components:

1. **Database Tables** (3 tables)
   - `notifications` - Stores all notification history
   - `notification_preferences` - User notification settings
   - `notification_schedule` - Pre-calculated notification schedules

2. **Edge Function**
   - `process-deadline-notifications` - Daily cron job processor
   - Sends emails via SendGrid
   - Creates in-app notifications
   - Handles user preferences

3. **Service Layer**
   - `NotificationScheduler.ts` - Manages notification schedules
   - Integrated into `ApplicationsService.ts` (create, update, delete)

4. **Migration Scripts**
   - SQL migration: `supabase/migrations/20251127_notification_system.sql`
   - Verification script: `scripts/run_notification_migration.cjs`

---

## Deployment Steps

### Step 1: Verify Database Migration (DONE ✅)

The tables already exist! Run this to verify:

```bash
node scripts/run_notification_migration.cjs
```

**Expected output:**
```
✅ notifications: EXISTS (0 rows) - Notification storage
✅ notification_preferences: EXISTS (0 rows) - User preferences
✅ notification_schedule: EXISTS (0 rows) - Scheduled notifications
```

---

### Step 2: Deploy Edge Function

Deploy the `process-deadline-notifications` Edge Function to Supabase.

#### Option A: Using Supabase CLI (Recommended)

```bash
# 1. Login to Supabase (if not already)
supabase login

# 2. Link project (if not already)
supabase link --project-ref eqejrzlsftwocbbvmqwr

# 3. Deploy the function
supabase functions deploy process-deadline-notifications --no-verify-jwt
```

**Environment Variables Required:**
- `SENDGRID_API_KEY` - Already configured in Supabase
- `SUPABASE_URL` - Already configured
- `SUPABASE_SERVICE_ROLE_KEY` - Already configured

#### Option B: Using Supabase Dashboard

1. Go to: https://supabase.com/dashboard/project/eqejrzlsftwocbbvmqwr/functions
2. Click "Create Function"
3. Name: `process-deadline-notifications`
4. Copy/paste contents of `supabase/functions/process-deadline-notifications/index.ts`
5. Disable JWT verification (function is called by cron, not users)
6. Deploy

---

### Step 3: Set Up pg_cron Job

Once the Edge Function is deployed, set up the daily cron job to trigger it.

#### Connect to Database

Use Supabase SQL Editor:
https://supabase.com/dashboard/project/eqejrzlsftwocbbvmqwr/sql/new

#### Run This SQL

```sql
-- Enable pg_cron extension
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Schedule daily execution at 2am UTC
SELECT cron.schedule(
  'process-deadline-notifications',  -- Job name
  '0 2 * * *',  -- Cron expression: 2am UTC daily (6pm PST / 9pm EST previous day)
  $$
  SELECT net.http_post(
    url := 'https://eqejrzlsftwocbbvmqwr.supabase.co/functions/v1/process-deadline-notifications',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key')
    )
  ) AS request_id;
  $$
);
```

#### Verify Cron Job

```sql
-- List all cron jobs
SELECT * FROM cron.job;

-- Expected output:
-- jobid | schedule   | command                               | active
-- ------+------------+--------------------------------------+-------
-- 1     | 0 2 * * *  | SELECT net.http_post(url := 'https...  | t
```

---

### Step 4: Manual Test

Before waiting for the cron job, test the function manually.

#### Trigger Function Manually

```bash
curl -X POST 'https://eqejrzlsftwocbbvmqwr.supabase.co/functions/v1/process-deadline-notifications' \
  -H 'Authorization: Bearer YOUR_SERVICE_ROLE_KEY' \
  -H 'Content-Type: application/json'
```

Replace `YOUR_SERVICE_ROLE_KEY` with the key from `.env`:
```bash
echo $VITE_SUPABASE_SERVICE_ROLE_KEY
```

#### Expected Response

```json
{
  "success": true,
  "processed": 0,
  "skipped": 0,
  "errors": 0
}
```

*(0 processed is normal if no notifications are scheduled for today)*

---

### Step 5: Create Test Data

Let's create a test notification to verify the system works end-to-end.

#### SQL to Create Test Notification Schedule

```sql
-- Get a test user ID (replace with real user from your database)
SELECT id, email FROM auth.users LIMIT 1;

-- Create a test application with deadline tomorrow
INSERT INTO user_applications (
  user_id,
  school_id,
  school_name,
  application_type,
  status,
  deadline,
  progress_percentage
) VALUES (
  'USER_ID_FROM_ABOVE',  -- Replace with actual user ID
  (SELECT id FROM schools LIMIT 1),  -- Any school
  'Test School',
  'Regular Decision',
  'in_progress',
  CURRENT_DATE + INTERVAL '2 days',  -- Deadline in 2 days
  50
) RETURNING *;
```

**Note:** With the integrated `ApplicationsService`, creating an application automatically creates notification schedules! So you can also just add an application via the UI.

#### Verify Schedule Was Created

```sql
SELECT * FROM notification_schedule
WHERE user_id = 'USER_ID_FROM_ABOVE'
ORDER BY notify_date ASC;
```

**Expected output:**
```
id | user_id | notification_type      | notify_date | days_before | sent
---|---------|------------------------|-------------|-------------|-----
... | ...     | application_deadline   | (today+1d)  | 1           | f
```

---

### Step 6: Monitor Execution

#### Check Cron Job Logs

```sql
-- View recent cron job executions
SELECT * FROM cron.job_run_details
WHERE jobid = (SELECT jobid FROM cron.job WHERE jobname = 'process-deadline-notifications')
ORDER BY start_time DESC
LIMIT 10;
```

#### Check Edge Function Logs

Go to: https://supabase.com/dashboard/project/eqejrzlsftwocbbvmqwr/functions/process-deadline-notifications/logs

Look for:
- `📅 Processing notifications for: YYYY-MM-DD`
- `📬 Found X scheduled notifications`
- `✅ Processed notification {id}`

#### Check Sent Notifications

```sql
-- View notifications that were sent
SELECT * FROM notification_schedule
WHERE sent = true
ORDER BY sent_at DESC
LIMIT 10;

-- View in-app notifications created
SELECT * FROM notifications
ORDER BY created_at DESC
LIMIT 10;
```

---

## Troubleshooting

### Issue: "No scheduled notifications found"

**Cause:** No applications with deadlines, or notification schedules not created.

**Fix:**
1. Verify applications exist with future deadlines:
   ```sql
   SELECT id, school_name, deadline FROM user_applications WHERE deadline > CURRENT_DATE;
   ```

2. Manually trigger schedule creation:
   ```sql
   -- This is normally done automatically by ApplicationsService
   -- But you can backfill existing applications if needed
   ```

### Issue: "SendGrid error: Unauthorized"

**Cause:** `SENDGRID_API_KEY` not configured or invalid.

**Fix:**
1. Go to: https://supabase.com/dashboard/project/eqejrzlsftwocbbvmqwr/settings/functions
2. Add/update `SENDGRID_API_KEY` environment variable
3. Redeploy function: `supabase functions deploy process-deadline-notifications`

### Issue: "Cron job not running"

**Cause:** pg_cron not enabled or job not scheduled.

**Fix:**
1. Enable extension:
   ```sql
   CREATE EXTENSION IF NOT EXISTS pg_cron;
   ```

2. Verify job exists:
   ```sql
   SELECT * FROM cron.job;
   ```

3. If missing, re-run the schedule command from Step 3.

### Issue: "Notifications sent multiple times"

**Cause:** Duplicate notification schedules or cron job running multiple times.

**Fix:**
1. Check for duplicates:
   ```sql
   SELECT user_id, related_id, days_before, COUNT(*)
   FROM notification_schedule
   GROUP BY user_id, related_id, days_before
   HAVING COUNT(*) > 1;
   ```

2. Delete duplicates:
   ```sql
   DELETE FROM notification_schedule
   WHERE id IN (
     SELECT id FROM (
       SELECT id, ROW_NUMBER() OVER (PARTITION BY user_id, related_id, days_before ORDER BY created_at DESC) as rn
       FROM notification_schedule
     ) t WHERE t.rn > 1
   );
   ```

---

## Verification Checklist

After deployment, verify these items:

### Database
- [ ] All 3 tables exist (notifications, notification_preferences, notification_schedule)
- [ ] RLS policies are enabled and working
- [ ] Default preferences created for existing users (if any)

### Edge Function
- [ ] Function deployed successfully
- [ ] Environment variables configured (SENDGRID_API_KEY, etc.)
- [ ] Manual test returns success response
- [ ] Function logs show no errors

### Cron Job
- [ ] pg_cron extension enabled
- [ ] Job scheduled and active
- [ ] Job execution logs show successful runs
- [ ] Notifications processed at correct time (2am UTC)

### Integration
- [ ] Creating application automatically creates notification schedules
- [ ] Updating application deadline reschedules notifications
- [ ] Deleting application cancels notifications
- [ ] Notification schedules respect user preferences

### End-to-End
- [ ] Test notification sent via email (check inbox)
- [ ] In-app notification created in `notifications` table
- [ ] Schedule entry marked as `sent = true` after processing
- [ ] No duplicate notifications sent

---

## Cost Monitoring

Monitor costs to ensure staying within budget:

### SendGrid Usage

Check at: https://app.sendgrid.com/statistics

**Expected Monthly Volume** (1000 users, 10 applications each, 4 notification tiers):
- 40,000 emails/month
- Cost: $10-20/month (within free tier if < 100 emails/day)

### Supabase Usage

Check at: https://supabase.com/dashboard/project/eqejrzlsftwocbbvmqwr/settings/billing

**Expected:**
- Database storage: Negligible (<1MB for notifications)
- Function invocations: 30/month (daily cron)
- API requests: ~1000/month (notification reads)
- **Total: $0 (within free tier)**

---

## Next Steps (Week 2: Frontend)

After backend is deployed and tested:

1. **Day 8-10: UI Components**
   - [ ] Notification bell icon in header
   - [ ] Notification panel dropdown
   - [ ] NotificationPreferences settings page
   - [ ] Calendar export button (.ics file generation)

2. **Day 11-12: Email Templates**
   - [ ] Design HTML email template
   - [ ] Test across email clients (Gmail, Outlook, Apple Mail)
   - [ ] Add unsubscribe link

3. **Day 13-14: Testing & Launch**
   - [ ] End-to-end test: Create app → Verify schedule → Trigger cron → Check email
   - [ ] Load test: 1000 users
   - [ ] Production launch

---

## Rollback Plan

If issues arise after deployment:

### Disable Cron Job (Stops Notifications Immediately)

```sql
-- Pause the cron job
SELECT cron.unschedule('process-deadline-notifications');
```

### Re-enable Later

```sql
-- Re-schedule the job
SELECT cron.schedule(
  'process-deadline-notifications',
  '0 2 * * *',
  $$ ... same SQL as Step 3 ... $$
);
```

### Revert Database Changes (Nuclear Option)

```sql
-- Drop all notification tables (CAUTION: Deletes all data)
DROP TABLE IF EXISTS notification_schedule CASCADE;
DROP TABLE IF EXISTS notification_preferences CASCADE;
DROP TABLE IF EXISTS notifications CASCADE;
```

---

## Support & Contact

If you encounter issues:

1. Check Edge Function logs: https://supabase.com/dashboard/project/eqejrzlsftwocbbvmqwr/functions/process-deadline-notifications/logs
2. Check cron job execution: `SELECT * FROM cron.job_run_details ORDER BY start_time DESC LIMIT 10;`
3. Review this guide's Troubleshooting section
4. Contact: vinay@aurviaglobal.com

---

## Appendix: Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        USER ACTIONS                          │
│  (Create/Update/Delete Application via ApplicationsService) │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           ▼
              ┌────────────────────────┐
              │ NotificationScheduler  │
              │   .scheduleFor...()    │
              └────────────┬───────────┘
                           │
                           ▼
                ┌──────────────────────┐
                │ notification_schedule│  ← Pre-calculated schedules
                │  (user, deadline,    │     stored in database
                │   notify_date, etc)  │
                └──────────┬───────────┘
                           │
                           ▼
           ┌───────────────────────────────┐
           │  pg_cron (2am UTC daily)      │
           │  Triggers Edge Function       │
           └───────────┬───────────────────┘
                       │
                       ▼
    ┌──────────────────────────────────────────────┐
    │  process-deadline-notifications (Edge Fn)    │
    │  1. Query schedules for today                │
    │  2. Check user preferences                   │
    │  3. Send emails (SendGrid)                   │
    │  4. Create in-app notifications              │
    │  5. Mark schedules as sent                   │
    └──────┬──────────────────────┬─────────────────┘
           │                      │
           ▼                      ▼
    ┌────────────┐       ┌───────────────┐
    │  SendGrid  │       │ notifications │
    │   (Email)  │       │   (In-app)    │
    └────────────┘       └───────────────┘
```

---

**Last Updated:** 2025-11-27
**Version:** Week 1 MVP Complete
