import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import Stripe from 'https://esm.sh/stripe@11.1.0?target=deno';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.78.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { priceId, userId, userEmail, successUrl, cancelUrl } = await req.json();

    if (!priceId || !userId || !userEmail) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const stripeSecret = Deno.env.get('STRIPE_SECRET_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!stripeSecret || !supabaseUrl || !supabaseServiceRoleKey) {
      return new Response(JSON.stringify({ error: 'Missing server configuration' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const stripe = new Stripe(stripeSecret, { apiVersion: '2023-10-16' });
    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: { persistSession: false }
    });

    // Verify the caller's JWT to ensure they are who they claim to be
    const authHeader = req.headers.get('Authorization')?.replace('Bearer ', '');
    if (authHeader) {
      const { data: callerData, error: callerError } = await supabase.auth.getUser(authHeader);
      if (!callerError && callerData?.user && callerData.user.id !== userId) {
        return new Response(
          JSON.stringify({ error: 'Unauthorized', detail: 'Token does not match requested userId' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // public.users.id references auth.users(id) — ensure user exists in auth first
    const { data: authUser, error: authError } = await supabase.auth.admin.getUserById(userId);
    if (authError || !authUser?.user) {
      return new Response(
        JSON.stringify({
          error: 'User not found',
          detail:
            'Your account was not found in this project. Please sign out, sign in again, and try upgrading.'
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('stripe_customer_id')
      .eq('id', userId)
      .maybeSingle();

    if (profileError) {
      throw profileError;
    }

    if (!profile) {
      const { error: insertError } = await supabase
        .from('users')
        .upsert({ id: userId, email: userEmail }, { onConflict: 'id' });

      if (insertError) {
        throw insertError;
      }
    }

    let customerId = profile?.stripe_customer_id ?? null;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: userEmail,
        metadata: { userId }
      });
      customerId = customer.id;

      await supabase
        .from('users')
        .update({ stripe_customer_id: customerId })
        .eq('id', userId);
    }

    const origin = req.headers.get('origin') ?? 'http://localhost:5173';
    // Use URLs from the client if provided, otherwise fall back to origin-based defaults
    const resolvedSuccessUrl = successUrl || `${origin}/settings?subscription=success`;
    const resolvedCancelUrl = cancelUrl || `${origin}/pricing?subscription=canceled`;

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: resolvedSuccessUrl,
      cancel_url: resolvedCancelUrl,
      metadata: { userId }
    });

    // Return both sessionId (legacy) and url (modern Stripe redirect)
    return new Response(JSON.stringify({ sessionId: session.id, url: session.url }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  } catch (error: unknown) {
    const err = error as Record<string, unknown>;
    const message =
      error instanceof Error
        ? error.message
        : typeof err?.message === 'string'
          ? err.message
          : typeof err?.error_description === 'string'
            ? err.error_description
            : typeof err?.msg === 'string'
              ? err.msg
              : typeof error === 'string'
                ? error
                : JSON.stringify(error);
    console.error('Checkout session error:', error);
    return new Response(
      JSON.stringify({
        error: 'Failed to create checkout session',
        detail: message
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
