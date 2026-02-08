# Stripe Checkout Flow — Complete Debug Package for Claude

## PROBLEM STATEMENT

When a user tries to add a 6th school (free tier limit is 5), the app enters "limbo" — nothing happens. No modal appears, the school isn't added, and there's no redirect to Stripe checkout. The app is stuck.

---

## BUGS FOUND

### BUG #1 (CRITICAL) — UpgradeModal crashes on 2 of 3 pages

The `UpgradeModal` component **requires** a `feature` prop (line 10 of UpgradeModal.tsx). When `feature` is `undefined`, the component crashes on line 51: `FEATURE_MESSAGES[undefined]` returns `undefined`, then `message.title` throws `"Cannot read property 'title' of undefined"`.

**Two pages are missing this required prop:**

- `src/pages/DashboardPage.jsx` lines 336-339:
```jsx
<UpgradeModal
  isOpen={showUpgrade}
  onClose={() => setShowUpgrade(false)}
/>
// MISSING: feature="schools"
// MISSING: currentCount={applications.length}
// MISSING: limit from useFeatureGate
```

- `src/pages/SchoolSearchPage.jsx` lines 241-244:
```jsx
<UpgradeModal
  isOpen={showUpgrade}
  onClose={() => setShowUpgrade(false)}
/>
// MISSING: feature="schools"
// MISSING: currentCount={applicationCount}
// MISSING: limit from useFeatureGate
```

**Only ResultsPage.jsx (lines 712-718) has it correct:**
```jsx
<UpgradeModal
  isOpen={showUpgrade}
  onClose={() => setShowUpgrade(false)}
  feature="schools"
  currentCount={applications.length}
  limit={limits.schools}
/>
```

**What happens:** User clicks "Add School" → `checkSchoolLimit(5)` returns `{allowed: false}` → `setShowUpgrade(true)` → function returns early (school NOT added) → UpgradeModal tries to render → CRASHES → user sees nothing. "Limbo."

### BUG #2 (POTENTIAL) — Stripe checkout errors swallowed silently

In `stripeService.ts`, `createCheckoutSession` (lines 62-66) catches ALL errors and returns `{error: message}` instead of throwing. Then `redirectToCheckout` (line 78) re-throws, but `UpgradeModal.handleUpgrade` (line 72) catches that and calls `setError(message)`. If the modal already crashed due to Bug #1, the error is never shown.

Even if the modal renders correctly (ResultsPage), if the Supabase Edge Function is unreachable, STRIPE_SECRET_KEY is missing, JWT is expired, or browser has resource exhaustion — the only feedback is a small red error text inside the modal.

### BUG #3 (PREVIOUS SESSION) — Browser resource exhaustion

The ResultsPage fires 70+ simultaneous `program_roi` queries, causing `ERR_INSUFFICIENT_RESOURCES`. This blocks ALL network requests including the Stripe checkout call.

---

## COMPLETE ARCHITECTURE

```
User clicks "Add School" (6th school)
        │
        ▼
Page handler (DashboardPage / ResultsPage / SchoolSearchPage)
        │  checkSchoolLimit(applicationCount) → {allowed: false}
        │  setShowUpgrade(true), return early
        ▼
<UpgradeModal feature="schools" />    ← BUG: missing feature prop on 2 pages
        │  User clicks "Annual" or "Monthly" button
        │  handleUpgrade('annual') called
        ▼
redirectToCheckout(priceId, userId, userEmail)   [stripeService.ts]
        │  Validates priceId is not empty
        │  Calls createCheckoutSession(...)
        ▼
supabase.functions.invoke('create-checkout-session', {body})   [stripeService.ts]
        │  Sends POST to Supabase Edge Function with JWT
        ▼
create-checkout-session Edge Function   [supabase/functions/]
        │  1. Validates JWT
        │  2. Finds/creates Stripe customer
        │  3. stripe.checkout.sessions.create({mode: 'subscription'})
        │  4. Returns {sessionId, url}
        ▼
window.location.href = url   [stripeService.ts line 82]
        │  Browser redirects to Stripe-hosted checkout page
        ▼
User completes payment on Stripe
        │
        ├── Success → /settings?subscription=success
        └── Cancel  → /pricing?subscription=canceled

Stripe sends webhook → stripe-webhook Edge Function
        │  Updates users table: subscription_tier='premium', status='active'
        ▼
useSubscription() hook picks up realtime DB change → UI updates
```

