import React from 'react';

/**
 * AppPreview Component
 *
 * Shows app screenshots with descriptions to build credibility.
 * Uses placeholder gradients until real screenshots are added.
 *
 * Placement: After ValueCards, before SocialProof
 */
export default function AppPreview() {
  const screenshots = [
    {
      id: 1,
      title: 'Smart College Matches',
      description: 'Get personalized recommendations with reach, match, and safety schools tailored to your profile',
      image: '/screenshots/results-page.png',
      icon: '🎯'
    },
    {
      id: 2,
      title: 'Detailed School Insights',
      description: 'Explore comprehensive school information including programs, campus life, and outcomes data',
      image: '/screenshots/school-search.png',
      icon: '🏫'
    },
    {
      id: 3,
      title: 'Financial Fit Calculator',
      description: 'Understand real costs with our net price calculator and discover matching scholarships',
      image: '/screenshots/financial-aid.png',
      icon: '💰'
    },
    {
      id: 4,
      title: 'Application Tracker',
      description: 'Manage deadlines, essays, and documents all in one place. Never miss an important date',
      image: '/screenshots/applications.png',
      icon: '📋'
    }
  ];

  return (
    <section className="py-20 px-4 bg-white/5 dark:bg-black/20">
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-4">
            See PathWiz in Action
          </h2>
          <p className="text-xl text-gray-600 dark:text-white/70 max-w-2xl mx-auto">
            Real results from students just like you
          </p>
        </div>

        {/* Screenshots Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {screenshots.map((screenshot, index) => (
            <div
              key={screenshot.id}
              className="group bg-white dark:bg-white/10 backdrop-blur-lg rounded-2xl overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105"
            >
              {/* Real App Screenshot */}
              <div className="relative h-64 bg-gray-100 dark:bg-gray-800 overflow-hidden">
                {/* Mockup Window Chrome */}
                <div className="absolute top-4 left-4 flex gap-2 z-10">
                  <div className="w-3 h-3 rounded-full bg-red-500"></div>
                  <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                  <div className="w-3 h-3 rounded-full bg-green-500"></div>
                </div>

                {/* Screenshot Image */}
                <img
                  src={screenshot.image}
                  alt={screenshot.title}
                  className="w-full h-full object-cover object-top"
                />
              </div>

              {/* Description */}
              <div className="p-6">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                  {screenshot.title}
                </h3>
                <p className="text-gray-600 dark:text-white/70">
                  {screenshot.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Note */}
        <div className="text-center mt-12">
          <p className="text-sm text-gray-500 dark:text-white/50">
            Stop wasting money on applications you have no shot at
          </p>
        </div>
      </div>
    </section>
  );
}
