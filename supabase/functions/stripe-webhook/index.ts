import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import Stripe from 'https://esm.sh/stripe@11.1.0?target=deno';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.78.0';

// Webhook receives server-to-server calls from Stripe — CORS is only needed
// for the OPTIONS preflight that Supabase gateway may send.
const corsHeaders = {
  'Access-Control-Allow-Origin': 'https://mypathwiz.com',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, stripe-signature'
};

const getUnixIso = (unix: number | null | undefined) => {
  if (unix === null || unix === undefined || unix === 0) return null;
  return new Date(unix * 1000).toISOString();
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const stripeSecret = Deno.env.get('STRIPE_SECRET_KEY');
  const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!stripeSecret || !webhookSecret || !supabaseUrl || !supabaseServiceRoleKey) {
    return new Response(JSON.stringify({ error: 'Missing server configuration' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  const stripe = new Stripe(stripeSecret, { apiVersion: '2023-10-16' });
  const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: { persistSession: false }
  });

  // ── Verify Stripe signature ───────────────────────────────────────────
  const signature = req.headers.get('stripe-signature');
  if (!signature) {
    return new Response('Missing stripe-signature header', { status: 400 });
  }

  const body = await req.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err) {
    console.error('Webhook signature verification failed:', err);
    return new Response('Invalid signature', { status: 400 });
  }

  // ── Audit log helper ──────────────────────────────────────────────────
  const logEvent = async (userId?: string | null) => {
    try {
      await supabase.from('subscription_events').insert({
        user_id: userId ?? null,
        event_type: event.type,
        stripe_event_id: event.id,
        data: event.data.object
      });
    } catch (error) {
      console.error('Failed to log subscription event:', error);
    }
  };

  // ── Handle events ─────────────────────────────────────────────────────
  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const subscriptionId = session.subscription as string | null;
        const customerId = session.customer as string | null;
        const userId = session.metadata?.userId;

        if (subscriptionId && customerId) {
          const subscription = await stripe.subscriptions.retrieve(subscriptionId);
          const isActive = subscription.status === 'active';
          const update = {
            stripe_customer_id: customerId,
            subscription_id: subscriptionId,
            subscription_status: subscription.status ?? 'inactive',
            subscription_tier: isActive ? 'premium' : 'free',
            subscription_ends_at: getUnixIso(subscription.current_period_end)
          };

          if (userId) {
            await supabase.from('users').update(update).eq('id', userId);
          } else {
            await supabase.from('users').update(update).eq('stripe_customer_id', customerId);
          }
        }

        await logEvent(userId);
        break;
      }
      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;
        const isActive = subscription.status === 'active';

        await supabase
          .from('users')
          .update({
            subscription_id: subscription.id,
            subscription_status: subscription.status ?? 'inactive',
            subscription_tier: isActive ? 'premium' : 'free',
            subscription_ends_at: getUnixIso(subscription.current_period_end)
          })
          .eq('stripe_customer_id', customerId);

        await logEvent(subscription.metadata?.userId);
        break;
      }
      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;

        await supabase
          .from('users')
          .update({
            subscription_id: null,
            subscription_status: 'inactive',
            subscription_tier: 'free',
            subscription_ends_at: null
          })
          .eq('stripe_customer_id', customerId);

        await logEvent(subscription.metadata?.userId);
        break;
      }
      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = invoice.customer as string | null;

        if (customerId) {
          await supabase
            .from('users')
            .update({
              subscription_status: 'past_due',
              subscription_id: invoice.subscription as string | null
            })
            .eq('stripe_customer_id', customerId);
        }

        await logEvent(invoice.metadata?.userId);
        break;
      }
      case 'invoice.paid': {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = invoice.customer as string | null;
        const subscriptionId = invoice.subscription as string | null;

        if (customerId && subscriptionId) {
          const subscription = await stripe.subscriptions.retrieve(subscriptionId);
          const isActive = subscription.status === 'active';

          await supabase
            .from('users')
            .update({
              subscription_status: subscription.status ?? 'inactive',
              subscription_tier: isActive ? 'premium' : 'free',
              subscription_ends_at: getUnixIso(subscription.current_period_end)
            })
            .eq('stripe_customer_id', customerId);
        }

        await logEvent(invoice.metadata?.userId);
        break;
      }
      default:
        await logEvent();
        break;
    }
  } catch (error) {
    console.error('Webhook handler error:', error);
    return new Response('Webhook handler failed', { status: 500 });
  }

  return new Response(JSON.stringify({ received: true }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
});
