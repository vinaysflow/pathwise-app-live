export const PRICING = {
  free: {
    id: 'free',
    name: 'Free',
    price: 0,
    period: null,
    limits: {
      schools: 10,
      scholarships: 5,
      essays: 'view-only' as const,
      comparison: false,
      aiCoaching: 'templates-only' as const
    },
    features: [
      'Up to 10 schools in your list',
      'View 5 scholarship matches',
      'Browse essay prompts',
      'Basic college search'
    ]
  },
  premium_monthly: {
    id: 'premium_monthly',
    name: 'Premium Monthly',
    price: 14.99,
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
    price: 144,
    period: 'year',
    stripePriceId: import.meta.env.VITE_STRIPE_PRICE_ANNUAL,
    savings: 36,
    limits: {
      schools: Infinity,
      scholarships: Infinity,
      essays: 'full-ai-feedback' as const,
      comparison: true,
      aiCoaching: 'full' as const
    },
    features: [
      'Everything in Premium Monthly',
      'Save $36/year (2 months free)'
    ]
  }
} as const;

export type TierType = 'free' | 'premium';
export type PlanId = keyof typeof PRICING;
