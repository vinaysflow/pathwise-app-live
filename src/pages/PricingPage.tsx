import React from 'react';
import { Check, Sparkles } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { PRICING } from '../config/pricing';
import { redirectToCheckout } from '../services/stripeService';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../hooks/useSubscription';
import { Analytics } from '../services/analytics';

const FAQS = [
  {
    question: 'Can I cancel anytime?',
    answer: 'Yes. You can cancel in the billing portal and keep access through your paid period.'
  },
  {
    question: 'Do you offer refunds?',
    answer: 'We offer a 7-day money-back guarantee if you are not satisfied.'
  },
  {
    question: 'Is the annual plan discounted?',
    answer: 'Yes. During early access for the first 500 users, annual pricing is $50/year and monthly is $5/month.'
  }
];

const PricingPage: React.FC = () => {
  const { user } = useAuth();
  const { tier, isPremium } = useSubscription();
  const [loading, setLoading] = React.useState<'monthly' | 'annual' | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    Analytics.track('Pricing Page Viewed', {
      source: document.referrer || 'direct',
      utm_source: new URLSearchParams(window.location.search).get('utm_source'),
      current_tier: tier,
      is_premium: isPremium,
    });
  }, []);

  const handleCheckout = async (plan: 'monthly' | 'annual') => {
    Analytics.track('Pricing Plan Selected', {
      plan: plan === 'annual' ? 'premium_annual' : 'premium_monthly',
    });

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

  return (
    <div className="min-h-screen-dvh bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-10">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-br from-purple-500 to-pink-500">
            <Sparkles className="text-white" size={26} />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold">Pricing</h1>
          <p className="text-white/60">Choose the plan that matches your college journey.</p>
        </div>

        {error && (
          <div className="max-w-xl mx-auto bg-red-500/20 border border-red-500/40 text-red-200 p-3 rounded-lg text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Free */}
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 space-y-4">
            <div className="space-y-1">
              <h2 className="text-xl font-semibold">{PRICING.free.name}</h2>
              <p className="text-white/60 text-sm">Get started at no cost.</p>
            </div>
            <div className="text-3xl font-bold">$0</div>
            <div className="text-xs text-white/50">Forever free</div>
            <ul className="space-y-2 text-sm text-white/80">
              {PRICING.free.features.map((feature) => (
                <li key={feature} className="flex items-center gap-2">
                  <Check size={16} className="text-green-400 shrink-0" />
                  {feature}
                </li>
              ))}
            </ul>
            <button
              type="button"
              disabled={tier === 'free'}
              className="w-full rounded-lg border border-white/20 px-4 py-2 text-sm font-medium text-white/80 hover:text-white hover:border-white/40 disabled:opacity-60"
            >
              {tier === 'free' ? 'Current Plan' : 'Free Plan'}
            </button>
          </div>

          {/* Monthly */}
          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-purple-900/40 to-pink-900/40 p-6 space-y-4">
            <div className="space-y-1">
              <h2 className="text-xl font-semibold">{PRICING.premium_monthly.name}</h2>
              <p className="text-white/60 text-sm">$5/month for the first 500 users- monthly plan</p>
            </div>
            <div className="text-3xl font-bold">${PRICING.premium_monthly.price}</div>
            <div className="text-xs text-white/50">per month</div>
            <ul className="space-y-2 text-sm text-white/80">
              {PRICING.premium_monthly.features.map((feature) => (
                <li key={feature} className="flex items-center gap-2">
                  <Check size={16} className="text-green-400 shrink-0" />
                  {feature}
                </li>
              ))}
            </ul>
            {Capacitor.isNativePlatform() ? (
              <div className="w-full text-center py-2">
                <p className="text-white/60 text-xs">Subscribe at mypathwiz.com</p>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => handleCheckout('monthly')}
                disabled={loading !== null || isPremium}
                className="w-full rounded-lg bg-white text-slate-900 px-4 py-2 text-sm font-semibold hover:bg-white/90 disabled:opacity-60"
              >
                {isPremium ? 'Current Plan' : loading === 'monthly' ? 'Redirecting...' : 'Choose Monthly'}
              </button>
            )}
          </div>

          {/* Annual */}
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 space-y-4">
            <div className="space-y-1">
              <h2 className="text-xl font-semibold">{PRICING.premium_annual.name}</h2>
              <p className="text-white/60 text-sm">$50/year for the first 500 users- yearly plan</p>
            </div>
            <div className="text-3xl font-bold">${PRICING.premium_annual.price}</div>
            <div className="text-xs text-white/50">per year · Save ${PRICING.premium_annual.savings}</div>
            <ul className="space-y-2 text-sm text-white/80">
              {PRICING.premium_annual.features.map((feature) => (
                <li key={feature} className="flex items-center gap-2">
                  <Check size={16} className="text-green-400 shrink-0" />
                  {feature}
                </li>
              ))}
            </ul>
            {Capacitor.isNativePlatform() ? (
              <div className="w-full text-center py-2">
                <p className="text-white/60 text-xs">Subscribe at mypathwiz.com</p>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => handleCheckout('annual')}
                disabled={loading !== null || isPremium}
                className="w-full rounded-lg border border-white/20 px-4 py-2 text-sm font-semibold text-white hover:border-white/40 disabled:opacity-60"
              >
                {isPremium ? 'Current Plan' : loading === 'annual' ? 'Redirecting...' : 'Choose Annual'}
              </button>
            )}
          </div>
        </div>

        {/* Money-back badge */}
        <div className="text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-xs text-white/70">
            7-day money-back guarantee
          </span>
        </div>

        {/* FAQ */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {FAQS.map((faq) => (
            <div key={faq.question} className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <h3 className="font-semibold mb-2">{faq.question}</h3>
              <p className="text-sm text-white/60">{faq.answer}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PricingPage;
