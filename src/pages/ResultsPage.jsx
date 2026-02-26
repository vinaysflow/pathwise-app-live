import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Analytics } from '../services/analytics';
import { useResults } from '../hooks/useResults';
import SchoolSection from '../components/results/SchoolSection';
import SchoolDetailModal from '../components/results/SchoolDetailModal';
import EnhancementEngagementCard from '../components/engagement/EnhancementEngagementCard';
import { UpgradeModal } from '../components/UpgradeModal';
import { useVidFeatureFlag } from '../hooks/useVidFeatureFlag';
import ErrorBoundary from '../components/error/ErrorBoundary';
import VidStrategicAdvisor from '../components/vid/companions/VidStrategicAdvisor';
import VidExecutionCoach from '../components/vid/companions/VidExecutionCoach';

/**
 * Results Page - Matched Schools Display
 *
 * ALPHA DESIGN EXTRACTED:
 * - Layout: Vertical stacked sections (Preferred, Match, Reach, Safety)
 * - Bucket Headers: Emoji + Title
 * - School Cards: Name, location, match score, admission probability, actions
 * - Actions: "Add to Applications", "View Details"
 * - Filter: Hide schools already in applications
 * - Expand/Collapse: Each section shows 3 initially, "Show More" to expand
 *
 * All business logic lives in useResults() hook.
 * Sub-components: SchoolSection, SchoolCard, SchoolDetailModal
 */
