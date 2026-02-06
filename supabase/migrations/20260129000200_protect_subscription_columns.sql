-- Protect subscription columns from direct client-side updates.
-- Only the service_role (used by Edge Functions / webhooks) can modify these columns.
-- Regular authenticated users can still read their own row but cannot self-promote.

-- Drop any existing permissive update policy that might allow subscription column changes
-- (We create a trigger instead, which is more robust than column-level RLS)

CREATE OR REPLACE FUNCTION protect_subscription_columns()
RETURNS TRIGGER AS $$
BEGIN
  -- Allow service_role to update anything (webhooks, edge functions)
  IF current_setting('role', true) = 'service_role' THEN
    RETURN NEW;
  END IF;

  -- For authenticated / anon roles, prevent changes to subscription columns
  IF NEW.subscription_tier IS DISTINCT FROM OLD.subscription_tier
     OR NEW.subscription_status IS DISTINCT FROM OLD.subscription_status
     OR NEW.stripe_customer_id IS DISTINCT FROM OLD.stripe_customer_id
     OR NEW.subscription_id IS DISTINCT FROM OLD.subscription_id
     OR NEW.subscription_ends_at IS DISTINCT FROM OLD.subscription_ends_at
  THEN
    RAISE EXCEPTION 'Cannot modify subscription fields directly. Use the billing portal.';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Attach trigger to users table
DROP TRIGGER IF EXISTS protect_subscription_cols ON public.users;
CREATE TRIGGER protect_subscription_cols
  BEFORE UPDATE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION protect_subscription_columns();

-- Also ensure subscription_events is not writable by authenticated users
ALTER TABLE subscription_events ENABLE ROW LEVEL SECURITY;

-- Only service_role can insert events (webhooks)
DROP POLICY IF EXISTS "service_role_insert_events" ON subscription_events;
CREATE POLICY "service_role_insert_events" ON subscription_events
  FOR INSERT
  WITH CHECK (false);
-- Note: service_role bypasses RLS, so this blocks anon/authenticated but allows service_role

-- Users can read their own events (for debugging in settings page)
DROP POLICY IF EXISTS "users_read_own_events" ON subscription_events;
CREATE POLICY "users_read_own_events" ON subscription_events
  FOR SELECT
  USING (auth.uid() = user_id);
