import { loadStripe } from '@stripe/stripe-js';
import { useState, useEffect } from 'react';
import { supabase } from '../api/supabaseClient';

const stripePublishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
const annualPriceId = import.meta.env.VITE_STRIPE_ANNUAL_PRICE_ID;

let stripePromise = null;

const getStripe = () => {
  if (!stripePromise) {
    if (!stripePublishableKey) {
      console.error('Stripe publishable key not found. Add VITE_STRIPE_PUBLISHABLE_KEY to .env file');
      return null;
    }
    stripePromise = loadStripe(stripePublishableKey);
  }
  return stripePromise;
};

export class StripeService {

  static async redirectToCheckout({ userId, userEmail, plan = 'annual' }) {
    try {
      console.log('🔄 Redirecting to Stripe Checkout...', { userId, userEmail, plan });

      const stripe = await getStripe();
      if (!stripe) {
        throw new Error('Stripe failed to initialize. Check your API keys.');
      }

      if (!annualPriceId) {
        throw new Error('Annual price ID not configured. Add VITE_STRIPE_ANNUAL_PRICE_ID to .env file');
      }

      const response = await fetch('/.netlify/functions/create-checkout-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          priceId: annualPriceId,
          userId,
          userEmail,
          successUrl: `${window.location.origin}/success?session_id={CHECKOUT_SESSION_ID}`,
          cancelUrl: `${window.location.origin}/pricing?canceled=true`,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create checkout session');
      }

      const { sessionId } = await response.json();

      const { error } = await stripe.redirectToCheckout({ sessionId });

      if (error) {
        console.error('Stripe redirect error:', error);
        throw error;
      }

      console.log('✅ Redirected to Stripe Checkout');
    } catch (error) {
      console.error('❌ Checkout error:', error);
      throw error;
    }
  }

  static async verifySubscriptionStatus(userId) {
    try {
      console.log('🔍 Verifying subscription status for user:', userId);

      const { data: profile, error } = await supabase
        .from('user_profiles')
        .select('subscription_status, subscription_tier, subscription_end_date, stripe_customer_id, stripe_subscription_id')
        .eq('user_id', userId)
        .single();

      if (error) {
        console.error('Error fetching subscription status:', error);
        return {
          isActive: false,
          tier: 'free',
          status: 'free',
        };
      }

      const isActive = profile?.subscription_status === 'active' &&
                      new Date(profile?.subscription_end_date) > new Date();

      console.log('✅ Subscription verified:', {
        isActive,
        tier: profile?.subscription_tier || 'free',
        status: profile?.subscription_status || 'free',
      });

      return {
        isActive,
        tier: profile?.subscription_tier || 'free',
        status: profile?.subscription_status || 'free',
        endDate: profile?.subscription_end_date,
        customerId: profile?.stripe_customer_id,
        subscriptionId: profile?.stripe_subscription_id,
      };
    } catch (error) {
      console.error('❌ Error verifying subscription:', error);
      return {
        isActive: false,
        tier: 'free',
        status: 'free',
      };
    }
  }

  static async createCustomerPortalSession(customerId) {
    try {
      console.log('🔄 Creating customer portal session...');

      const response = await fetch('/.netlify/functions/create-portal-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          customerId,
          returnUrl: `${window.location.origin}/dashboard`,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create portal session');
      }

      const { url } = await response.json();
      window.location.href = url;

      console.log('✅ Redirected to customer portal');
    } catch (error) {
      console.error('❌ Portal session error:', error);
      throw error;
    }
  }

  static async cancelSubscription(subscriptionId) {
    try {
      console.log('🔄 Canceling subscription...', subscriptionId);

      const response = await fetch('/.netlify/functions/cancel-subscription', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ subscriptionId }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to cancel subscription');
      }

      console.log('✅ Subscription canceled');
      return true;
    } catch (error) {
      console.error('❌ Cancel subscription error:', error);
      throw error;
    }
  }

  static async handleSuccessfulCheckout(sessionId) {
    try {
      console.log('🔄 Processing successful checkout...', sessionId);

      const response = await fetch('/.netlify/functions/verify-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ sessionId }),
      });

      if (!response.ok) {
        throw new Error('Failed to verify checkout session');
      }

      const sessionData = await response.json();
      console.log('✅ Checkout verified:', sessionData);

      return sessionData;
    } catch (error) {
      console.error('❌ Error handling successful checkout:', error);
      throw error;
    }
  }

  static formatPrice(cents) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(cents / 100);
  }

  static calculateAnnualSavings(monthlyPrice, annualPrice) {
    const totalMonthly = monthlyPrice * 12;
    const savings = totalMonthly - annualPrice;
    const percentSavings = Math.round((savings / totalMonthly) * 100);
    return {
      savings: this.formatPrice(savings * 100),
      percent: percentSavings,
    };
  }

  static isPlusUser(subscriptionData) {
    return subscriptionData?.isActive && subscriptionData?.tier === 'plus';
  }

  static canAccessFeature(feature, subscriptionData) {
    const freeTierFeatures = [
      'basic_matching',
      'view_schools',
      'add_to_applications_limit_5',
      'basic_filters',
    ];

    const plusTierFeatures = [
      ...freeTierFeatures,
      'unlimited_applications',
      'advanced_filters',
      'financial_aid_calculator',
      'scholarship_matching',
      'recommendation_letters_tracker',
      'essay_prompts_library',
      'deadline_reminders',
    ];

    if (this.isPlusUser(subscriptionData)) {
      return plusTierFeatures.includes(feature);
    }

    return freeTierFeatures.includes(feature);
  }
}

export const useStripeSubscription = () => {
  const [subscriptionData, setSubscriptionData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkSubscription = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();

        if (user) {
          const data = await StripeService.verifySubscriptionStatus(user.id);
          setSubscriptionData(data);
        } else {
          setSubscriptionData({
            isActive: false,
            tier: 'free',
            status: 'free',
          });
        }
      } catch (error) {
        console.error('Error checking subscription:', error);
        setSubscriptionData({
          isActive: false,
          tier: 'free',
          status: 'free',
        });
      } finally {
        setLoading(false);
      }
    };

    checkSubscription();

    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        checkSubscription();
      } else if (event === 'SIGNED_OUT') {
        setSubscriptionData({
          isActive: false,
          tier: 'free',
          status: 'free',
        });
      }
    });

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  return {
    subscriptionData,
    loading,
    isPlusUser: StripeService.isPlusUser(subscriptionData),
    canAccessFeature: (feature) => StripeService.canAccessFeature(feature, subscriptionData),
  };
};

export default StripeService;