---

## ALL RELEVANT FILES (FULL CONTENTS)

### FILE 1: `src/components/UpgradeModal.tsx` (193 lines)

```tsx
import React from 'react';
import { X, Check, Sparkles } from 'lucide-react';
import { PRICING } from '../config/pricing';
import { redirectToCheckout } from '../services/stripeService';
import { useAuth } from '../contexts/AuthContext';

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  feature: 'schools' | 'scholarships' | 'essays' | 'comparison' | 'aiCoaching';
  currentCount?: number;
  limit?: number;
}

const FEATURE_MESSAGES = {
  schools: {
    title: "You've reached your school limit",
    description: 'Upgrade to add unlimited schools to your list'
  },
  scholarships: {
    title: 'Unlock more scholarships',
    description: 'Get access to our full scholarship database'
  },
  essays: {
    title: 'Get AI essay feedback',
    description: 'Let our AI help perfect your college essays'
  },
  comparison: {
    title: 'Compare schools side-by-side',
    description: 'Make better decisions with detailed comparisons'
  },
  aiCoaching: {
    title: 'Unlock personalized AI coaching',
    description: 'Get guidance tailored to your goals'
  }
};

export const UpgradeModal: React.FC<UpgradeModalProps> = ({
  isOpen,
  onClose,
  feature,
  currentCount,
  limit
}) => {
  const { user } = useAuth();
  const [loading, setLoading] = React.useState<'monthly' | 'annual' | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  if (!isOpen) return null;

  const message = FEATURE_MESSAGES[feature]; // BUG: crashes if feature is undefined
  const monthlyPlan = PRICING.premium_monthly;
  const annualPlan = PRICING.premium_annual;

  const handleUpgrade = async (plan: 'monthly' | 'annual') => {
    if (!user?.id || !user?.email) {
      setError('Please sign in to upgrade');
      return;
    }

    setLoading(plan);
    setError(null);

    try {
      const priceId = plan === 'monthly'
        ? monthlyPlan.stripePriceId
        : annualPlan.stripePriceId;

      await redirectToCheckout(priceId, user.id, user.email);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to start checkout. Please try again.';
      setError(message);
      setLoading(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-white/10">
        <button onClick={onClose} className="absolute top-4 right-4 text-white/60 hover:text-white">
          <X size={20} />
        </button>
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 mb-4">
            <Sparkles className="text-white" size={24} />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">{message.title}</h2>
          <p className="text-white/60">{message.description}</p>
          {currentCount !== undefined && limit !== undefined && (
            <p className="text-sm text-white/40 mt-2">
              Using {currentCount} of {limit} available
            </p>
          )}
        </div>
        <div className="space-y-3 mb-6">
          <button onClick={() => handleUpgrade('annual')} disabled={loading !== null}
            className="w-full p-4 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 transition-all disabled:opacity-50">
            <div className="flex justify-between items-center">
              <div className="text-left">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-white">Annual</span>
                  <span className="text-xs px-2 py-0.5 bg-white/20 rounded-full text-white">Save ${annualPlan.savings}</span>
                </div>
                <span className="text-white/80 text-sm">${(annualPlan.price / 12).toFixed(2)}/mo</span>
              </div>
              <div className="text-right">
                <div className="flex items-center gap-2 justify-end">
                  <span className="text-xl font-bold text-white">${annualPlan.price}</span>
                  <span className="text-white/60 text-sm">/year</span>
                  <span className="line-through text-white/40 text-sm">${annualPlan.regularPrice}/yr</span>
                </div>
              </div>
            </div>
            {loading === 'annual' && (
              <div className="mt-2 text-white/80 text-sm">Redirecting to checkout...</div>
            )}
          </button>
          <button onClick={() => handleUpgrade('monthly')} disabled={loading !== null}
            className="w-full p-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-all disabled:opacity-50">
            <div className="flex justify-between items-center">
              <div className="text-left"><span className="font-semibold text-white">Monthly</span></div>
              <div className="text-right">
                <span className="text-xl font-bold text-white">${monthlyPlan.price}</span>
                <span className="text-white/60 text-sm">/month</span>
              </div>
            </div>
            {loading === 'monthly' && (
              <div className="mt-2 text-white/80 text-sm">Redirecting to checkout...</div>
            )}
          </button>
        </div>
        {error && <p className="text-red-400 text-sm text-center mb-4">{error}</p>}
        <div className="text-center text-sm text-yellow-400 font-medium">
          🔥 Early adopter pricing — only for our first 100 students
        </div>
        <div className="border-t border-white/10 pt-4">
          <p className="text-white/60 text-sm mb-3">Premium includes:</p>
          <ul className="space-y-2">
            {monthlyPlan.features.slice(0, 4).map((feature, i) => (
              <li key={i} className="flex items-center gap-2 text-sm text-white/80">
                <Check size={16} className="text-green-400 shrink-0" />{feature}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
```

