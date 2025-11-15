# Admin Email Notifications Setup Guide

This guide walks you through setting up admin email notifications for the email gate feature.

## Prerequisites

- Supabase CLI installed: `npm install -g supabase`
- SendGrid account with API key
- Access to your Supabase project

## Step 1: Get SendGrid API Key

1. Go to [SendGrid](https://app.sendgrid.com/)
2. Navigate to **Settings** → **API Keys**
3. Click **Create API Key**
4. Name it: `PathWiz Admin Notifications`
5. Select **Full Access** (or at minimum: Mail Send permissions)
6. Copy the API key (starts with `SG.`)

## Step 2: Configure Sender Email in SendGrid

1. Go to **Settings** → **Sender Authentication**
2. Choose **Single Sender Verification**
3. Add email: `notifications@mypathwiz.com` (or your domain)
4. Verify the email address via the link sent to your inbox

**Alternative**: Use Domain Authentication for production (recommended)

## Step 3: Set Up Supabase Edge Function

### 3.1 Link Your Supabase Project

```bash
cd /Users/vinaytripathi/Documents/MyPathWiz/pathwise-app

# Login to Supabase
supabase login

# Link to your project
supabase link --project-ref eqejrzlsftwocbbvmqwr
```

### 3.2 Set Environment Variables

```bash
# Set SendGrid API key
supabase secrets set SENDGRID_API_KEY="SG.your_sendgrid_api_key_here"

# Set admin email (optional - defaults to vinay@aurviaglobal.com)
supabase secrets set ADMIN_EMAIL="vinay@aurviaglobal.com"
```

### 3.3 Deploy Edge Function

```bash
# Deploy the function
supabase functions deploy send-admin-notification

# Verify deployment
supabase functions list
```

### 3.4 Test the Function

```bash
# Test with curl
curl -X POST \
  https://eqejrzlsftwocbbvmqwr.supabase.co/functions/v1/send-admin-notification \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "created_at": "2025-01-14T10:00:00Z",
    "context": "test",
    "metadata": {
      "school_name": "Stanford University",
      "feature": "Test Notification"
    }
  }'
```

You should receive an email at `vinay@aurviaglobal.com`.

## Step 4: Set Up Database Trigger

### 4.1 Run the Migration

Option A: Via Supabase CLI
```bash
# Apply the migration
supabase db push
```

Option B: Via Supabase Dashboard
1. Go to [Supabase SQL Editor](https://supabase.com/dashboard/project/eqejrzlsftwocbbvmqwr/sql)
2. Copy contents of `supabase/migrations/20250114_email_gate_notifications.sql`
3. Paste and run the SQL

### 4.2 Verify Trigger is Active

```sql
-- Check if trigger exists
SELECT
  trigger_name,
  event_manipulation,
  event_object_table,
  action_statement
FROM information_schema.triggers
WHERE trigger_name = 'on_auth_user_created';
```

## Step 5: Update EmailGateModal to Pass Metadata

The EmailGateModal component already tracks signups, but we need to pass metadata to Supabase Auth so the trigger can include it in notifications.

See `src/components/auth/EmailGateModal.jsx` - metadata is passed during signup.

## Step 6: Test End-to-End

1. Open app in incognito mode: `npm run dev`
2. Complete quick profile as guest
3. Go to Results page
4. Click **"+ Add to Apps"** on any school
5. Enter email/password in email gate modal
6. Submit form
7. Check `vinay@aurviaglobal.com` inbox for notification email

## Email Notification Format

The admin will receive:

**Subject**: 🎓 New PathWiz Signup - [context]

**Content**:
- User email address
- Signup timestamp
- Context (e.g., "Add to Applications")
- School name (if applicable)
- Quick links to Supabase Dashboard and Google Analytics

## Troubleshooting

### No email received?

1. **Check SendGrid Activity**: [SendGrid Activity Feed](https://app.sendgrid.com/email_activity)
2. **Check Supabase Logs**:
   ```bash
   supabase functions logs send-admin-notification --tail
   ```
3. **Check spam folder**
4. **Verify sender email** is verified in SendGrid

### Trigger not firing?

1. Check database logs:
   ```sql
   -- View recent logs
   SELECT * FROM pg_stat_statements ORDER BY last_exec_time DESC LIMIT 10;
   ```

2. Test trigger manually:
   ```sql
   -- Manually call the function
   SELECT public.notify_admin_new_signup();
   ```

### Edge Function errors?

```bash
# View function logs
supabase functions logs send-admin-notification --tail

# Redeploy function
supabase functions deploy send-admin-notification --no-verify-jwt
```

## Production Checklist

- [ ] SendGrid API key set
- [ ] Sender email verified
- [ ] Edge function deployed
- [ ] Database trigger created
- [ ] Test signup end-to-end
- [ ] Monitor SendGrid activity for first 24 hours
- [ ] Set up email forwarding rules if needed

## Cost Considerations

- **SendGrid**: 100 emails/day free (Essentials plan: $19.95/month for 50k emails)
- **Supabase Edge Functions**: 500k invocations/month free
- **Expected volume**: ~5-20 signups/day = ~150-600/month = Well within free tier

## Support

If you encounter issues:
1. Check [Supabase Edge Functions Docs](https://supabase.com/docs/guides/functions)
2. Check [SendGrid API Docs](https://docs.sendgrid.com/api-reference/mail-send/mail-send)
3. Review function logs: `supabase functions logs`
