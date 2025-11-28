import React from 'react';

export default function HowItWorks() {
  const steps = [
    {
      number: 1,
      headline: 'Create Your Profile',
      description: 'Quick and simple - just enter your GPA, test scores, and preferences in minutes.',
    },
    {
      number: 2,
      headline: 'Get AI-Powered Matches',
      description: 'Our advanced algorithms analyze your profile and recommend personalized college matches.',
    },
    {
      number: 3,
      headline: 'Apply with Confidence',
      description: 'Track applications, write essays, manage recommendations, and stay organized all in one place.',
    },
  ];

  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
      <div className="max-w-7xl mx-auto">
        {/* Section Heading */}
        <h2 className="text-4xl font-bold text-center text-gray-900 mb-16">
          How It Works
        </h2>

        {/* Steps Container */}
        <div
          data-testid="steps-container"
          className="flex flex-col md:flex-row gap-8 md:gap-12"
        >
          {steps.map((step) => (
            <div
              key={step.number}
              data-testid="step"
              className="flex-1 text-center"
            >
              {/* Step Number */}
              <div
                data-testid="step-number"
                className="w-16 h-16 mx-auto mb-6 bg-gradient-to-br from-purple-600 to-pink-500 rounded-full flex items-center justify-center text-white text-2xl font-bold shadow-lg"
              >
                {step.number}
              </div>

              {/* Step Headline */}
              <h3 className="text-xl font-bold text-gray-900 mb-4">
                {step.headline}
              </h3>

              {/* Step Description */}
              <p className="text-gray-600 leading-relaxed">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