### FILE 2: `src/services/stripeService.ts` (119 lines)

```ts
import { loadStripe, Stripe } from '@stripe/stripe-js';
import { supabase } from '../lib/supabase';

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

export const createCheckoutSession = async (
  priceId: string,
  userId: string,
  userEmail: string
): Promise<{ sessionId: string; url?: string } | { error: string }> => {
  try {
    const { data, error: fnError } = await supabase.functions.invoke(
      'create-checkout-session',
      {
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

export const redirectToCheckout = async (
  priceId: string, userId: string, userEmail: string
) => {
  if (!priceId) {
    throw new Error('Stripe Price ID is not configured. Please check environment variables.');
  }

  const result = await createCheckoutSession(priceId, userId, userEmail);
  if ('error' in result) throw new Error(result.error);

  if (result.url) {
    window.location.href = result.url;
    return;
  }

  const stripe = await getStripe();
  if (!stripe) {
    throw new Error('Stripe failed to load. Check your internet connection.');
  }

  const { error } = await stripe.redirectToCheckout({
    sessionId: result.sessionId
  });
  if (error) throw error;
};

export const createPortalSession = async (customerId: string): Promise<string> => {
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
  const url = await createPortalSession(customerId);
  window.location.href = url;
};
```

### FILE 3: `src/config/pricing.ts` (68 lines)

```ts
export const PRICING = {
  free: {
    id: 'free',
    name: 'Free',
    price: 0,
    period: null,
    limits: {
      schools: 5,
      scholarships: 5,
      essays: 'view-only' as const,
      comparison: false,
      aiCoaching: 'templates-only' as const
    },
    features: [
      'Up to 5 schools in your list',
      'View 5 scholarship matches',
      'Browse essay prompts',
      'Basic college search'
    ]
  },
  premium_monthly: {
    id: 'premium_monthly',
    name: 'Premium Monthly',
    price: 8.99,
    period: 'month',
    stripePriceId: import.meta.env.VITE_STRIPE_PRICE_MONTHLY,
    limits: {
      schools: Infinity,
      scholarships: Infinity,
      essays: 'full-ai-feedback' as const,
      comparison: true,
      aiCoaching: 'full' as const
    },
    features: [
      'Unlimited schools',
      'Full scholarship database',
      'AI essay feedback & suggestions',
      'Side-by-side school comparison',
      'Personalized AI coaching',
      'Priority support'
    ]
  },
  premium_annual: {
    id: 'premium_annual',
    name: 'Premium Annual',
    price: 89.99,
    period: 'year',
    stripePriceId: import.meta.env.VITE_STRIPE_PRICE_ANNUAL,
    savings: 17.89,
    earlyAdopterLimit: 100,
    regularPrice: 144,
    limits: {
      schools: Infinity,
      scholarships: Infinity,
      essays: 'full-ai-feedback' as const,
      comparison: true,
      aiCoaching: 'full' as const
    },
    features: [
      'Everything in Premium Monthly',
      'Save $17.89/year — Early Adopter Price (first 100 students only)'
    ]
  }
} as const;

export type TierType = 'free' | 'premium';
export type PlanId = keyof typeof PRICING;
```

