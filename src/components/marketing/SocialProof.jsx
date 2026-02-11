import React from 'react';

/**
 * Problem Statement Component (formerly SocialProof)
 *
 * Highlights the core problem PathWiz solves - execution, not information.
 * Based on investor pitch deck messaging.
 *
 * Placement: After AppPreview, before FinalCTA
 */
export default function SocialProof() {
  const problems = [
    {
      id: 1,
      value: '$800',
      label: 'Wasted on Apps With No Shot',
      icon: '💸',
      color: 'from-red-500 to-orange-500'
    },
    {
      id: 2,
      value: '180',
      label: 'Deadlines to Track',
      icon: '📅',
      color: 'from-purple-500 to-pink-500'
    },
    {
      id: 3,
      value: '$2B',
      label: 'Unclaimed Scholarships',
      icon: '💰',
      color: 'from-green-500 to-emerald-500'
    },
    {
      id: 4,
      value: '<45 min',
      label: 'Counseling Per Year',
      icon: '⏱️',
      color: 'from-blue-500 to-cyan-500'
    }
  ];

  // TODO: Sync testimonials with pitch deck (~/Downloads/MyPathWiz_pitchdeck).
  // Replace quote/author/school with real quotes when available.
  // See INVESTOR_READY_CHECKLIST.md for details.
  const testimonials = [
    {
      id: 1,
      quote: "That percentage is definitely gonna help... they would be saving money on applications.",
      author: "Maya",
      school: "High School Senior",
      rating: 5
    },
    {
      id: 2,
      quote: "I need a single place to see everything I need to do.",
      author: "High School Senior",
      role: "Paid User Testing, Oct 2025",
      rating: 5
    },
    {
      id: 3,
      quote: "If somebody could use your app and see the numbers show this might not be a possibility for me, they would be saving money on applications.",
      author: "Maya",
      school: "High School Senior",
      rating: 5
    }
  ];

  return (
    <section className="py-20 px-4 bg-gradient-to-b from-white to-gray-50 dark:from-gray-900 dark:to-gray-950">
      <div className="max-w-7xl mx-auto">
        {/* Problem Statement */}
        <div className="mb-20">
          <div className="text-center mb-12">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-4">
              The Real Problem?
            </h2>
            <p className="text-xl md:text-2xl text-gray-700 dark:text-white/80 font-semibold">
              It's Not <span className="line-through opacity-50">Information</span> — It's <span className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">Execution</span>
            </p>
            <p className="text-gray-600 dark:text-white/60 mt-4 max-w-2xl mx-auto">
              Students have Google. What they don't have is someone to tell them the truth,
              help them execute, and prevent them from wasting money and time.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
            {problems.map((problem) => (
              <div
                key={problem.id}
                className="text-center group bg-white dark:bg-white/5 rounded-2xl p-6 shadow-lg hover:shadow-2xl transition-all duration-300 hover:scale-105 border border-gray-100 dark:border-white/10"
              >
                <div className="text-5xl mb-3 group-hover:scale-110 transition-transform">
                  {problem.icon}
                </div>
                <div className={`text-3xl md:text-4xl font-bold bg-gradient-to-r ${problem.color} bg-clip-text text-transparent mb-2`}>
                  {problem.value}
                </div>
                <div className="text-xs md:text-sm text-gray-600 dark:text-white/70 font-medium">
                  {problem.label}
                </div>
              </div>
            ))}
          </div>

          {/* Key Insight */}
          <div className="mt-12 max-w-4xl mx-auto">
            <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 dark:from-purple-500/20 dark:to-pink-500/20 border-2 border-purple-500/20 dark:border-purple-500/40 rounded-2xl p-8 text-center">
              <p className="text-lg md:text-xl text-gray-800 dark:text-white font-semibold mb-2">
                76% of students rate college applications as their <span className="text-purple-600 dark:text-purple-400">most stressful academic experience</span>
              </p>
              <p className="text-gray-600 dark:text-white/70">
                90% get less than 45 minutes of counseling per year — when they need someone most.
              </p>
            </div>
          </div>
        </div>

        {/* Testimonials Section */}
        <div>
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white text-center mb-12">
            What Students Say
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((testimonial) => (
              <div
                key={testimonial.id}
                className="bg-white dark:bg-white/10 backdrop-blur-lg rounded-2xl p-8 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105"
              >
                {/* Star Rating */}
                <div className="flex gap-1 mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <svg
                      key={i}
                      className="w-5 h-5 text-yellow-400 fill-current"
                      viewBox="0 0 20 20"
                    >
                      <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
                    </svg>
                  ))}
                </div>

                {/* Quote */}
                <p className="text-gray-700 dark:text-white/80 mb-6 italic">
                  "{testimonial.quote}"
                </p>

                {/* Author */}
                <div className="border-t border-gray-200 dark:border-white/20 pt-4">
                  <div className="font-semibold text-gray-900 dark:text-white">
                    {testimonial.author}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-white/60">
                    {testimonial.school || testimonial.role}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Trust Badges */}
        <div className="mt-16 flex flex-wrap justify-center items-center gap-8 opacity-60">
          <div className="text-gray-600 dark:text-white/60 text-sm font-medium">
            🔒 Student Privacy Protected
          </div>
          <div className="text-gray-600 dark:text-white/60 text-sm font-medium">
            ✓ FERPA Compliant
          </div>
          <div className="text-gray-600 dark:text-white/60 text-sm font-medium">
            💳 No Credit Card Required
          </div>
        </div>
      </div>
    </section>
  );
}
