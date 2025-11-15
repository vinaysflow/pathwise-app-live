/**
 * Email Gate Admin Notifications Setup
 *
 * Creates database trigger to send admin notifications when users sign up.
 * Calls Supabase Edge Function via pg_net extension.
 *
 * Prerequisites:
 * 1. Deploy Edge Function: supabase functions deploy send-admin-notification
 * 2. Set secrets: supabase secrets set SENDGRID_API_KEY=your_key
 * 3. Enable pg_net extension (should be enabled by default)
 */

-- Enable pg_net extension for HTTP requests (if not already enabled)
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Create function to notify admin of new signups
CREATE OR REPLACE FUNCTION public.notify_admin_new_signup()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  function_url TEXT;
  project_url TEXT;
  anon_key TEXT;
  user_metadata JSONB;
  context TEXT;
  school_name TEXT;
  feature TEXT;
BEGIN
  -- Get Supabase project URL (replace with your actual project URL)
  project_url := 'https://eqejrzlsftwocbbvmqwr.supabase.co';

  -- Build Edge Function URL
  function_url := project_url || '/functions/v1/send-admin-notification';

  -- Get context from user metadata if available
  user_metadata := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
  context := COALESCE(user_metadata->>'signup_context', 'email_gate_signup');
  school_name := COALESCE(user_metadata->>'school_name', 'N/A');
  feature := COALESCE(user_metadata->>'feature', 'Email Gate Signup');

  -- Make async HTTP request to Edge Function
  -- Using pg_net for non-blocking request
  PERFORM net.http_post(
    url := function_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json'
    ),
    body := jsonb_build_object(
      'email', NEW.email,
      'created_at', NEW.created_at,
      'context', context,
      'metadata', jsonb_build_object(
        'school_name', school_name,
        'feature', feature
      )
    )
  );

  -- Log the notification attempt
  RAISE LOG 'Admin notification queued for user: %', NEW.email;

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't fail the signup
    RAISE WARNING 'Failed to send admin notification: %', SQLERRM;
    RETURN NEW;
END;
$$;

-- Create trigger on auth.users table
-- This fires AFTER a new user is inserted
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_admin_new_signup();

-- Grant necessary permissions
GRANT USAGE ON SCHEMA net TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA net TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA net TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA net TO postgres, anon, authenticated, service_role;

-- Add comment for documentation
COMMENT ON FUNCTION public.notify_admin_new_signup() IS
  'Sends admin notification email when new user signs up via email gate. Calls Supabase Edge Function.';

COMMENT ON TRIGGER on_auth_user_created ON auth.users IS
  'Triggers admin notification when new user account is created.';