### FILE 4: `src/hooks/useSubscription.ts` (117 lines)

```ts
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { PRICING, TierType } from '../config/pricing';

interface SubscriptionState {
  tier: TierType;
  status: 'active' | 'canceled' | 'past_due' | 'inactive';
  stripeCustomerId: string | null;
  subscriptionId: string | null;
  endsAt: Date | null;
  isLoading: boolean;
  error: string | null;
}

export function useSubscription() {
  const { user } = useAuth();
  const [state, setState] = useState<SubscriptionState>({
    tier: 'free',
    status: 'inactive',
    stripeCustomerId: null,
    subscriptionId: null,
    endsAt: null,
    isLoading: true,
    error: null
  });

  const fetchSubscription = useCallback(async () => {
    if (!user?.id) {
      setState(prev => ({ ...prev, isLoading: false }));
      return;
    }

    try {
      const { data, error } = await supabase
        .from('users')
        .select('subscription_tier, subscription_status, stripe_customer_id, subscription_id, subscription_ends_at')
        .eq('id', user.id)
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        setState({
          tier: 'free',
          status: 'inactive',
          stripeCustomerId: null,
          subscriptionId: null,
          endsAt: null,
          isLoading: false,
          error: null
        });
        return;
      }

      const isPremium = data?.subscription_tier === 'premium' &&
                        data?.subscription_status === 'active';

      setState({
        tier: isPremium ? 'premium' : 'free',
        status: data?.subscription_status || 'inactive',
        stripeCustomerId: data?.stripe_customer_id || null,
        subscriptionId: data?.subscription_id || null,
        endsAt: data?.subscription_ends_at ? new Date(data.subscription_ends_at) : null,
        isLoading: false,
        error: null
      });
    } catch (error) {
      console.error('Failed to fetch subscription:', error);
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: 'Failed to load subscription'
      }));
    }
  }, [user?.id]);

  useEffect(() => {
    fetchSubscription();
  }, [fetchSubscription]);

  useEffect(() => {
    if (!user?.id) return;

    const subscription = supabase
      .channel('subscription-changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'users',
          filter: `id=eq.${user.id}`
        },
        () => {
          fetchSubscription();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [user?.id, fetchSubscription]);

  const limits = PRICING[state.tier === 'premium' ? 'premium_monthly' : 'free'].limits;

  return {
    ...state,
    limits,
    isPremium: state.tier === 'premium',
    isPastDue: state.status === 'past_due',
    refresh: fetchSubscription
  };
}
```

### FILE 5: `src/hooks/useFeatureGate.ts` (73 lines)

