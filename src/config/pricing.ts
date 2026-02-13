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
    price: 8.99,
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
      'Full scholarship database',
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
      aiCoaching: 'full' as const,
      counselor: 30
    },
    features: [
      'Everything in Premium Monthly',
      'Save $17.89/year — Early Adopter Price (first 100 students only)'
    ]
  }
} as const;

export type TierType = 'free' | 'premium';
export type PlanId = keyof typeof PRICING;
