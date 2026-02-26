import { loadStripe, Stripe } from '@stripe/stripe-js';
import { Capacitor } from '@capacitor/core';
import { supabase } from '../lib/supabase';
import { Analytics } from './analytics';

// ── Stripe.js (client-side redirect) ──────────────────────────────────────
let stripePromise: Promise<Stripe | null>;

const stripeKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
if (!stripeKey && import.meta.env.DEV) {
  console.warn('Missing VITE_STRIPE_PUBLISHABLE_KEY');
}

export const getStripe = () => {
  if (!stripePromise) {
    if (!stripeKey) return Promise.resolve(null);
    stripePromise = loadStripe(stripeKey);
  }
  return stripePromise;
};

// ── Helper: extract error message from FunctionsHttpError ──────────────────
async function extractFnError(fnError: { message?: string; context?: Response }): Promise<string> {
  const fallback = fnError.message || 'Request failed';
  try {
    if (fnError.context && typeof fnError.context.json === 'function') {
      const body = await fnError.context.json();
      return body?.detail || body?.error || body?.message || fallback;
    }
  } catch { /* response already consumed or not JSON */ }
  return fallback;
}

// ── Create Checkout Session ────────────────────────────────────────────────
export const createCheckoutSession = async (
  priceId: string,
  userId: string,
  userEmail: string
): Promise<{ sessionId: string; url?: string } | { error: string }> => {
  try {
    // Refresh session to ensure valid JWT
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || !sessionData.session) {
      console.error('No active session:', sessionError?.message);
      return { error: 'Please sign in again to continue' };
    }
    if (import.meta.env.DEV) console.log('Session valid, user:', sessionData.session.user.id);

    const { data, error: fnError } = await supabase.functions.invoke(
      'create-checkout-session',
      {
        headers: {
          Authorization: `Bearer ${sessionData.session.access_token}`,
        },
        body: {
          priceId,
          userId,
          userEmail,
          successUrl: `${window.location.origin}/settings?subscription=success`,
          cancelUrl: `${window.location.origin}/pricing?subscription=canceled`
        }
      }
    );

    if (fnError) {
      const msg = await extractFnError(fnError);
      throw new Error(msg);
    }

    if (!data || (!data.sessionId && !data.url)) {
      throw new Error('Invalid response from checkout service');
    }

    return data as { sessionId: string; url?: string };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to start checkout';
    if (import.meta.env.DEV) console.error('Checkout error:', message);
    return { error: message };
  }
};

// ── Redirect to Stripe Checkout ────────────────────────────────────────────
export const redirectToCheckout = async (
  priceId: string, userId: string, userEmail: string
) => {
  if (Capacitor.isNativePlatform()) {
    throw new Error('In-app purchase is not available. Subscribe at mypathwiz.com');
  }

  if (!priceId) {
    throw new Error('Stripe Price ID is not configured. Please check environment variables.');
  }

  Analytics.track('Checkout Started', {
    price_id: priceId,
    source: window.location.pathname,
  });

  const result = await createCheckoutSession(priceId, userId, userEmail);
  if ('error' in result) throw new Error(result.error);

  Analytics.setUserProperties({
    last_checkout_attempt: new Date().toISOString(),
  });

  // Prefer session.url (modern Stripe API) over redirectToCheckout (deprecated)
  if (result.url) {
    window.location.href = result.url;
    return;
  }

  // Fallback to legacy redirectToCheckout if url not returned
  const stripe = await getStripe();
  if (!stripe) {
    throw new Error('Stripe failed to load. Check your internet connection.');
  }

  const { error } = await stripe.redirectToCheckout({
    sessionId: result.sessionId
  });
  if (error) throw error;
};

// ── Billing Portal ─────────────────────────────────────────────────────────
export const createPortalSession = async (
  customerId: string
): Promise<string> => {
  const { data, error: fnError } = await supabase.functions.invoke(
    'create-portal-session',
    { body: { customerId } }
  );

  if (fnError) {
    const msg = await extractFnError(fnError);
    throw new Error(msg);
  }

  return data?.url;
};

export const openBillingPortal = async (customerId: string) => {
  if (Capacitor.isNativePlatform()) {
    throw new Error('Billing portal is not available in the app. Visit mypathwiz.com');
  }

  const url = await createPortalSession(customerId);
  window.location.href = url;
};
