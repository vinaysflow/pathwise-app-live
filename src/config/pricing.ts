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
      aiCoaching: 'templates-only' as const,
      counselor: 5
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
    price: 5,
    period: 'month',
    stripePriceId: import.meta.env.VITE_STRIPE_PRICE_MONTHLY,
    limits: {
      schools: Infinity,
      scholarships: Infinity,
      essays: 'full-ai-feedback' as const,
      comparison: true,
      aiCoaching: 'full' as const,
      counselor: 30
    },
    features: [
      'More than 2000 schools',
      'AI essay feedback & suggestions',
      'Side-by-side school comparison',
      'Scholarship and Grant information',
      'Personalized AI coaching',
      'Priority support'
    ]
  },
  premium_annual: {
    id: 'premium_annual',
    name: 'Premium Annual',
    price: 50,
    period: 'year',
    stripePriceId: import.meta.env.VITE_STRIPE_PRICE_ANNUAL,
    savings: 10,
    earlyAdopterLimit: 500,
    limits: {
      schools: Infinity,
      scholarships: Infinity,
      essays: 'full-ai-feedback' as const,
      comparison: true,
      aiCoaching: 'full' as const,
      counselor: 30
    },
    features: [
      'Everything in Premium Monthly',
      'Early adopter pricing: $50/year for the first 500 users'
    ]
  }
} as const;

export type TierType = 'free' | 'premium';
export type PlanId = keyof typeof PRICING;
