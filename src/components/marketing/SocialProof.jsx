import React from 'react';

/**
 * SocialProof Component
 *
 * Displays stats and testimonials to build trust and credibility.
 *
 * Placement: After AppPreview, before FinalCTA
 */
export default function SocialProof() {
  const stats = [
    {
      id: 1,
      value: '1,000+',
      label: 'Students Helped',
      icon: '👥'
    },
    {
      id: 2,
      value: '2,200+',
      label: 'Colleges in Database',
      icon: '🏛️'
    },
    {
      id: 3,
      value: '100%',
      label: 'Free Forever',
      icon: '✨'
    },
    {
      id: 4,
      value: '$4K-30K',
      label: 'Private Counselor Cost',
      icon: '💵'
    }
  ];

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
    <section className="py-20 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Stats Section */}
        <div className="mb-20">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white text-center mb-12">
            Trusted by Students Nationwide
          </h2>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat) => (
              <div
                key={stat.id}
                className="text-center group"
              >
                <div className="text-5xl mb-3 group-hover:scale-110 transition-transform">
                  {stat.icon}
                </div>
                <div className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent mb-2">
                  {stat.value}
                </div>
                <div className="text-sm md:text-base text-gray-600 dark:text-white/70">
                  {stat.label}
                </div>
              </div>
            ))}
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
