import { loadStripe, Stripe } from '@stripe/stripe-js';

let stripePromise: Promise<Stripe | null>;

export const getStripe = () => {
  if (!stripePromise) {
    stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);
  }
  return stripePromise;
};

export const createCheckoutSession = async (
  priceId: string,
  userId: string,
  userEmail: string
): Promise<{ sessionId: string } | { error: string }> => {
  try {
    const response = await fetch(
      'https://eqejrzlsftwocbbvmqwr.supabase.co/functions/v1/create-checkout-session',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ priceId, userId, userEmail })
      }
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const raw = data?.detail ?? data?.error;
      const serverMessage =
        typeof raw === 'string' ? raw : typeof raw === 'object' && raw != null ? JSON.stringify(raw) : 'Failed to create checkout session';
      console.error('Checkout error:', serverMessage, data);
      throw new Error(serverMessage);
    }

    return data;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to start checkout';
    console.error('Checkout error:', message, error);
    return { error: message };
  }
};

export const redirectToCheckout = async (priceId: string, userId: string, userEmail: string) => {
  const stripe = await getStripe();
  if (!stripe) {
    throw new Error('Stripe failed to load');
  }

  const result = await createCheckoutSession(priceId, userId, userEmail);

  if ('error' in result) {
    throw new Error(result.error);
  }

  const { error } = await stripe.redirectToCheckout({ sessionId: result.sessionId });

  if (error) {
    throw error;
  }
};

export const createPortalSession = async (customerId: string): Promise<string> => {
  const response = await fetch(
    'https://eqejrzlsftwocbbvmqwr.supabase.co/functions/v1/create-portal-session',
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
    throw new Error('Failed to create portal session');
  }

  const { url } = await response.json();
  return url;
};
