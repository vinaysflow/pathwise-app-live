import React from 'react';
import { useNavigate } from 'react-router-dom';

const EnhancementEngagementCard = ({
  totalSchools,
  visibleSchools,
  totalScholarships,
  visibleScholarships,
  userProfile,
  showLimitedResults,
  onEnhanceClick
}) => {
  const navigate = useNavigate();

  // Calculate hidden counts (only if results are actually limited)
  const hiddenSchools = showLimitedResults ? {
    reach: totalSchools.reach - visibleSchools.reach,
    match: totalSchools.match - visibleSchools.match,
    safety: totalSchools.safety - visibleSchools.safety,
    total: (totalSchools.reach + totalSchools.match + totalSchools.safety) -
           (visibleSchools.reach + visibleSchools.match + visibleSchools.safety)
  } : null;

  const hiddenScholarshipsCount = showLimitedResults ? totalScholarships - visibleScholarships : 0;

  // Estimate scholarship value (approximate)
  const estimatedScholarshipValue = hiddenScholarshipsCount * 3500; // ~$3.5K avg per scholarship

  // Detect what's missing in profile
  // ✅ FIX: Handle both profile formats (QuickProfile uses ranges, Enhanced uses single values)
  const hasBasicInfo = userProfile?.gpa_range ||
                       userProfile?.test_score_range ||
                       userProfile?.gpa ||
                       userProfile?.satScore ||
                       userProfile?.sat_score ||
                       userProfile?.actScore ||
                       userProfile?.act_score;
  const needsBasicInfo = !hasBasicInfo;

  // Check if user has enhanced profile data OR has visited enhanced profile page
  const hasEnhancedProfile = userProfile?.enhanced_profile_submitted || (
    (userProfile?.extracurriculars && userProfile.extracurriculars.length > 0) ||
    (userProfile?.demographics && userProfile.demographics !== '') ||
    (userProfile?.awards && userProfile.awards.length > 0)
  );

  // Don't show card if user has both basic info AND enhanced profile
  if (hasBasicInfo && hasEnhancedProfile) {
    return null;
  }

  return (
    <div className="glass p-6 rounded-2xl border-2 border-purple-500/50 bg-gradient-to-br from-purple-900/50 to-pink-900/50 mb-6">
      {/* Header */}
      <div className="flex items-start gap-4 mb-4">
        <div className="text-5xl">🔓</div>
        <div className="flex-1">
          <h3 className="text-2xl font-bold text-white mb-2">
            {needsBasicInfo ? 'Get Better Matches' : 'Unlock More Opportunities'}
          </h3>
          <p className="text-white/70 text-sm">
            {needsBasicInfo
              ? 'Add your GPA and test scores for more accurate matches and better scholarship opportunities'
              : 'Add extracurriculars, awards, and demographics to unlock everything!'}
          </p>
        </div>
      </div>

      {/* Stats - Only show if results are limited */}
      {showLimitedResults && hiddenSchools && (
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-white/10 rounded-xl p-4">
            <div className="text-3xl font-bold text-white">{hiddenSchools.total}</div>
            <div className="text-white/60 text-sm">More Schools Hidden</div>
          </div>
          <div className="bg-white/10 rounded-xl p-4">
            <div className="text-3xl font-bold text-green-400">
              ${(estimatedScholarshipValue / 1000).toFixed(0)}K+
            </div>
            <div className="text-white/60 text-sm">More Scholarship Value</div>
          </div>
        </div>
      )}

      {/* Value Props - Context-aware */}
      <div className="space-y-3 mb-6">
        {needsBasicInfo ? (
          <>
            <div className="flex items-center gap-3 text-white/90">
              <span className="text-xl">📊</span>
              <span className="text-sm">
                <strong>Add GPA:</strong> Get more accurate match predictions
              </span>
            </div>
            <div className="flex items-center gap-3 text-white/90">
              <span className="text-xl">🎯</span>
              <span className="text-sm">
                <strong>Add Test Scores:</strong> Unlock better scholarship matches
              </span>
            </div>
            <div className="flex items-center gap-3 text-white/90">
              <span className="text-xl">💰</span>
              <span className="text-sm">
                <strong>See Value Insights:</strong> Find schools under your budget
              </span>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-3 text-white/90">
              <span className="text-xl">🎯</span>
              <span className="text-sm">
                <strong>Add Activities:</strong> Unlock +25 scholarships (~$95K)
              </span>
            </div>
            <div className="flex items-center gap-3 text-white/90">
              <span className="text-xl">🏆</span>
              <span className="text-sm">
                <strong>Add Awards:</strong> Unlock +10 scholarships (~$45K)
              </span>
            </div>
            <div className="flex items-center gap-3 text-white/90">
              <span className="text-xl">📊</span>
              <span className="text-sm">
                <strong>Add Demographics:</strong> Unlock +15 schools
              </span>
            </div>
          </>
        )}
      </div>

      {/* CTA - Smart routing */}
      <button
        onClick={() => needsBasicInfo ? navigate('/profile-setup') : onEnhanceClick()}
        className="w-full py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold text-lg rounded-xl hover:from-purple-700 hover:to-pink-700 transition-all transform hover:scale-105 shadow-xl"
      >
        {needsBasicInfo ? 'Add Basic Info (2 minutes) →' : 'Enhance Profile (5 minutes) →'}
      </button>

      <div className="text-center mt-3 text-xs text-white/50">
        Optional • Your choice • Skip anytime
      </div>
    </div>
  );
};

export default EnhancementEngagementCard;
