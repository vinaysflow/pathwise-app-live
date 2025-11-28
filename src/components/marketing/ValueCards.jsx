import React from 'react';

export default function ValueCards() {
  const cards = [
    {
      icon: '💰',
      headline: 'Save $18K',
      description: 'Get expert guidance without the $18,000+ private consultant fees. Quality advice should be accessible to everyone.',
    },
    {
      icon: '🤖',
      headline: 'Data & AI Powered',
      description: 'Our advanced algorithms analyze thousands of data points to find your perfect college matches with precision.',
    },
    {
      icon: '🎯',
      headline: 'All-in-One Platform',
      description: 'Everything you need in one place: college search, applications, essays, recommendations, and financial aid planning.',
    },
    {
      icon: '✨',
      headline: 'Proven & Trusted',
      description: 'Join a growing community of students who are navigating college admissions with confidence and success.',
    },
  ];

  return (
    <section className="py-16 px-4 sm:px-6 lg:px-8 bg-gray-50">
      <div className="max-w-7xl mx-auto">
        <div
          data-testid="value-cards-grid"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {cards.map((card, index) => (
            <div
              key={index}
              data-testid="value-card"
              className="bg-white p-6 rounded-lg shadow-md hover:shadow-xl transition-shadow duration-300"
            >
              {/* Icon */}
              <div
                data-testid="card-icon"
                className="text-4xl mb-4"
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
