import React from 'react';

// SVG Icon Components
const MoneyIcon = () => (
  <svg className="w-20 h-20" viewBox="0 0 100 100" fill="none">
    <circle cx="50" cy="50" r="45" fill="url(#gradient1)" opacity="0.2"/>
    <path d="M50 20 L70 35 L70 65 L50 80 L30 65 L30 35 Z" fill="url(#gradient1)"/>
    <text x="50" y="60" fontSize="32" fontWeight="bold" fill="white" textAnchor="middle">$</text>
    <defs>
      <linearGradient id="gradient1" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#9333ea"/>
        <stop offset="100%" stopColor="#ec4899"/>
      </linearGradient>
    </defs>
  </svg>
);

const AIBrainIcon = () => (
  <svg className="w-20 h-20" viewBox="0 0 100 100" fill="none">
    <circle cx="50" cy="50" r="45" fill="url(#gradient2)" opacity="0.2"/>
    <path d="M35 40 Q50 30 65 40 L65 60 Q50 70 35 60 Z" fill="url(#gradient2)"/>
    <circle cx="40" cy="45" r="3" fill="white"/>
    <circle cx="50" cy="50" r="3" fill="white"/>
    <circle cx="60" cy="45" r="3" fill="white"/>
    <path d="M40 45 L50 50 L60 45 M50 50 L50 60" stroke="white" strokeWidth="2"/>
    <defs>
      <linearGradient id="gradient2" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#3b82f6"/>
        <stop offset="100%" stopColor="#8b5cf6"/>
      </linearGradient>
    </defs>
  </svg>
);

const DashboardIcon = () => (
  <svg className="w-20 h-20" viewBox="0 0 100 100" fill="none">
    <circle cx="50" cy="50" r="45" fill="url(#gradient3)" opacity="0.2"/>
    <rect x="25" y="30" width="20" height="20" rx="3" fill="url(#gradient3)"/>
    <rect x="55" y="30" width="20" height="20" rx="3" fill="url(#gradient3)"/>
    <rect x="25" y="55" width="20" height="20" rx="3" fill="url(#gradient3)"/>
    <rect x="55" y="55" width="20" height="20" rx="3" fill="url(#gradient3)"/>
    <defs>
      <linearGradient id="gradient3" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#06b6d4"/>
        <stop offset="100%" stopColor="#3b82f6"/>
      </linearGradient>
    </defs>
  </svg>
);

const GrowthIcon = () => (
  <svg className="w-20 h-20" viewBox="0 0 100 100" fill="none">
    <circle cx="50" cy="50" r="45" fill="url(#gradient4)" opacity="0.2"/>
    <path d="M25 70 L35 60 L45 65 L55 50 L65 55 L75 35" stroke="url(#gradient4)" strokeWidth="4" fill="none"/>
    <circle cx="25" cy="70" r="4" fill="url(#gradient4)"/>
    <circle cx="35" cy="60" r="4" fill="url(#gradient4)"/>
    <circle cx="45" cy="65" r="4" fill="url(#gradient4)"/>
    <circle cx="55" cy="50" r="4" fill="url(#gradient4)"/>
    <circle cx="65" cy="55" r="4" fill="url(#gradient4)"/>
    <circle cx="75" cy="35" r="4" fill="url(#gradient4)"/>
    <defs>
      <linearGradient id="gradient4" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#8b5cf6"/>
        <stop offset="100%" stopColor="#ec4899"/>
      </linearGradient>
    </defs>
  </svg>
);

export default function ValueCards() {
  // Add animation keyframes
  React.useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      @keyframes fadeInUp {
        from {
          opacity: 0;
          transform: translateY(30px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }
    `;
    document.head.appendChild(style);
    return () => document.head.removeChild(style);
  }, []);

  const cards = [
    {
      icon: <MoneyIcon />,
      headline: 'Save $18K',
      description: 'Get expert guidance without the $18,000+ private consultant fees. Quality advice should be accessible to everyone.',
    },
    {
      icon: <AIBrainIcon />,
      headline: 'Data & AI Powered',
      description: 'Our advanced algorithms analyze thousands of data points to find your perfect college matches with precision.',
    },
    {
      icon: <DashboardIcon />,
      headline: 'All-in-One Platform',
      description: 'Everything you need in one place: college search, applications, essays, recommendations, and financial aid planning.',
    },
    {
      icon: <GrowthIcon />,
      headline: 'Proven & Trusted',
      description: 'Join a growing community of students who are navigating college admissions with confidence and success.',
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
              className="group bg-gradient-to-br from-gray-50 to-white p-6 rounded-2xl border border-gray-100 hover:border-purple-200 hover:shadow-xl transition-all duration-500 hover:-translate-y-2 hover:scale-105"
              style={{
                animation: `fadeInUp 0.6s ease-out ${index * 0.1}s both`,
              }}
            >
              {/* Icon */}
              <div
                data-testid="card-icon"
                className="mb-6 flex justify-center transform group-hover:scale-110 transition-transform duration-500"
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
