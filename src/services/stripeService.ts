import { loadStripe, Stripe } from '@stripe/stripe-js';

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

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

export const createCheckoutSession = async (
  priceId: string,
  userId: string,
  userEmail: string
): Promise<{ sessionId: string; url?: string } | { error: string }> => {
  try {
    if (!SUPABASE_URL) {
      throw new Error('Missing VITE_SUPABASE_URL env variable');
    }

    const response = await fetch(
      `${SUPABASE_URL}/functions/v1/create-checkout-session`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          priceId,
          userId,
          userEmail,
          successUrl: `${window.location.origin}/settings?subscription=success`,
          cancelUrl: `${window.location.origin}/pricing?subscription=canceled`
        })
      }
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const raw = data?.detail ?? data?.error;
      const serverMessage =
        typeof raw === 'string' ? raw
        : typeof raw === 'object' && raw != null ? JSON.stringify(raw)
        : 'Failed to create checkout session';
      throw new Error(serverMessage);
    }

    return data;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to start checkout';
    console.error('Checkout error:', message);
    return { error: message };
  }
};

export const redirectToCheckout = async (
  priceId: string, userId: string, userEmail: string
) => {
  const stripe = await getStripe();
  if (!stripe) {
    throw new Error('Stripe failed to load. Check your internet connection.');
  }

  const result = await createCheckoutSession(priceId, userId, userEmail);
  if ('error' in result) throw new Error(result.error);

  if (result.url) {
    window.location.href = result.url;
    return;
  }

  const { error } = await stripe.redirectToCheckout({
    sessionId: result.sessionId
  });
  if (error) throw error;
};

export const createPortalSession = async (
  customerId: string
): Promise<string> => {
  if (!SUPABASE_URL) throw new Error('Missing VITE_SUPABASE_URL');

  const response = await fetch(
    `${SUPABASE_URL}/functions/v1/create-portal-session`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ customerId })
    }
  );

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to create portal session');
  }

  const { url } = await response.json();
  return url;
};

export const openBillingPortal = async (customerId: string) => {
  const url = await createPortalSession(customerId);
  window.location.href = url;
};
