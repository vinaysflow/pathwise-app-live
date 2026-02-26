import React, { useState, useEffect } from 'react';
import { ScholarshipService } from '../services/scholarships/ScholarshipService';
import { ScholarshipMatchingService } from '../services/scholarships/ScholarshipMatchingService';
import { ApplicationsService } from '../services/applications/ApplicationsService';
import { SchoolService } from '../services/schools/SchoolService';
import { useAuth } from '../contexts/AuthContext';
import { useProfile } from '../hooks/useProfile';
import EmptyState from '../components/ui/EmptyState';
import { useFeatureGate } from '../hooks/useFeatureGate';
import { UpgradeModal } from '../components/UpgradeModal';
import { useNavigate } from 'react-router-dom';

const devLog = (...args) => { if (import.meta.env.DEV) devLog(...args); };

/**
 * Scholarships Page - Find and track scholarship opportunities
 *
 * NOW ENHANCED: Uses matching algorithm with major/school/tuition filtering
 */

const ScholarshipsPage = () => {
  const { user, profile } = useAuth();
  const { profile: normalizedProfile } = useProfile();
  const navigate = useNavigate();
  const [matchedBundle, setMatchedBundle] = useState(null);
  const [allScholarships, setAllScholarships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [showUpgrade, setShowUpgrade] = useState(false);
  const { limits, isPremium } = useFeatureGate();

  // Fetch scholarships and run matching algorithm on mount
  useEffect(() => {
    const fetchAndMatchScholarships = async () => {
      try {
        devLog('📚 ScholarshipsPage: Fetching scholarships...');
        setLoading(true);

        // 1. Fetch all scholarships
        const scholarships = await ScholarshipService.getAll();
        devLog('✅ Got', scholarships.length, 'scholarships');
        setAllScholarships(scholarships);

        // 2. Get student profile (from AuthContext or useProfile)
        const hasNormalizedProfile = !!normalizedProfile?._raw;
        const fallbackProfile = profile || {};
        const rawProfile = hasNormalizedProfile ? normalizedProfile._raw || {} : fallbackProfile;
        const { _raw: _rawProfile, ...normalizedFields } = hasNormalizedProfile ? normalizedProfile : fallbackProfile;
        const resolvedMajor = hasNormalizedProfile
          ? normalizedFields.major
          : fallbackProfile.specific_major || fallbackProfile.major;
        const resolvedHomeState = hasNormalizedProfile
          ? normalizedFields.homeState
          : fallbackProfile.state || fallbackProfile.homeState;

        devLog('✅ Loaded profile for matching:', {
          hasGPA: !!normalizedFields?.gpa,
          hasMajor: !!resolvedMajor,
          hasState: !!resolvedHomeState
        });

        if (!hasNormalizedProfile && !profile) {
          devLog('⚠️ No profile found - showing all scholarships');
          setMatchedBundle({
            likelyAid: { total: 0, items: [] },
            priorityApplications: { total: 0, items: [] },
            reachOpportunities: { total: 0, items: [] },
            allMatches: scholarships.map(s => ({ scholarship: s, eligible: true, reasons: [], tags: [] }))
          });
          setError(null);
          return;
        }

        // 3. Fetch student's applications
        let applications = [];
        let selectedSchools = [];
        if (user?.id) {
          applications = await ApplicationsService.getAll(user.id);
          devLog('✅ Got', applications.length, 'applications');

          // 4. Enrich applications with school details
          if (applications.length > 0) {
            const schoolIds = [...new Set(applications.map(app => app.school_id))];
            const schools = await Promise.all(
              schoolIds.map(id => SchoolService.getById(id).catch(() => null))
            );

            selectedSchools = schools.filter(Boolean).map(school => ({
              id: school.id,
              name: school.name,
              state: school.state
            }));

            devLog('✅ Enriched with', selectedSchools.length, 'school details');
          }
        }

        // 5. Build complete profile for matching
        // Adapt profile fields to match ScholarshipMatchingService expectations
        const budgetSource = rawProfile.budget ?? normalizedFields.budget;
        const incomeSource = rawProfile.family_income ?? rawProfile.familyIncome ?? normalizedFields.familyIncome;

        const completeProfile = {
          ...rawProfile,
          ...normalizedFields,
          // Add field aliases for compatibility
          major: resolvedMajor,
          homeState: resolvedHomeState,
          // Convert string budget to number (rough estimates)
          budgetAmount: budgetSource === 'low' ? 10000 :
                       budgetSource === 'medium' ? 25000 :
                       budgetSource === 'high' ? 50000 :
                       (typeof budgetSource === 'number' ? budgetSource : 25000),
          // Parse family income string to number (use midpoint)
          familyIncomeAmount: (() => {
            const income = incomeSource;
            if (typeof income === 'number') return income;
            if (typeof income === 'string') {
              if (income.includes('-')) {
                const [low, high] = income.split('-').map(s => parseInt(s.replace(/[^0-9]/g, '')));
                return (low + high) / 2;
              }
              return parseInt(income.replace(/[^0-9]/g, '')) || 50000;
            }
            return 50000; // Default
          })(),
          selectedSchools,
          applications: applications.map(app => ({
            school_id: app.school_id,
            school_name: selectedSchools.find(s => s.id === app.school_id)?.name || 'Unknown',
            status: app.status
          }))
        };

        devLog('🎯 Running matching algorithm with profile:', {
          major: completeProfile.major || completeProfile.specific_major,
          homeState: completeProfile.homeState || completeProfile.state,
          schools: selectedSchools.length,
          gpa: completeProfile.gpa,
          allProfileKeys: Object.keys(completeProfile)
        });
        devLog('🔍 Full profile for debugging:', completeProfile);

        // 6. Run matching algorithm
        const bundle = ScholarshipMatchingService.matchToProfile(
          completeProfile,
          scholarships
        );

        // Add allMatches if not present (for backward compatibility)
        if (!bundle.allMatches) {
          bundle.allMatches = [
            ...bundle.likelyAid.items,
            ...bundle.priorityApplications.items,
            ...bundle.reachOpportunities.items
          ];
        }

        devLog('✅ Matching complete:', {
          likelyAid: bundle.likelyAid.items.length,
          priority: bundle.priorityApplications.items.length,
          reach: bundle.reachOpportunities.items.length,
          total: bundle.allMatches.length
        });
        devLog('📊 Bundle details:', {
          likelyTotal: bundle.likelyAid.total,
          priorityTotal: bundle.priorityApplications.total,
          reachTotal: bundle.reachOpportunities.total,
          sampleScholarship: bundle.allMatches[0]
        });

        setMatchedBundle(bundle);
        setError(null);

      } catch (err) {
        console.error('❌ ScholarshipsPage: Error:', err);
        setError('Failed to load scholarships. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchAndMatchScholarships();
  }, [user, profile]);

  // Get scholarships for display based on active category and search
  const getDisplayScholarships = () => {
    if (!matchedBundle) return [];

    let scholarships = [];

    if (activeCategory === 'all') {
      scholarships = matchedBundle.allMatches.map(m => m.scholarship);
    } else if (activeCategory === 'likely') {
      scholarships = matchedBundle.likelyAid.items.map(m => m.scholarship);
    } else if (activeCategory === 'priority') {
      scholarships = matchedBundle.priorityApplications.items.map(m => m.scholarship);
    } else if (activeCategory === 'reach') {
      scholarships = matchedBundle.reachOpportunities.items.map(m => m.scholarship);
    }

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      scholarships = scholarships.filter(s =>
        s.name?.toLowerCase().includes(query) ||
        s.description?.toLowerCase().includes(query) ||
        s.organization?.toLowerCase().includes(query)
      );
    }

    return scholarships;
  };

  // Handler for category change
  const handleCategoryChange = (category) => {
    setActiveCategory(category);
  };

  const displayScholarships = getDisplayScholarships();
  const isLimited = !isPremium && displayScholarships.length > limits.scholarships;
  const visibleScholarships = isPremium
    ? displayScholarships
    : displayScholarships.slice(0, limits.scholarships);

  // Format amount for display
  const formatAmount = (scholarship) => {
    if (scholarship.amount_min && scholarship.amount_max) {
      if (scholarship.amount_min === scholarship.amount_max) {
        return `$${(scholarship.amount_min / 1000).toFixed(0)}k`;
      }
      return `$${(scholarship.amount_min / 1000).toFixed(0)}k - $${(scholarship.amount_max / 1000).toFixed(0)}k`;
    }
    if (scholarship.amount_min) {
      return `Up to $${(scholarship.amount_min / 1000).toFixed(0)}k`;
    }
    return 'Amount varies';
  };

  // Format deadline for display
  const formatDeadline = (deadline) => {
    if (!deadline) return 'Rolling';
    try {
      const date = new Date(deadline);
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } catch {
      return deadline;
    }
  };

  if (loading) {
    return (
      <div className="fade-in flex items-center justify-center min-h-[60vh]">
        <div className="glass rounded-xl p-8 text-center">
          <div className="animate-spin text-6xl mb-4">⏳</div>
          <p className="text-white text-lg">Loading scholarships...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="fade-in">
        <div className="glass rounded-xl p-8 text-center">
          <div className="text-6xl mb-4">⚠️</div>
          <p className="text-white text-lg mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-white text-purple-600 rounded-lg font-medium hover:bg-white/90 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in">
      <UpgradeModal
        isOpen={showUpgrade}
        onClose={() => setShowUpgrade(false)}
        feature="scholarships"
        currentCount={displayScholarships.length}
        limit={limits.scholarships}
      />
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-white mb-2">Scholarships</h1>
        <p className="text-white/70">
          {matchedBundle ? (
            <>Personalized matches • {matchedBundle.allMatches.length} scholarships analyzed</>
          ) : (
            <>Browse scholarships • Find funding for your education</>
          )}
        </p>
      </div>

      {/* Disclaimer */}
      <div className="glass rounded-xl p-4 mb-6 border-2 border-yellow-500/30 bg-yellow-500/5">
        <div className="flex items-start gap-3">
          <div className="text-2xl">⚠️</div>
          <div className="flex-1">
            <h3 className="text-white font-semibold mb-1">Important Notice</h3>
            <p className="text-white/80 text-sm">
              These scholarship matches are personalized suggestions based on your profile.
              <strong className="text-white"> Always verify eligibility requirements, deadlines, and application details</strong> on the official scholarship website before applying.
              We are not responsible for accuracy of matches or scholarship information.
            </p>
          </div>
        </div>
      </div>

      {matchedBundle && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div
            className={`glass rounded-xl p-6 cursor-pointer transition-all ${activeCategory === 'likely' ? 'ring-2 ring-green-400' : 'hover:bg-white/10'}`}
            onClick={() => handleCategoryChange('likely')}
          >
            <div className="text-3xl mb-2">🎯</div>
            <div className="text-3xl font-bold text-white mb-1">
              ${(matchedBundle.likelyAid.total / 1000).toFixed(0)}k
            </div>
            <div className="text-white/70 text-sm">Likely Aid ({matchedBundle.likelyAid.items.length})</div>
          </div>
          <div
            className={`glass rounded-xl p-6 cursor-pointer transition-all ${activeCategory === 'priority' ? 'ring-2 ring-blue-400' : 'hover:bg-white/10'}`}
            onClick={() => handleCategoryChange('priority')}
          >
            <div className="text-3xl mb-2">⭐</div>
            <div className="text-3xl font-bold text-white mb-1">
              ${(matchedBundle.priorityApplications.total / 1000).toFixed(0)}k
            </div>
            <div className="text-white/70 text-sm">Priority ({matchedBundle.priorityApplications.items.length})</div>
          </div>
          <div
            className={`glass rounded-xl p-6 cursor-pointer transition-all ${activeCategory === 'reach' ? 'ring-2 ring-purple-400' : 'hover:bg-white/10'}`}
            onClick={() => handleCategoryChange('reach')}
          >
            <div className="text-3xl mb-2">🚀</div>
            <div className="text-3xl font-bold text-white mb-1">
              ${(matchedBundle.reachOpportunities.total / 1000).toFixed(0)}k
            </div>
            <div className="text-white/70 text-sm">Reach ({matchedBundle.reachOpportunities.items.length})</div>
          </div>
        </div>
      )}

      {/* Category Tabs */}
      {matchedBundle && (
        <div className="flex gap-2 mb-6 overflow-x-auto">
          <button
            onClick={() => handleCategoryChange('all')}
            className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
              activeCategory === 'all'
                ? 'bg-white text-purple-600'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            All ({matchedBundle.allMatches.length})
          </button>
          <button
            onClick={() => handleCategoryChange('likely')}
            className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
              activeCategory === 'likely'
                ? 'bg-green-500 text-white'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            🎯 Likely Aid ({matchedBundle.likelyAid.items.length})
          </button>
          <button
            onClick={() => handleCategoryChange('priority')}
            className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
              activeCategory === 'priority'
                ? 'bg-blue-500 text-white'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            ⭐ Priority ({matchedBundle.priorityApplications.items.length})
          </button>
          <button
            onClick={() => handleCategoryChange('reach')}
            className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
              activeCategory === 'reach'
                ? 'bg-purple-500 text-white'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            🚀 Reach ({matchedBundle.reachOpportunities.items.length})
          </button>
        </div>
      )}

      <div className="glass rounded-xl p-4 mb-6">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search scholarships by name, organization, or description..."
          className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/50"
        />
      </div>

      <div className="glass rounded-xl p-6">
        <h2 className="text-xl font-bold text-white mb-6">
          {activeCategory === 'all' && 'All Scholarships'}
          {activeCategory === 'likely' && '🎯 Likely Aid - High Probability'}
          {activeCategory === 'priority' && '⭐ Priority Applications - Worth Your Time'}
          {activeCategory === 'reach' && '🚀 Reach Opportunities - Dream Big'}
          {' '}({displayScholarships.length})
        </h2>

        {isLimited && (
          <div className="mb-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/5 p-4">
            <div className="text-sm text-white/70">
              Free plan shows the first {limits.scholarships} scholarships. Upgrade to unlock all matches.
            </div>
            <button
              type="button"
              onClick={() => setShowUpgrade(true)}
              className="px-4 py-2 rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 text-white text-sm font-semibold hover:from-purple-600 hover:to-pink-600 transition-all"
            >
              Upgrade to Premium
            </button>
          </div>
        )}

        {visibleScholarships.length === 0 ? (
          searchQuery ? (
            <EmptyState
              type="scholarships"
              title="No Scholarships Found"
              description="Try adjusting your search criteria or browse all scholarships"
              actionText="Clear Search"
              onAction={() => setSearchQuery('')}
              tips={[
                'Use broader search terms',
                'Check different categories',
                'Remove filters to see more results'
              ]}
            />
          ) : (
            <EmptyState
              type="scholarships"
              onAction={() => navigate('/profile-enhance')}
            />
          )
        ) : (
          <div className="space-y-4">
            {visibleScholarships.slice(0, 50).map((scholarship, idx) => {
              const matchInfo = matchedBundle?.allMatches.find(m => m.scholarship.id === scholarship.id);
              const tags = matchInfo?.tags || [];

              return (
                <div key={scholarship.id || idx} className="bg-white/5 rounded-lg p-4 hover:bg-white/10 transition-colors">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h3 className="text-white font-semibold mb-1">{scholarship.name}</h3>
                      {scholarship.organization && (
                        <p className="text-white/50 text-sm mb-2">{scholarship.organization}</p>
                      )}
                      {scholarship.description && (
                        <p className="text-white/70 text-sm mb-3 line-clamp-2">{scholarship.description}</p>
                      )}

                      {tags.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-3">
                          {tags.map((tag, i) => (
                            <span
                              key={i}
                              className="px-2 py-1 bg-gradient-to-r from-purple-500/30 to-pink-500/30 text-white rounded text-xs font-medium"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-4 text-white/60 text-sm">
                        <span>💰 {formatAmount(scholarship)}</span>
                        {scholarship.deadline && (
                          <span>📅 Deadline: {formatDeadline(scholarship.deadline)}</span>
                        )}
                        {scholarship.effort_level && (
                          <span className="px-2 py-1 bg-blue-500/20 text-blue-200 rounded text-xs">
                            {scholarship.effort_level} effort
                          </span>
                        )}
                        {scholarship.renewable && (
                          <span className="px-2 py-1 bg-green-500/20 text-green-200 rounded text-xs">
                            Renewable
                          </span>
                        )}
                        {!matchInfo?.eligible && (
                          <span className="px-2 py-1 bg-red-500/20 text-red-200 rounded text-xs">
                            Not Eligible
                          </span>
                        )}
                      </div>

                      {matchInfo?.reasons && matchInfo.reasons.length > 0 && (
                        <div className="mt-2 text-red-300 text-xs">
                          ⚠️ {matchInfo.reasons.join(' • ')}
                        </div>
                      )}
                    </div>
                    {scholarship.application_url && (
                      <a
                        href={scholarship.application_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-4 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors text-sm whitespace-nowrap"
                      >
                        Apply
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
            {visibleScholarships.length > 50 && (
              <div className="bg-white/5 rounded-lg p-4 text-center">
                <p className="text-white/70">
                  Showing first 50 of {visibleScholarships.length} results. Use search to narrow down.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ScholarshipsPage;