```ts
import { useCallback } from 'react';
import { useSubscription } from './useSubscription';

type GatedFeature = 'schools' | 'scholarships' | 'essays' | 'comparison' | 'aiCoaching';

interface GateResult {
  allowed: boolean;
  reason?: string;
  limit?: number;
  current?: number;
}

export function useFeatureGate() {
  const { limits, isPremium, tier } = useSubscription();

  const checkSchoolLimit = useCallback((currentCount: number): GateResult => {
    if (isPremium) return { allowed: true };

    const allowed = currentCount < limits.schools;
    return {
      allowed,
      reason: allowed ? undefined : `Free plan limited to ${limits.schools} schools`,
      limit: limits.schools,
      current: currentCount
    };
  }, [isPremium, limits.schools]);

  const checkScholarshipLimit = useCallback((currentCount: number): GateResult => {
    if (isPremium) return { allowed: true };

    const allowed = currentCount < limits.scholarships;
    return {
      allowed,
      reason: allowed ? undefined : `Free plan shows ${limits.scholarships} scholarships`,
      limit: limits.scholarships,
      current: currentCount
    };
  }, [isPremium, limits.scholarships]);

  const canAccessFeature = useCallback((feature: GatedFeature): GateResult => {
    if (isPremium) return { allowed: true };

    switch (feature) {
      case 'essays':
        return { allowed: false, reason: 'AI essay feedback requires Premium' };
      case 'comparison':
        return { allowed: false, reason: 'School comparison requires Premium' };
      case 'aiCoaching':
        return { allowed: false, reason: 'Full AI coaching requires Premium' };
      default:
        return { allowed: true };
    }
  }, [isPremium]);

  return {
    tier,
    isPremium,
    limits,
    checkSchoolLimit,
    checkScholarshipLimit,
    canAccessFeature
  };
}
```

### FILE 6: `supabase/functions/create-checkout-session/index.ts` (157 lines)

```ts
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
    console.log('[checkout] Step 1: Parsing request body');
    const { priceId, userId, userEmail, successUrl, cancelUrl } = await req.json();

    if (!priceId || !userId || !userEmail) {
      console.log('[checkout] Missing fields', { priceId: !!priceId, userId: !!userId, userEmail: !!userEmail });
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        status: 400, headers: jsonHeaders
      });
    }

    console.log('[checkout] Step 2: Checking env vars');
    const stripeSecret = Deno.env.get('STRIPE_SECRET_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!stripeSecret || !supabaseUrl || !supabaseServiceRoleKey) {
      console.error('[checkout] Missing config', { s: !!stripeSecret, u: !!supabaseUrl, r: !!supabaseServiceRoleKey });
      return new Response(JSON.stringify({ error: 'Missing server configuration' }), {
        status: 500, headers: jsonHeaders
      });
    }

    console.log('[checkout] Step 3: Init clients');
    const stripe = new Stripe(stripeSecret, { apiVersion: '2023-10-16' });
    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: { persistSession: false }
    });

    console.log('[checkout] Step 4: JWT verification');
    const authHeader = req.headers.get('Authorization')?.replace('Bearer ', '');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized', detail: 'Missing Authorization header' }),
        { status: 401, headers: jsonHeaders }
      );
    }

    console.log('[checkout] Step 4a: getUser, token len:', authHeader.length);
    const { data: callerData, error: callerError } = await supabase.auth.getUser(authHeader);
    if (callerError || !callerData?.user) {
      console.error('[checkout] JWT failed:', callerError?.message);
      return new Response(
        JSON.stringify({ error: 'Unauthorized', detail: callerError?.message || 'Invalid or expired token' }),
        { status: 401, headers: jsonHeaders }
      );
    }
    console.log('[checkout] Step 4b: Verified user:', callerData.user.id);

    if (callerData.user.id !== userId) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized', detail: 'Token does not match requested userId' }),
        { status: 403, headers: jsonHeaders }
      );
    }

    console.log('[checkout] Step 5: Lookup profile');
    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('stripe_customer_id')
      .eq('id', userId)
      .maybeSingle();

    if (profileError) {
      console.error('[checkout] Profile error:', profileError.message);
      throw profileError;
    }

    if (!profile) {
      console.log('[checkout] Step 5a: Upserting user');
      const { error: insertError } = await supabase
        .from('users')
        .upsert({ id: userId, email: userEmail }, { onConflict: 'id' });
      if (insertError) {
        console.error('[checkout] Upsert error:', insertError.message);
        throw insertError;
      }
    }

    let customerId = profile?.stripe_customer_id ?? null;
    if (!customerId) {
      console.log('[checkout] Step 6: Creating Stripe customer');
      const customer = await stripe.customers.create({
        email: userEmail,
        metadata: { userId }
      });
      customerId = customer.id;
      console.log('[checkout] Step 6a: Created:', customerId);
      await supabase.from('users').update({ stripe_customer_id: customerId }).eq('id', userId);
    } else {
      console.log('[checkout] Step 6: Existing customer:', customerId);
    }

    console.log('[checkout] Step 7: Creating checkout session, price:', priceId);
    const origin = req.headers.get('origin') ?? 'https://mypathwiz.com';
    const resolvedSuccessUrl = successUrl || origin + '/settings?subscription=success';
    const resolvedCancelUrl = cancelUrl || origin + '/pricing?subscription=canceled';

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: resolvedSuccessUrl,
      cancel_url: resolvedCancelUrl,
      metadata: { userId }
    });

    console.log('[checkout] Step 8: SUCCESS session:', session.id);
    return new Response(JSON.stringify({ sessionId: session.id, url: session.url }), {
      headers: jsonHeaders
    });
  } catch (error: unknown) {
    const err = error as Record<string, unknown>;
    const message =
      error instanceof Error ? error.message
      : typeof err?.message === 'string' ? err.message
      : typeof error === 'string' ? error
      : JSON.stringify(error);
    console.error('[checkout] CAUGHT ERROR:', message, error);
    return new Response(
      JSON.stringify({ error: 'Failed to create checkout session', detail: message }),
      { status: 500, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
    );
  }
});
```

