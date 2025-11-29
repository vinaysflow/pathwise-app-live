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
      gradient: 'from-purple-500 to-pink-500',
      icon: '🎯'
    },
    {
      id: 2,
      title: 'Detailed School Insights',
      description: 'Explore comprehensive school information including programs, campus life, and outcomes data',
      gradient: 'from-blue-500 to-cyan-500',
      icon: '🏫'
    },
    {
      id: 3,
      title: 'Financial Fit Calculator',
      description: 'Understand real costs with our net price calculator and discover matching scholarships',
      gradient: 'from-green-500 to-emerald-500',
      icon: '💰'
    },
    {
      id: 4,
      title: 'Application Tracker',
      description: 'Manage deadlines, essays, and documents all in one place. Never miss an important date',
      gradient: 'from-orange-500 to-red-500',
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
              {/* Placeholder Image - Replace with real screenshots later */}
              <div className={`relative h-64 bg-gradient-to-br ${screenshot.gradient} flex items-center justify-center`}>
                {/* Mockup Window Chrome */}
                <div className="absolute top-4 left-4 flex gap-2">
                  <div className="w-3 h-3 rounded-full bg-white/30"></div>
                  <div className="w-3 h-3 rounded-full bg-white/30"></div>
                  <div className="w-3 h-3 rounded-full bg-white/30"></div>
                </div>

                {/* Icon */}
                <div className="text-8xl opacity-50">
                  {screenshot.icon}
                </div>

                {/* "Screenshot" Label - Remove when adding real images */}
                <div className="absolute bottom-4 right-4 px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-white text-xs font-medium">
                  Screenshot Preview
                </div>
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
            Join thousands of students who found their dream schools with PathWiz
          </p>
        </div>
      </div>
    </section>
  );
}
