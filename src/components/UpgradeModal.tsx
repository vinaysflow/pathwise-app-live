import React from 'react';
import { X, Check, Sparkles } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { PRICING } from '../config/pricing';
import { redirectToCheckout } from '../services/stripeService';
import { useAuth } from '../contexts/AuthContext';
import { Analytics } from '../services/analytics';

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  feature?: 'schools' | 'scholarships' | 'essays' | 'comparison' | 'aiCoaching' | 'counselor';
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
  },
  counselor: {
    title: "You've reached your daily counselor limit",
    description: 'Upgrade to Premium for 30 AI counselor sessions per day'
  }
};

// Fallback message if feature prop is missing (defensive programming)
const DEFAULT_MESSAGE = {
  title: 'Upgrade to Premium',
  description: 'Unlock all features and get unlimited access'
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

  const hasTrackedPaywall = React.useRef(false);
  React.useEffect(() => {
    if (isOpen && !hasTrackedPaywall.current) {
      hasTrackedPaywall.current = true;
      Analytics.track('Paywall Shown', {
        trigger: feature,
        feature_name: feature,
        current_usage: currentCount,
        limit,
        page: window.location.pathname,
      });
    }
    if (!isOpen) hasTrackedPaywall.current = false;
  }, [isOpen]);

  if (!isOpen) return null;

  // Defensive: use fallback if feature is undefined or not in FEATURE_MESSAGES
  const message = (feature && FEATURE_MESSAGES[feature]) || DEFAULT_MESSAGE;
  const monthlyPlan = PRICING.premium_monthly;
  const annualPlan = PRICING.premium_annual;

  const handleDismiss = () => {
    Analytics.track('Paywall Dismissed', {
      trigger: feature,
      feature_name: feature,
    });
    onClose();
  };

  const handleUpgrade = async (plan: 'monthly' | 'annual') => {
    Analytics.track('Upgrade CTA Clicked', {
      trigger: feature,
      source: 'paywall_modal',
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
        ? monthlyPlan.stripePriceId
        : annualPlan.stripePriceId;

      // Validate priceId exists before attempting checkout
      if (!priceId) {
        console.error('Missing Stripe Price ID for plan:', plan);
        setError('Payment is not configured. Please try again later.');
        setLoading(null);
        return;
      }

      await redirectToCheckout(priceId, user.id, user.email);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to start checkout. Please try again.';
      setError(message);
      setLoading(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={handleDismiss}
      />

      {/* Modal */}
      <div className="relative bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-white/10">
        {/* Close button */}
        <button
          onClick={handleDismiss}
          className="absolute top-4 right-4 text-white/60 hover:text-white"
        >
          <X size={20} />
        </button>

        {/* Header */}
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

        {/* Pricing options */}
        {Capacitor.isNativePlatform() ? (
          <div className="text-center py-4 mb-6">
            <p className="text-white/80 text-sm mb-3">
              Subscribe at mypathwiz.com to unlock all premium features.
            </p>
            <p className="text-white/50 text-xs">
              Already subscribed? Sign out and sign back in to refresh your subscription status.
            </p>
          </div>
        ) : (
        <div className="space-y-3 mb-6">
          {/* Annual - Best value */}
          <button
            onClick={() => handleUpgrade('annual')}
            disabled={loading !== null}
            className="w-full p-4 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 transition-all disabled:opacity-50"
          >
            <div className="flex justify-between items-center">
              <div className="text-left">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-white">Annual</span>
                  <span className="text-xs px-2 py-0.5 bg-white/20 rounded-full text-white">
                    Save ${annualPlan.savings}
                  </span>
                </div>
                <span className="text-white/80 text-sm">
                  ${(annualPlan.price / 12).toFixed(2)}/mo
                </span>
              </div>
              <div className="text-right">
                <div className="flex items-center gap-2 justify-end">
                  <span className="text-xl font-bold text-white">
                    ${annualPlan.price}
                  </span>
                  <span className="text-white/60 text-sm">/year</span>
                  <span className="line-through text-white/40 text-sm">
                    ${annualPlan.regularPrice}/yr
                  </span>
                </div>
              </div>
            </div>
            {loading === 'annual' && (
              <div className="mt-2 text-white/80 text-sm">Redirecting to checkout...</div>
            )}
          </button>

          {/* Monthly */}
          <button
            onClick={() => handleUpgrade('monthly')}
            disabled={loading !== null}
            className="w-full p-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-all disabled:opacity-50"
          >
            <div className="flex justify-between items-center">
              <div className="text-left">
                <span className="font-semibold text-white">Monthly</span>
              </div>
              <div className="text-right">
                <span className="text-xl font-bold text-white">
                  ${monthlyPlan.price}
                </span>
                <span className="text-white/60 text-sm">/month</span>
              </div>
            </div>
            {loading === 'monthly' && (
              <div className="mt-2 text-white/80 text-sm">Redirecting to checkout...</div>
            )}
          </button>
        </div>
        )}

        {error && (
          <p className="text-red-400 text-sm text-center mb-4">{error}</p>
        )}

        <div className="text-center text-sm text-yellow-400 font-medium">
          🔥 Early adopter pricing — only for our first 100 students
        </div>

        {/* Features list */}
        <div className="border-t border-white/10 pt-4">
          <p className="text-white/60 text-sm mb-3">Access to more schools and AI Essay features</p>
          <ul className="space-y-2">
            {monthlyPlan.features.slice(0, 4).map((feature, i) => (
              <li key={i} className="flex items-center gap-2 text-sm text-white/80">
                <Check size={16} className="text-green-400 shrink-0" />
                {feature}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