### FILE 7: `supabase/functions/stripe-webhook/index.ts` (185 lines)

```ts
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import Stripe from 'https://esm.sh/stripe@11.1.0?target=deno';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.78.0';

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
```

### FILE 8: `supabase/functions/create-portal-session/index.ts` (106 lines)

```ts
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
```

### FILE 9: `src/pages/PricingPage.tsx` (174 lines)

```tsx
import React from 'react';
import { Check, Sparkles } from 'lucide-react';
import { PRICING } from '../config/pricing';
import { redirectToCheckout } from '../services/stripeService';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../hooks/useSubscription';

const FAQS = [
  { question: 'Can I cancel anytime?', answer: 'Yes. You can cancel in the billing portal and keep access through your paid period.' },
  { question: 'Do you offer refunds?', answer: 'We offer a 7-day money-back guarantee if you are not satisfied.' },
  { question: 'Is the annual plan discounted?', answer: 'Yes. The annual plan saves you $36 per year compared to monthly.' }
];

const PricingPage: React.FC = () => {
  const { user } = useAuth();
  const { tier, isPremium } = useSubscription();
  const [loading, setLoading] = React.useState<'monthly' | 'annual' | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const handleCheckout = async (plan: 'monthly' | 'annual') => {
    if (!user?.id || !user?.email) {
      setError('Please sign in to upgrade');
      return;
    }

    setLoading(plan);
    setError(null);

    try {
      const priceId = plan === 'monthly'
        ? PRICING.premium_monthly.stripePriceId
        : PRICING.premium_annual.stripePriceId;

      if (!priceId) {
        setError('Payment is not configured yet. Please try again later.');
        setLoading(null);
        return;
      }

      await redirectToCheckout(priceId, user.id, user.email);
    } catch (err) {
      setError('Failed to start checkout. Please try again.');
      setLoading(null);
    }
  };

  // ... renders 3-column pricing grid with Free / Monthly / Annual plans
  // Monthly and Annual buttons call handleCheckout('monthly') / handleCheckout('annual')
};

export default PricingPage;
```

### FILE 10: `src/pages/SettingsPage.jsx` (handles post-checkout redirect, lines 25-50)

