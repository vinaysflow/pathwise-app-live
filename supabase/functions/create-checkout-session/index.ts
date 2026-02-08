import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import Stripe from 'https://esm.sh/stripe@13.10.0?target=deno';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.78.0';

const ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5177',
  'https://mypathwiz.com',
  'https://www.mypathwiz.com',
  'https://pathwise-app.netlify.app',
];

function getCorsHeaders(req: Request) {
  const origin = req.headers.get('origin') || '';
  const isAllowed = ALLOWED_ORIGINS.includes(origin) || origin.match(/^http:\/\/localhost:\d+$/);
  const allowedOrigin = isAllowed ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);

  // Handle CORS preflight — this MUST return 200, not 401
  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: 200, headers: corsHeaders });
  }

  try {
    console.log('Step 1: Request received');

    // Manual JWT verification (since we deployed with --no-verify-jwt)
    const authHeader = req.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.error('Step 1.5: No Authorization header');
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify the JWT by creating a Supabase client with it
    const token = authHeader.replace('Bearer ', '');
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    });

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      console.error('Step 1.5: Invalid JWT:', authError?.message);
      return new Response(
        JSON.stringify({ error: 'Invalid or expired token. Please sign in again.' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    console.log('Step 2: Authenticated user:', user.id);

    // Parse request body
    const { priceId, userId, userEmail, successUrl, cancelUrl } = await req.json();
    console.log('Step 3: Request body parsed', { priceId, userId: userId?.slice(0, 8), userEmail: userEmail?.slice(0, 5) });

    if (!priceId) {
      return new Response(
        JSON.stringify({ error: 'Missing required field: priceId' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Harden: bind identity to the verified JWT
    if (userId && userId !== user.id) {
      return new Response(
        JSON.stringify({ error: 'Token does not match requested userId' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    const effectiveUserId = user.id;
    const effectiveUserEmail = user.email || userEmail;
    if (!effectiveUserEmail) {
      return new Response(
        JSON.stringify({ error: 'Missing required field: userEmail' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Initialize Stripe
    const stripeKey = Deno.env.get('STRIPE_SECRET_KEY');
    if (!stripeKey) {
      console.error('Step 4: STRIPE_SECRET_KEY not set');
      return new Response(
        JSON.stringify({ error: 'Payment system not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const stripe = new Stripe(stripeKey, {
      apiVersion: '2023-10-16',
      httpClient: Stripe.createFetchHttpClient(),
    });
    console.log('Step 4: Stripe initialized');

    // Find or create customer
    let customerId: string;
    const existingCustomers = await stripe.customers.list({
      email: effectiveUserEmail,
      limit: 1,
    });
    console.log('Step 5: Customer lookup done, found:', existingCustomers.data.length);

    if (existingCustomers.data.length > 0) {
      customerId = existingCustomers.data[0].id;
      console.log('Step 6: Using existing customer:', customerId);
    } else {
      const customer = await stripe.customers.create({
        email: effectiveUserEmail,
        metadata: { supabase_user_id: effectiveUserId },
      });
      customerId = customer.id;
      console.log('Step 6: Created new customer:', customerId);
    }

    // Create checkout session
    const origin = req.headers.get('origin') || 'https://mypathwiz.com';
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: successUrl || `${origin}/settings?subscription=success`,
      cancel_url: cancelUrl || `${origin}/pricing?subscription=canceled`,
      allow_promotion_codes: true,
      billing_address_collection: 'auto',
      metadata: { supabase_user_id: effectiveUserId },
      subscription_data: { metadata: { supabase_user_id: effectiveUserId } },
    });
    console.log('Step 7: Checkout session created:', session.id);

    return new Response(
      JSON.stringify({ sessionId: session.id, url: session.url }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Edge function error:', error.message, error.stack);
    return new Response(
      JSON.stringify({ error: error.message || 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
