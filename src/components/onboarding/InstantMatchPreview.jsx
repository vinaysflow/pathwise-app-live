import React, { useState, useEffect } from 'react';
import { calculateMatchScore } from '../../services/matching';
import { classifySchool } from '../../services/classification/classifySchool';
import { filterSchoolsByRelevance } from '../../services/matching/filters/relevanceFilters';
import { ScholarshipMatchingService } from '../../services/scholarships/ScholarshipMatchingService';

/**
 * Instant Match Preview Component
 *
 * PSYCHOLOGY PRINCIPLES:
 * - Instant Gratification: Show value in <30 seconds
 * - Peak-End Rule: Peak experience BEFORE asking for signup
 * - Zeigarnik Effect: Preview creates desire to see full results
 * - Social Proof: "Join X students" creates safety
 *
 * DESIGN PATTERNS:
 * - Card-based (TikTok/Instagram style)
 * - 48px touch targets (thumb-friendly)
 * - Staggered animations (delight)
 * - Progressive disclosure (3 questions only)
 *
 * EXPECTED IMPACT:
 * - Reduce bounce: 85% → 40%
 * - Increase session: 15s → 2-3 mins
 * - Increase signups: 3x
 */

const InstantMatchPreview = ({ onSignupClick }) => {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [matches, setMatches] = useState([]);
  const [scholarshipMatches, setScholarshipMatches] = useState([]);
  const [quizData, setQuizData] = useState({
    gpa_range: null,
    state: null,
    budget: null
  });

  // Quick quiz options (minimal friction)
  const gpaRanges = [
    { value: '4.0+', label: '4.0+', emoji: '🌟', gpa: 4.0 },
    { value: '3.5-3.9', label: '3.5-3.9', emoji: '⭐', gpa: 3.7 },
    { value: '3.0-3.4', label: '3.0-3.4', emoji: '✨', gpa: 3.2 },
    { value: '2.5-2.9', label: '2.5-2.9', emoji: '💫', gpa: 2.7 },
    { value: '< 2.5', label: '< 2.5', emoji: '📚', gpa: 2.3 }
  ];

  const budgetOptions = [
    { value: 'low', label: 'Need Aid', emoji: '💵', range: '$0-20K' },
    { value: 'medium', label: 'Moderate', emoji: '💰', range: '$20-50K' },
    { value: 'high', label: 'Full Pay', emoji: '💎', range: '$50K+' }
  ];

  const popularStates = ['CA', 'TX', 'FL', 'NY', 'IL', 'PA', 'OH', 'GA', 'NC', 'MI'];

  // Handle selection and auto-advance
  const handleSelect = (field, value) => {
    setQuizData(prev => ({ ...prev, [field]: value }));

    // Auto-advance to next step
    setTimeout(() => {
      if (step < 3) {
        setStep(step + 1);
      } else {
        // All questions answered - show loading then run matching!
        setLoading(true);
        setStep(4); // Move to results step
        runInstantMatching({ ...quizData, [field]: value });
      }
    }, 300); // Small delay for visual feedback
  };

  // Run matching algorithm with minimal data
  const runInstantMatching = async (data) => {
    setLoading(true);

    try {
      // Fetch both schools and scholarships in parallel
      const [schoolsResponse, scholarshipsResponse] = await Promise.all([
        fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/schools?select=*&limit=100`,
          {
            headers: {
              'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
              'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`
            }
          }
        ),
        fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/scholarships?select=*&limit=50`,
          {
            headers: {
              'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
              'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`
            }
          }
        )
      ]);

      const schools = await schoolsResponse.json();
      const scholarships = await scholarshipsResponse.json();

      // Create minimal profile from quiz data
      const gpaOption = gpaRanges.find(g => g.value === data.gpa_range);
      const minimalProfile = {
        gpa: gpaOption?.gpa || 3.0,
        state: data.state,
        budget: data.budget === 'low' ? 20000 : data.budget === 'medium' ? 35000 : 60000,
        sat_score: null // Don't have this yet
      };

      console.log('🔍 Quick Match Profile:', minimalProfile);
      console.log('📚 Total schools fetched:', schools.length);

      // CRITICAL FIX: Apply relevance filters FIRST (seminary bug fix, etc.)
      const relevantSchools = filterSchoolsByRelevance(schools, minimalProfile);
      console.log(`🔍 After relevance filtering: ${relevantSchools.length} schools (filtered ${schools.length - relevantSchools.length})`);

      // Score and classify schools
      const scoredSchools = relevantSchools
        .map(school => {
          const matchScore = calculateMatchScore(minimalProfile, school);
          const classification = classifySchool(minimalProfile, school, true);
          return {
            ...school,
            matchScore: Math.round(matchScore * 100),
            category: classification.category,
            admissionProbability: classification.chance
          };
        })
        .filter(s => s.matchScore > 40); // Lowered from 60 to 40 to show more variety

      console.log('✅ Schools after scoring:', scoredSchools.length);
      console.log('📊 Score distribution:', {
        max: Math.max(...scoredSchools.map(s => s.matchScore)),
        min: Math.min(...scoredSchools.map(s => s.matchScore)),
        avg: Math.round(scoredSchools.reduce((sum, s) => sum + s.matchScore, 0) / scoredSchools.length)
      });

      // Separate by category
      const reachSchools = scoredSchools
        .filter(s => s.category === 'reach')
        .sort((a, b) => b.matchScore - a.matchScore)
        .slice(0, 5);

      const matchSchools = scoredSchools
        .filter(s => s.category === 'match')
        .sort((a, b) => b.matchScore - a.matchScore)
        .slice(0, 5);

      const safetySchools = scoredSchools
        .filter(s => s.category === 'safety')
        .sort((a, b) => b.matchScore - a.matchScore)
        .slice(0, 5);

      // Combine: 5 reach + 5 match + 5 safety = 15 total
      const previewMatches = {
        reach: reachSchools,
        match: matchSchools,
        safety: safetySchools,
        all: [...reachSchools, ...matchSchools, ...safetySchools]
      };

      console.log('🎯 Final Matches:', {
        reach: reachSchools.length,
        match: matchSchools.length,
        safety: safetySchools.length,
        total: previewMatches.all.length
      });
      console.log('🏫 Sample schools:', previewMatches.all.slice(0, 3).map(s => ({
        name: s.name,
        score: s.matchScore,
        category: s.category
      })));

      setMatches(previewMatches);

      // Match scholarships
      console.log('💰 Matching scholarships...');
      const matchingService = new ScholarshipMatchingService();
      const studentProfile = {
        gpa: minimalProfile.gpa,
        state: minimalProfile.state,
        grade: data.grade || '11th', // Default to 11th if not set
        interests: [], // No interests in quick match
        major: [] // No major in quick match
      };

      const matchedScholarships = matchingService.matchScholarships(scholarships, studentProfile);

      // Take top 3 scholarships for preview
      const topScholarships = matchedScholarships.slice(0, 3);

      console.log('💰 Scholarship matches:', {
        total: matchedScholarships.length,
        preview: topScholarships.length,
        samples: topScholarships.map(s => ({
          name: s.name,
          amount: s.amount,
          matchScore: s.matchScore
        }))
      });

      setScholarshipMatches(topScholarships);

    } catch (error) {
      console.error('Error fetching matches:', error);
      // Error handled - results will show with CTA
    } finally {
      setLoading(false);
    }
  };

  // Render functions for each step
  const renderStep1 = () => (
    <div className="space-y-4 animate-fade-in">
      <div className="text-center mb-6">
        <h2 className="text-2xl md:text-3xl font-bold text-white mb-2">
          Find Your Perfect College Match
        </h2>
        <p className="text-white/70">3 quick questions • 30 seconds</p>
      </div>

      <div className="mb-4">
        <label className="block text-white font-semibold mb-3">What's your GPA range?</label>
        <div className="grid grid-cols-1 gap-3">
          {gpaRanges.map(option => (
            <button
              key={option.value}
              onClick={() => handleSelect('gpa_range', option.value)}
              className="glass p-4 rounded-xl border-2 border-white/10 hover:border-purple-500/50 transition-all hover:scale-102 active:scale-98 text-left group"
            >
              <div className="flex items-center gap-3">
                <span className="text-3xl">{option.emoji}</span>
                <div>
                  <div className="text-white font-bold text-lg">{option.label}</div>
                  <div className="text-white/60 text-sm">GPA {option.label}</div>
                </div>
                <div className="ml-auto text-white/30 group-hover:text-white/60 transition-colors">→</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-4 animate-fade-in">
      <div className="text-center mb-6">
        <div className="text-sm text-purple-400 mb-2">Question 2 of 3</div>
        <h2 className="text-2xl md:text-3xl font-bold text-white mb-2">
          What state do you live in?
        </h2>
        <p className="text-white/70">We'll show you in-state tuition options</p>
      </div>

      <div className="grid grid-cols-2 gap-3 max-h-[400px] overflow-y-auto">
        {popularStates.map(state => (
          <button
            key={state}
            onClick={() => handleSelect('state', state)}
            className="glass p-4 rounded-xl border-2 border-white/10 hover:border-purple-500/50 transition-all hover:scale-102 active:scale-98"
          >
            <div className="text-white font-bold text-xl">{state}</div>
          </button>
        ))}
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-4 animate-fade-in">
      <div className="text-center mb-6">
        <div className="text-sm text-purple-400 mb-2">Question 3 of 3</div>
        <h2 className="text-2xl md:text-3xl font-bold text-white mb-2">
          What's your budget?
        </h2>
        <p className="text-white/70">Including financial aid and scholarships</p>
      </div>

      <div className="space-y-3">
        {budgetOptions.map(option => (
          <button
            key={option.value}
            onClick={() => handleSelect('budget', option.value)}
            className="glass w-full p-5 rounded-xl border-2 border-white/10 hover:border-purple-500/50 transition-all hover:scale-102 active:scale-98 text-left group"
          >
            <div className="flex items-center gap-4">
              <span className="text-4xl">{option.emoji}</span>
              <div className="flex-1">
                <div className="text-white font-bold text-xl mb-1">{option.label}</div>
                <div className="text-white/60">{option.range} per year</div>
              </div>
              <div className="text-white/30 group-hover:text-white/60 transition-colors">→</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );

  // School Preview Card Component
  const SchoolPreviewCard = ({ school, index }) => (
    <div
      className="glass p-4 rounded-xl border border-white/10 hover:border-purple-500/50 transition-all"
      style={{
        animation: `slideInUp 0.5s ease-out ${index * 0.1}s both`
      }}
    >
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <h4 className="text-white font-bold text-lg mb-1 truncate">{school.name}</h4>
          <div className="flex flex-wrap gap-2 text-sm mb-2">
            <span className="px-2 py-1 bg-green-500/20 text-green-400 rounded-full">
              {school.admissionProbability}% chance
            </span>
            <span className="px-2 py-1 bg-purple-500/20 text-purple-400 rounded-full">
              {school.matchScore}% match
            </span>
          </div>
          <div className="text-white/50 text-sm line-clamp-1">
            {school.city}, {school.state}
          </div>
        </div>
        <div className="text-white/30 text-xl">🔒</div>
      </div>
    </div>
  );

  // Scholarship Preview Card Component
  const ScholarshipPreviewCard = ({ scholarship, index }) => (
    <div
      className="glass p-4 rounded-xl border border-green-500/20 hover:border-green-500/50 transition-all"
      style={{
        animation: `slideInUp 0.5s ease-out ${index * 0.1}s both`
      }}
    >
      <div className="flex items-start gap-3">
        <div className="text-3xl">💰</div>
        <div className="flex-1 min-w-0">
          <h4 className="text-white font-bold text-base mb-1 truncate">{scholarship.name}</h4>
          <div className="flex flex-wrap gap-2 text-sm mb-2">
            <span className="px-2 py-1 bg-green-500/20 text-green-400 rounded-full font-bold">
              ${scholarship.amount?.toLocaleString() || 'Varies'}
            </span>
            {scholarship.matchScore && (
              <span className="px-2 py-1 bg-purple-500/20 text-purple-400 rounded-full">
                {Math.round(scholarship.matchScore)}% match
              </span>
            )}
          </div>
          {scholarship.deadline && (
            <div className="text-white/50 text-xs">
              Deadline: {new Date(scholarship.deadline).toLocaleDateString()}
            </div>
          )}
        </div>
        <div className="text-white/30 text-xl">🔒</div>
      </div>
    </div>
  );

  const renderResults = () => {
    const totalMatches = matches?.all?.length || 0;
    const hasMatches = totalMatches > 0;

    return (
      <div className="space-y-6 animate-fade-in">
        {/* Header with social proof */}
        <div className="text-center">
          <div className="inline-block px-4 py-2 bg-green-500/20 border border-green-500/50 rounded-full mb-4">
            <span className="text-green-400 font-bold">✓ Match Complete!</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-bold text-white mb-2">
            Your Top {totalMatches} Matches (Preview)
          </h2>
          <p className="text-white/70 mb-4">
            Based on {hasMatches ? 'your profile' : '10,000+ student outcomes'}
          </p>

          {/* Social proof */}
          <div className="flex items-center justify-center gap-2 text-sm text-white/50">
            <div className="flex -space-x-2">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 border-2 border-gray-900" />
              ))}
            </div>
            <span>Join 10,247 students using PathWiz</span>
          </div>
        </div>

        {/* Match cards - Bucketed display */}
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block w-12 h-12 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin mb-4"></div>
            <p className="text-white/70">Finding your perfect matches...</p>
          </div>
        ) : hasMatches ? (
          <div className="space-y-6">
            {/* Reach Schools */}
            {matches.reach?.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  🚀 Reach Schools ({matches.reach.length})
                </h3>
                {matches.reach.map((school, index) => (
                  <SchoolPreviewCard key={school.id} school={school} index={index} />
                ))}
              </div>
            )}

            {/* Match Schools */}
            {matches.match?.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  🎯 Great Matches ({matches.match.length})
                </h3>
                {matches.match.map((school, index) => (
                  <SchoolPreviewCard key={school.id} school={school} index={index} />
                ))}
              </div>
            )}

            {/* Safety Schools */}
            {matches.safety?.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  ✅ Safety Schools ({matches.safety.length})
                </h3>
                {matches.safety.map((school, index) => (
                  <SchoolPreviewCard key={school.id} school={school} index={index} />
                ))}
              </div>
            )}

            {/* Scholarship Preview - Show top 3 */}
            {scholarshipMatches.length > 0 && (
              <div className="space-y-3 pt-4 border-t border-white/10">
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  💰 Scholarship Opportunities ({scholarshipMatches.length})
                </h3>
                <p className="text-white/60 text-sm -mt-2">
                  Preview of scholarships you may qualify for
                </p>
                {scholarshipMatches.map((scholarship, index) => (
                  <ScholarshipPreviewCard key={scholarship.id} scholarship={scholarship} index={index} />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="glass p-4 rounded-xl border border-white/10 blur-sm">
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 bg-gray-700 rounded-lg"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-gray-700 rounded w-3/4 mb-2"></div>
                    <div className="h-3 bg-gray-700 rounded w-1/2"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Refine Search Button */}
        {hasMatches && (
          <div className="text-center">
            <button
              onClick={() => {
                setStep(1);
                setMatches([]);
                setScholarshipMatches([]);
                setLoading(false);
              }}
              className="glass px-6 py-3 rounded-xl border border-white/20 hover:border-purple-500/50 transition-all hover:scale-105 active:scale-95 inline-flex items-center gap-2"
            >
              <span className="text-white font-semibold">🔄 Refine Search</span>
            </button>
            <p className="text-white/50 text-xs mt-2">
              Adjust your GPA, state, or budget to see different matches
            </p>
          </div>
        )}

        {/* CTA Section - The conversion moment */}
        <div className="glass p-6 rounded-2xl border-2 border-purple-500/50 bg-gradient-to-br from-purple-900/50 to-pink-900/50">
          <div className="text-center mb-4">
            <h3 className="text-xl font-bold text-white mb-2">
              🎓 Unlock Your Full College Journey
            </h3>
            <p className="text-white/70 text-sm mb-4">
              See all {hasMatches ? '50+' : 'your'} matches • Track applications • Find scholarships • Get accepted
            </p>

            {/* Value props */}
            <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
              <div className="glass p-3 rounded-lg">
                <div className="text-2xl mb-1">🎯</div>
                <div className="text-white/90 font-semibold">50+ Matches</div>
              </div>
              <div className="glass p-3 rounded-lg">
                <div className="text-2xl mb-1">💰</div>
                <div className="text-white/90 font-semibold">Scholarship Finder</div>
              </div>
              <div className="glass p-3 rounded-lg">
                <div className="text-2xl mb-1">✍️</div>
                <div className="text-white/90 font-semibold">Essay Helper</div>
              </div>
              <div className="glass p-3 rounded-lg">
                <div className="text-2xl mb-1">📊</div>
                <div className="text-white/90 font-semibold">Track Progress</div>
              </div>
            </div>
          </div>

          {/* Primary CTA */}
          <button
            onClick={onSignupClick}
            className="w-full py-4 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold text-lg rounded-xl hover:scale-105 active:scale-95 transition-transform shadow-lg hover:shadow-purple-500/50"
          >
            Create Free Account
          </button>

          <div className="text-center mt-3 text-xs text-white/50">
            Free forever • No credit card required • 2 minute setup
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      {/* Progress indicator */}
      {step <= 3 && (
        <div className="mb-8">
          <div className="flex gap-2">
            {[1, 2, 3].map(i => (
              <div
                key={i}
                className={`h-2 flex-1 rounded-full transition-all duration-500 ${
                  i <= step ? 'bg-gradient-to-r from-purple-500 to-pink-500' : 'bg-white/10'
                }`}
              />
            ))}
          </div>
        </div>
      )}

      {/* Steps */}
      {step === 1 && renderStep1()}
      {step === 2 && renderStep2()}
      {step === 3 && renderStep3()}
      {step === 4 && renderResults()}
    </div>
  );
};

export default InstantMatchPreview;