```jsx
// Handle Stripe success/cancel redirect
useEffect(() => {
  const subStatus = searchParams.get('subscription');
  if (subStatus === 'success') {
    alert('Welcome to Premium! Your subscription is active.');
    searchParams.delete('subscription');
    setSearchParams(searchParams);
  }
  if (subStatus === 'canceled') {
    searchParams.delete('subscription');
    setSearchParams(searchParams);
  }
}, [searchParams, setSearchParams]);

const handleManageBilling = async () => {
  if (!stripeCustomerId) return;
  setPortalLoading(true);
  try {
    await openBillingPortal(stripeCustomerId);
  } catch (err) {
    console.error('Portal error:', err);
    alert('Failed to open billing portal');
  } finally {
    setPortalLoading(false);
  }
};
```

### FILE 11: `src/pages/DashboardPage.jsx` (BUGGY — relevant excerpts)

```jsx
// Line 8-9: imports
import { useFeatureGate } from '../hooks/useFeatureGate';
import { UpgradeModal } from '../components/UpgradeModal';

// Line 31: hook
const { checkSchoolLimit } = useFeatureGate();

// Line 40: state
const [showUpgrade, setShowUpgrade] = useState(false);

// Lines 49-56: gate check
const handleAddSchool = async (school) => {
  try {
    const gate = checkSchoolLimit(applications.length);
    if (!gate.allowed) {
      setShowUpgrade(true);
      return;
    }
    // ... adds school
  }
};

// Lines 336-339: BUGGY MODAL — MISSING feature PROP
<UpgradeModal
  isOpen={showUpgrade}
  onClose={() => setShowUpgrade(false)}
/>
// Should be:
// <UpgradeModal
//   isOpen={showUpgrade}
//   onClose={() => setShowUpgrade(false)}
//   feature="schools"
//   currentCount={applications.length}
//   limit={5}
// />
```

### FILE 12: `src/pages/SchoolSearchPage.jsx` (BUGGY — relevant excerpts)

```jsx
// Line 8-9: imports
import { useFeatureGate } from '../hooks/useFeatureGate';
import { UpgradeModal } from '../components/UpgradeModal';

// Line 20: hook
const { checkSchoolLimit } = useFeatureGate();

// Line 32: state
const [showUpgrade, setShowUpgrade] = useState(false);

// Lines 133-138: gate check
const gate = checkSchoolLimit(applicationCount);
if (!gate.allowed) {
  setShowUpgrade(true);
  return;
}

// Lines 241-244: BUGGY MODAL — MISSING feature PROP
<UpgradeModal
  isOpen={showUpgrade}
  onClose={() => setShowUpgrade(false)}
/>
// Should be:
// <UpgradeModal
//   isOpen={showUpgrade}
//   onClose={() => setShowUpgrade(false)}
//   feature="schools"
//   currentCount={applicationCount}
//   limit={5}
// />
```

### FILE 13: Database Migrations

**`supabase/migrations/20260129000100_add_subscriptions.sql`:**
```sql
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS subscription_tier TEXT DEFAULT 'free';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS subscription_id TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS subscription_status TEXT DEFAULT 'inactive';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS subscription_ends_at TIMESTAMPTZ;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS subscription_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  event_type TEXT NOT NULL,
  stripe_event_id TEXT UNIQUE,
  data JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_users_stripe_customer ON public.users(stripe_customer_id);
CREATE INDEX IF NOT EXISTS idx_subscription_events_user ON subscription_events(user_id);
```

**`supabase/migrations/20260129000200_protect_subscription_columns.sql`:**
```sql
CREATE OR REPLACE FUNCTION protect_subscription_columns()
RETURNS TRIGGER AS $$
BEGIN
  IF current_setting('role', true) = 'service_role' THEN
    RETURN NEW;
  END IF;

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

DROP TRIGGER IF EXISTS protect_subscription_cols ON public.users;
CREATE TRIGGER protect_subscription_cols
  BEFORE UPDATE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION protect_subscription_columns();

ALTER TABLE subscription_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "service_role_insert_events" ON subscription_events;
CREATE POLICY "service_role_insert_events" ON subscription_events
  FOR INSERT WITH CHECK (false);

DROP POLICY IF EXISTS "users_read_own_events" ON subscription_events;
CREATE POLICY "users_read_own_events" ON subscription_events
  FOR SELECT USING (auth.uid() = user_id);
```

