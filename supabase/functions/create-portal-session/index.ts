import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import Stripe from 'https://esm.sh/stripe@11.1.0?target=deno';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.78.0';

const ALLOWED_ORIGINS = [
  'https://mypathwiz.com',
  'https://www.mypathwiz.com',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://localhost:5176',
  'http://localhost:5177',
];

function getCorsHeaders(req: Request) {
  const origin = req.headers.get('origin') ?? '';
  const allowedOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  const jsonHeaders = { ...corsHeaders, 'Content-Type': 'application/json' };

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { customerId } = await req.json();
    const stripeSecret = Deno.env.get('STRIPE_SECRET_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!customerId) {
      return new Response(JSON.stringify({ error: 'Missing customerId' }), {
        status: 400, headers: jsonHeaders
      });
    }

    if (!stripeSecret || !supabaseUrl || !supabaseServiceRoleKey) {
      return new Response(JSON.stringify({ error: 'Missing server configuration' }), {
        status: 500, headers: jsonHeaders
      });
    }

    // ── JWT verification ──────────────────────────────────────────────────
    const authHeader = req.headers.get('Authorization')?.replace('Bearer ', '');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized', detail: 'Missing Authorization header' }),
        { status: 401, headers: jsonHeaders }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: { persistSession: false }
    });

    const { data: callerData, error: callerError } = await supabase.auth.getUser(authHeader);
    if (callerError || !callerData?.user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized', detail: callerError?.message || 'Invalid or expired token' }),
        { status: 401, headers: jsonHeaders }
      );
    }

    // Verify caller owns this customer ID
    const { data: profile } = await supabase
      .from('users')
      .select('stripe_customer_id')
      .eq('id', callerData.user.id)
      .maybeSingle();

    if (profile?.stripe_customer_id !== customerId) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized', detail: 'Customer ID does not belong to you' }),
        { status: 403, headers: jsonHeaders }
      );
    }

    // ── Create portal session ─────────────────────────────────────────────
    const stripe = new Stripe(stripeSecret, { apiVersion: '2023-10-16' });
    const origin = req.headers.get('origin') ?? 'https://mypathwiz.com';

    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: origin + '/settings'
    });

    return new Response(JSON.stringify({ url: session.url }), {
      headers: jsonHeaders
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : JSON.stringify(error);
    console.error('[portal] CAUGHT ERROR:', message, error);
    return new Response(
      JSON.stringify({ error: 'Failed to create portal session', detail: message }),
      { status: 500, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
    );
  }
});
