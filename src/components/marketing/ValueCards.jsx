import React from 'react';

// SVG Icon Components
const MoneyIcon = () => (
  <svg className="w-20 h-20" viewBox="0 0 100 100" fill="none">
    <circle cx="50" cy="50" r="45" fill="url(#moneyIconGradient)" opacity="0.2"/>
    <path d="M50 20 L70 35 L70 65 L50 80 L30 65 L30 35 Z" fill="url(#moneyIconGradient)"/>
    <text x="50" y="60" fontSize="32" fontWeight="bold" fill="white" textAnchor="middle">$</text>
    <defs>
      <linearGradient id="moneyIconGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#9333ea"/>
        <stop offset="100%" stopColor="#ec4899"/>
      </linearGradient>
    </defs>
  </svg>
);

const AIBrainIcon = () => (
  <svg className="w-20 h-20" viewBox="0 0 100 100" fill="none">
    <circle cx="50" cy="50" r="45" fill="url(#aiBrainGradient)" opacity="0.2"/>
    <path d="M35 40 Q50 30 65 40 L65 60 Q50 70 35 60 Z" fill="url(#aiBrainGradient)"/>
    <circle cx="40" cy="45" r="3" fill="white"/>
    <circle cx="50" cy="50" r="3" fill="white"/>
    <circle cx="60" cy="45" r="3" fill="white"/>
    <path d="M40 45 L50 50 L60 45 M50 50 L50 60" stroke="white" strokeWidth="2"/>
    <defs>
      <linearGradient id="aiBrainGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#3b82f6"/>
        <stop offset="100%" stopColor="#8b5cf6"/>
      </linearGradient>
    </defs>
  </svg>
);

const DashboardIcon = () => (
  <svg className="w-20 h-20" viewBox="0 0 100 100" fill="none">
    <circle cx="50" cy="50" r="45" fill="url(#dashboardGradient)" opacity="0.2"/>
    <rect x="25" y="30" width="20" height="20" rx="3" fill="url(#dashboardGradient)"/>
    <rect x="55" y="30" width="20" height="20" rx="3" fill="url(#dashboardGradient)"/>
    <rect x="25" y="55" width="20" height="20" rx="3" fill="url(#dashboardGradient)"/>
    <rect x="55" y="55" width="20" height="20" rx="3" fill="url(#dashboardGradient)"/>
    <defs>
      <linearGradient id="dashboardGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#06b6d4"/>
        <stop offset="100%" stopColor="#3b82f6"/>
      </linearGradient>
    </defs>
  </svg>
);

const GrowthIcon = () => (
  <svg className="w-20 h-20" viewBox="0 0 100 100" fill="none">
    <circle cx="50" cy="50" r="45" fill="url(#growthGradient)" opacity="0.2"/>
    <path d="M25 70 L35 60 L45 65 L55 50 L65 55 L75 35" stroke="url(#growthGradient)" strokeWidth="4" fill="none"/>
    <circle cx="25" cy="70" r="4" fill="url(#growthGradient)"/>
    <circle cx="35" cy="60" r="4" fill="url(#growthGradient)"/>
    <circle cx="45" cy="65" r="4" fill="url(#growthGradient)"/>
    <circle cx="55" cy="50" r="4" fill="url(#growthGradient)"/>
    <circle cx="65" cy="55" r="4" fill="url(#growthGradient)"/>
    <circle cx="75" cy="35" r="4" fill="url(#growthGradient)"/>
    <defs>
      <linearGradient id="growthGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#8b5cf6"/>
        <stop offset="100%" stopColor="#ec4899"/>
      </linearGradient>
    </defs>
  </svg>
);

export default function ValueCards() {
  const cards = [
    {
      icon: <MoneyIcon />,
      headline: 'Professional Guidance, Affordable Price',
      description: '$89/year for consultant-quality advice vs. $5,000-$30,000 for private consultants. Smart college planning shouldn\'t cost more than college itself.',
    },
    {
      icon: <AIBrainIcon />,
      headline: 'Never Miss a Deadline',
      description: 'Stay organized with automated reminders for applications, essays, financial aid, and scholarships. Everything you need in one dashboard.',
    },
    {
      icon: <DashboardIcon />,
      headline: 'Find Schools You Can Actually Afford',
      description: 'Our AI analyzes your profile and budget to recommend colleges where you\'ll thrive academically and financially - no surprises.',
    },
    {
      icon: <GrowthIcon />,
      headline: 'You\'re Not Alone',
      description: 'Get personalized recommendations, smart insights, and step-by-step guidance through every stage of the college admissions process.',
    },
  ];

  return (
    <section className="py-12 px-4 sm:px-6 lg:px-8 bg-white">
      <div className="max-w-7xl mx-auto">
        <div
          data-testid="value-cards-grid"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6"
        >
          {cards.map((card, index) => (
            <div
              key={index}
              data-testid="value-card"
              className="value-card bg-gradient-to-br from-gray-50 to-white p-6 rounded-2xl border border-gray-100"
              style={{
                animation: `fadeInUp 0.6s ease-out ${index * 0.15}s both`,
              }}
            >
              {/* Icon */}
              <div
                data-testid="card-icon"
                className="value-card-icon mb-6 flex justify-center"
                role="img"
                aria-label={card.headline}
              >
                {card.icon}
              </div>

              {/* Headline */}
              <h3 className="text-xl font-bold text-gray-900 mb-3">
                {card.headline}
              </h3>

              {/* Description */}
              <p className="text-gray-600 leading-relaxed">
                {card.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