---

## ENVIRONMENT VARIABLES STATUS

### Client-side (.env.local) — ALL SET:
| Variable | Status | Value |
|---|---|---|
| `VITE_SUPABASE_URL` | SET | `https://eqejrzlsftwocbbvmqwr.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | SET | (JWT token) |
| `VITE_STRIPE_PUBLISHABLE_KEY` | SET | `pk_live_51Sv22s...` (LIVE key) |
| `VITE_STRIPE_PRICE_MONTHLY` | SET | `price_1Sxy4pAUh2nwBB0GwScI7sZJ` |
| `VITE_STRIPE_PRICE_ANNUAL` | SET | `price_1Sxy4oAUh2nwBB0G12OGZMWE` |

### Server-side (Supabase secrets) — MUST VERIFY:
Run: `npx supabase secrets list`

Needed:
- `STRIPE_SECRET_KEY` — must be set manually
- `STRIPE_WEBHOOK_SECRET` — must be set manually
- `SUPABASE_URL` — auto-set by Supabase
- `SUPABASE_SERVICE_ROLE_KEY` — auto-set by Supabase

---

## THINGS THAT MUST BE VERIFIED MANUALLY

| # | Check | How | What you're looking for |
|---|---|---|---|
| 1 | Edge functions deployed? | `npx supabase functions list` | create-checkout-session, stripe-webhook, create-portal-session listed |
| 2 | Supabase secrets set? | `npx supabase secrets list` | STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET present |
| 3 | DB migration applied? | Run SQL in Supabase Dashboard | `SELECT column_name FROM information_schema.columns WHERE table_name='users' AND column_name IN ('subscription_tier','subscription_status','stripe_customer_id','subscription_id','subscription_ends_at');` — should return 5 rows |
| 4 | Stripe webhook configured? | Stripe Dashboard → Webhooks | URL: `https://eqejrzlsftwocbbvmqwr.supabase.co/functions/v1/stripe-webhook`, events: checkout.session.completed, customer.subscription.updated, customer.subscription.deleted, invoice.payment_failed, invoice.paid |
| 5 | Edge function logs? | Supabase Dashboard → Edge Functions → create-checkout-session → Logs | Check for errors when the button is clicked |

---

## FIXES NEEDED (priority order)

### Fix 1: Add missing `feature` prop to UpgradeModal (CRITICAL)

**`src/pages/DashboardPage.jsx` line 336** — change:
```jsx
<UpgradeModal
  isOpen={showUpgrade}
  onClose={() => setShowUpgrade(false)}
/>
```
to:
```jsx
<UpgradeModal
  isOpen={showUpgrade}
  onClose={() => setShowUpgrade(false)}
  feature="schools"
  currentCount={applications.length}
  limit={5}
/>
```

**`src/pages/SchoolSearchPage.jsx` line 241** — change:
```jsx
<UpgradeModal
  isOpen={showUpgrade}
  onClose={() => setShowUpgrade(false)}
/>
```
to:
```jsx
<UpgradeModal
  isOpen={showUpgrade}
  onClose={() => setShowUpgrade(false)}
  feature="schools"
  currentCount={applicationCount}
  limit={5}
/>
```

### Fix 2: Verify infrastructure (see manual checks above)

### Fix 3: Address browser resource exhaustion from ResultsPage `program_roi` queries

---

## REDIRECT URLS

| Event | Redirect URL |
|---|---|
| Checkout success | `{origin}/settings?subscription=success` |
| Checkout cancel | `{origin}/pricing?subscription=canceled` |
| Portal return | `{origin}/settings` |

## CORS WHITELIST (Edge Functions)

All 3 edge functions allow: `https://mypathwiz.com`, `https://www.mypathwiz.com`, `http://localhost:5173` through `5177`