const ResultsPage = () => {
  const navigate = useNavigate();
  const { vidEnabled } = useVidFeatureFlag();

  const {
    // Data
    loading, error, userProfile, normalizedProfile,
    displaySchools, totalMatches, displayScholarships,
    totalMatchedSchools, selectedSchool,
    showUpgrade, showLimitedResults, isProfileEnhanced,
    applications, limits, scholarships,
    // Show-more state
    showMoreReach, setShowMoreReach,
    showMoreMatch, setShowMoreMatch,
    showMoreSafety, setShowMoreSafety,
    // Filters
    stateFilter, setStateFilter,
    // Handlers
    handleAddToApplications, handleViewDetails,
    handleCompareSchool, setSelectedSchool,
    setShowUpgrade, loadDataAndMatch,
  } = useResults();

  const hasTrackedRef = React.useRef(false);

  React.useEffect(() => {
    if (!loading && displaySchools && !hasTrackedRef.current) {
      hasTrackedRef.current = true;
      const match = displaySchools.match || [];
      const reach = displaySchools.reach || [];
      const safety = displaySchools.safety || [];
      Analytics.track('Results Page Viewed', {
        school_count: match.length + reach.length + safety.length,
        reach_count: reach.length,
        match_count: match.length,
        safety_count: safety.length,
      });
      Analytics.timeEvent('Results Page Exited');
    }
  }, [loading, displaySchools]);

  React.useEffect(() => {
    return () => {
      Analytics.track('Results Page Exited');
    };
  }, []);

  // Loading state
  if (loading) {
    return (
      <div className="fade-in">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-white mb-2">Your College Matches</h1>
          <p className="text-white/70">Analyzing your profile and matching schools...</p>
        </div>
        <div className="glass rounded-xl p-12 text-center" data-testid="loading-state">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white/70 mx-auto mb-4"></div>
          <p className="text-white/70">Running matching algorithm...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="fade-in">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-white mb-2">Your College Matches</h1>
          <p className="text-white/70">Something went wrong</p>
        </div>
        <div className="glass rounded-xl p-12 text-center" data-testid="error-state">
          <div className="text-red-400 text-5xl mb-4">⚠️</div>
          <h3 className="text-xl font-semibold text-white mb-2">Error</h3>
          <p className="text-white/70 mb-4">{error}</p>
          <div className="flex flex-col md:flex-row gap-3 justify-center">
            <button
              onClick={() => loadDataAndMatch()}
              data-testid="error-retry"
              className="px-6 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-white transition-colors"
            >
              Try Again
            </button>
            <button
              onClick={() => navigate('/profile-setup')}
              className="px-6 py-2 bg-blue-500 hover:bg-blue-600 rounded-lg text-white transition-colors"
            >
              Complete Profile
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in space-y-6">
      <UpgradeModal
        isOpen={showUpgrade}
        onClose={() => setShowUpgrade(false)}
        feature="schools"
        currentCount={applications.length}
        limit={limits.schools}
      />

      {/* Refine Profile Banner - P1.11 */}
      <div className="glass rounded-xl p-4 md:p-6 border-2 border-purple-500/30 bg-gradient-to-r from-purple-500/10 to-pink-500/10">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">✨</span>
              <h3 className="text-lg md:text-xl font-bold text-white">Quick Match Results</h3>
            </div>
            <p className="text-white/70 text-sm md:text-base">
              Want better matches? Add your GPA, test scores, and activities to see more personalized results
            </p>
          </div>
          <button
            onClick={() => navigate('/profile-enhance')}
            className="w-full md:w-auto px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-medium rounded-lg hover:from-purple-600 hover:to-pink-600 transition-all shadow-lg whitespace-nowrap"
          >
            Refine Profile
          </button>
        </div>
      </div>

      {/* Page Header - Mobile Responsive */}
      <div className="text-center">
        <h1 className="text-3xl md:text-4xl font-bold text-white mb-3 md:mb-4">Your College Matches</h1>
        <p className="text-base md:text-xl text-white/80 mb-3">
          Based on your profile, here are your personalized recommendations
        </p>
        <div>
          <span className="inline-block px-4 py-2 bg-white/10 rounded-full text-white font-medium text-sm md:text-base">
            🎯 {totalMatches} schools matched
          </span>
        </div>
      </div>

      {/* State Filter Tabs */}
      {userProfile && userProfile.state && (
        <div className="flex justify-center">
          <div className="glass rounded-lg p-1 inline-flex gap-1">
            <button
              onClick={() => setStateFilter('all')}
              data-testid="state-filter-all"
              className={`px-4 md:px-6 py-2 rounded-md text-sm md:text-base font-medium transition-all ${
                stateFilter === 'all'
                  ? 'bg-purple-500 text-white shadow-lg'
                  : 'text-white/70 hover:text-white hover:bg-white/10'
              }`}
            >
              All States
            </button>
            <button
              onClick={() => setStateFilter('home')}
              data-testid="state-filter-home"
              className={`px-4 md:px-6 py-2 rounded-md text-sm md:text-base font-medium transition-all ${
                stateFilter === 'home'
                  ? 'bg-purple-500 text-white shadow-lg'
                  : 'text-white/70 hover:text-white hover:bg-white/10'
              }`}
            >
              🏠 {userProfile.state} (Home)
            </button>
            <button
              onClick={() => setStateFilter('out-of-state')}
              data-testid="state-filter-out"
              className={`px-4 md:px-6 py-2 rounded-md text-sm md:text-base font-medium transition-all ${
                stateFilter === 'out-of-state'
                  ? 'bg-purple-500 text-white shadow-lg'
                  : 'text-white/70 hover:text-white hover:bg-white/10'
              }`}
            >
              🌎 Out of State
            </button>
          </div>
        </div>
      )}

      {/* No matches */}
      {totalMatches === 0 && (
        <div className="glass rounded-xl p-12 text-center" data-testid="empty-results">
          <div className="text-6xl mb-4">🔍</div>
          <h3 className="text-xl font-semibold text-white mb-2">No Matches Found</h3>
          <p className="text-white/70 mb-6">
            Try adjusting your preferences or updating your profile
          </p>
          <button
            onClick={() => navigate('/profile-setup')}
            className="px-6 py-2 bg-blue-500 hover:bg-blue-600 rounded-lg text-white transition-colors"
          >
            Update Profile
          </button>
        </div>
      )}

      {/* Show engagement card if results are limited */}
      {showLimitedResults && !isProfileEnhanced && (
        <EnhancementEngagementCard
          totalSchools={totalMatchedSchools}
          visibleSchools={{
            reach: displaySchools.reach.length,
            match: displaySchools.match.length,
            safety: displaySchools.safety.length
          }}
          totalScholarships={displayScholarships.length}
          visibleScholarships={displayScholarships.length}
          onEnhanceClick={() => {
            navigate('/profile-enhance');
          }}
        />
      )}

      {/* Match Schools Section */}
      {displaySchools.match.length > 0 && (
        <SchoolSection
          title="🎯 Great Matches"
          description="Schools where you're a competitive applicant"
          schools={displaySchools.match}
          showMore={showMoreMatch}
          setShowMore={setShowMoreMatch}
          onAddToApplications={handleAddToApplications}
          onViewDetails={handleViewDetails}
          onCompare={handleCompareSchool}
          userProfile={userProfile}
          normalizedProfile={normalizedProfile}
          color="yellow"
        />
      )}

      {/* Reach Schools Section */}
      {displaySchools.reach.length > 0 && (
        <SchoolSection
          title="🚀 Reach Schools"
          description="Selective schools - worth the effort!"
          schools={displaySchools.reach}
          showMore={showMoreReach}
          setShowMore={setShowMoreReach}
          onAddToApplications={handleAddToApplications}
          onViewDetails={handleViewDetails}
          onCompare={handleCompareSchool}
          userProfile={userProfile}
          normalizedProfile={normalizedProfile}
          color="red"
        />
      )}

      {/* Safety Schools Section */}
      {displaySchools.safety.length > 0 && (
        <SchoolSection
          title="✅ Safety Schools"
          description="Strong likelihood of admission"
          schools={displaySchools.safety}
          showMore={showMoreSafety}
          setShowMore={setShowMoreSafety}
          onAddToApplications={handleAddToApplications}
          onViewDetails={handleViewDetails}
          onCompare={handleCompareSchool}
          userProfile={userProfile}
          normalizedProfile={normalizedProfile}
          color="green"
        />
      )}

      {/* Bottom Actions */}
      {totalMatches > 0 && (
        <div className="mt-12 text-center space-x-4">
          <button
            onClick={() => navigate('/profile-setup')}
            className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors"
          >
            Update Profile
          </button>
          <button
            onClick={() => navigate('/applications')}
            className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
          >
            View Applications
          </button>
        </div>
      )}

      {/* School Detail Modal */}
      {selectedSchool && (
        <SchoolDetailModal
          school={selectedSchool}
          userProfile={userProfile}
          scholarships={scholarships}
          isOpen={!!selectedSchool}
          onClose={() => setSelectedSchool(null)}
        />
      )}

      {/* Vid AI Counselor — grade-conditional companion */}
      {vidEnabled && (() => {
        const gradeNum = parseInt(normalizedProfile?.grade, 10);
        if (gradeNum === 11) {
          return (
            <ErrorBoundary fallback={null}>
              <VidStrategicAdvisor onAskVid={() => {}} />
            </ErrorBoundary>
          );
        }
        if (gradeNum === 12) {
          return (
            <ErrorBoundary fallback={null}>
              <VidExecutionCoach onAskVid={() => {}} />
            </ErrorBoundary>
          );
        }
        return null;
      })()}
    </div>
  );
};

export default ResultsPage;
