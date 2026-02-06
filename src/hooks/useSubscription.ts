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

  // Listen for realtime updates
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
