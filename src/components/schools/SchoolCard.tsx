/**
 * SchoolCard Component
 *
 * Displays comprehensive school information in a card format with:
 * - Classification badge (Safety/Match/Reach)
 * - Scholarship count badge
 * - Admission probability with data-driven indicator
 * - Smart tuition display (in-state/out-of-state)
 * - Academic metrics and percentiles
 * - Smart analytics and personalized reasons
 * - Next steps with optional links
 * - Add to Applications action button
 *
 * Features glassmorphism styling optimized for dark backgrounds.
 *
 * @component
 * @example
 * ```tsx
 * <SchoolCard
 *   school={schoolData}
 *   studentData={{ homeState: 'MA', gpa: '3.8', satScore: '1300', major: 'CS' }}
 *   getScholarshipsCount={(name, data) => 5}
 *   computePercentiles={(student, school) => ({ gpaPercentile: 65, satPercentile: 70 })}
 *   onCardClick={(school) => setSelectedSchool(school)}
 *   onAddToApplications={(school, insights) => handleAdd(school, insights)}
 * />
 * ```
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import type { SchoolCardProps, School } from './SchoolCard.types';
import { getSchoolRecommendation } from '../../services/recommendations/recommendationEngine';
import RecommendationBadge from '../recommendations/RecommendationBadge';
import { useSchoolEarnings } from '../../hooks/useSchoolEarnings';

/**
 * SchoolCard Component
 */
export const SchoolCard: React.FC<SchoolCardProps> = ({
  school,
  studentData,
  getScholarshipsCount,
  computePercentiles,
  onCardClick,
  onAddToApplications,
  generateInsights,
  isFirst = false,
  studentMajor,
  prefetchedEarnings
}) => {
  const navigate = useNavigate();
  // Calculate scholarship count
  const scholarshipCount = getScholarshipsCount?.(school.name, studentData) || 0;

  const resolvedMajor = studentMajor || studentData.major;
  const rawScorecardId =
    (school as any).college_scorecard_id ||
    (school as any).scorecard_id ||
    '';
  const scorecardId =
    rawScorecardId ||
    (typeof (school as any).id === 'string' && (school as any).id.startsWith('school-')
      ? (school as any).id.replace('school-', '')
      : '');

  const shouldFetchEarnings = !prefetchedEarnings && !!resolvedMajor && !!scorecardId;
  const schoolId = (school as any).id || school.name;

  const { earnings, isLoading: earningsLoading } = useSchoolEarnings(
    shouldFetchEarnings ? schoolId : undefined,
    shouldFetchEarnings ? scorecardId : undefined,
    shouldFetchEarnings ? resolvedMajor : undefined
  );

  if (import.meta.env.DEV) {
    console.log('SchoolCard debug:', {
      studentMajor,
      studentDataMajor: studentData?.major,
      resolvedMajor,
      scorecardId,
      shouldFetchEarnings,
      prefetchedEarnings,
      earnings
    });
  }

  const displayEarnings =
    prefetchedEarnings ||
    (earnings
      ? {
          medianEarnings1yr: earnings.medianEarnings1yr,
          medianEarnings4yr: earnings.medianEarnings4yr,
          medianEarnings5yr: earnings.medianEarnings5yr,
          isLoading: earningsLoading,
        }
      : null);

  const earningsValue =
    displayEarnings?.medianEarnings5yr ||
    displayEarnings?.medianEarnings4yr ||
    displayEarnings?.medianEarnings1yr;
  const earningsIsLoading = displayEarnings?.isLoading ?? earningsLoading;

  // Determine if student is in-state
  const isInState = studentData.homeState === school.stateCode;

  // Handle card click
  const handleCardClick = () => {
    onCardClick?.(school);
  };

  // Handle Add to Applications click
  const handleAddToApplications = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onAddToApplications && generateInsights) {
      const insights = generateInsights(school, studentData.major || 'Undecided');
      onAddToApplications(school, insights);
    }
  };

  // Calculate percentiles if function provided
  let percentiles: { gpaPercentile?: number; satPercentile?: number; overallPercentile?: number } | null = null;
  try {
    if (computePercentiles) {
      const gpa = parseFloat(String(studentData.gpa || 0));
      let satScore = parseInt(String(studentData.satScore || 0));

      // Convert ACT to SAT if needed
      if (!satScore && studentData.actScore) {
        const actScore = parseInt(String(studentData.actScore));
        satScore = Math.round(actScore * 40 + 600);
      }

      percentiles = computePercentiles({ gpa, satScore }, school);
    }
  } catch (e) {
    // Silently fail - metrics section won't render
  }

  // Get acceptance rate (with fallback to ar field)
  const acceptanceRate = school.acceptanceRate || school.ar || 50;

  // Calculate admission chance
  const admissionChance = Math.round(school.admissionProbability || 0);

  // Generate recommendation using the engine
  const recommendation = getSchoolRecommendation(
    {
      name: school.name,
      admissionProbability: school.admissionProbability,
      matchScore: (school as any).matchScore, // matchScore is added by ResultsPage
      acceptanceRate: acceptanceRate,
    },
    {
      gpa: parseFloat(String(studentData.gpa || 0)),
      satScore: parseInt(String(studentData.satScore || 0)),
    }
  );

  return (
    <div
      onClick={handleCardClick}
      data-testid="school-card"
      className={`relative overflow-visible bg-white/5 rounded-2xl p-4 sm:p-6 backdrop-blur-xl border border-white/30 shadow-2xl shadow-black/20 hover:bg-white/20 hover:scale-[1.01] transition-all cursor-pointer ${
        isFirst ? 'school-card' : ''
      }`}
    >
      {/* Classification Badge - Top Left */}
      {school.classification && (
        <div className="absolute top-2 left-2 z-10">
          <div
            className={`bg-gradient-to-br ${school.classification.color} text-white px-3 py-2 rounded-xl font-bold shadow-xl text-xs sm:text-sm flex items-center gap-1`}
          >
            {school.classification.icon && <span>{school.classification.icon}</span>}
            <span>{school.classification.label}</span>
          </div>
        </div>
      )}

      {/* Scholarship Badge - Top Right */}
      {scholarshipCount > 0 && (
        <div className="absolute top-2 right-2 z-10">
          <div className="bg-gradient-to-br from-yellow-500 to-amber-600 text-white px-3 py-2 rounded-xl font-bold shadow-xl text-xs sm:text-sm flex items-center gap-1">
            <span>🎓</span>
            <span>
              {scholarshipCount} {scholarshipCount === 1 ? 'scholarship' : 'scholarships'}
            </span>
          </div>
        </div>
      )}

      {/* Earnings Badge */}
      <div className={`absolute ${scholarshipCount > 0 ? 'top-12' : 'top-2'} right-2 z-10`}>
        {earningsIsLoading ? (
          <div className="bg-white/20 px-3 py-2 rounded-xl animate-pulse">
            <div className="h-4 w-16 bg-white/30 rounded"></div>
          </div>
        ) : earningsValue ? (
          <div className="bg-gradient-to-br from-green-500 to-emerald-600 text-white px-3 py-2 rounded-xl font-bold shadow-xl text-xs sm:text-sm flex items-center gap-1">
            <span>💰</span>
            <span>${Math.round(earningsValue / 1000)}K</span>
          </div>
        ) : resolvedMajor ? (
          <div
            title="Program earnings data not available for this school"
            className="bg-white/10 text-white/60 px-3 py-2 rounded-xl text-[10px] sm:text-xs font-medium border border-white/20"
          >
            Earnings data unavailable
          </div>
        ) : (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              navigate('/profile-enhance');
            }}
            className="bg-white/10 text-white/60 px-3 py-2 rounded-xl text-[10px] sm:text-xs font-medium border border-white/20 hover:text-white/80 hover:border-white/40 transition-colors"
          >
            Set major for earnings
          </button>
        )}
      </div>

      {/* School Info */}
      <div className="pt-12 pb-2">
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-lg sm:text-xl font-bold text-white">{school.name}</h3>
          {school.admissionProbability !== undefined && (
            <div className="flex flex-col items-end gap-1">
              {/* Percentage with Badge */}
              <div className="flex items-center gap-2">
                <div
                  className={`text-2xl font-bold text-white px-3 py-1 rounded-lg ${
                    school.prediction?.isDataDriven
                      ? 'bg-gradient-to-br from-green-500/40 to-emerald-500/40 border-2 border-green-400/70 shadow-lg shadow-green-500/20'
                      : 'bg-white/20'
                  }`}
                >
                  {Math.round(school.admissionProbability)}%
                </div>
              </div>

              {/* Insight Text */}
              {school.prediction?.isDataDriven && school.prediction?.insight && (
                <div className="text-xs text-white/80 italic text-right">{school.prediction.insight}</div>
              )}
            </div>
          )}
        </div>
        <p className="text-white/70 text-sm">{school.location}</p>

        {/* Tuition Display */}
        {school.stateCode && school.tuitionInState && school.tuitionOutState && (
          <div className="mt-2 flex items-center gap-2">
            {isInState ? (
              // In-state student
              <div className="text-green-400 font-semibold text-sm">
                💰 ${school.tuitionInState.toLocaleString()} tuition
              </div>
            ) : school.type?.toLowerCase() === 'public' ? (
              // Out-of-state student at public school
              <div className="flex items-center gap-2">
                <div className="text-white/60 text-sm line-through">
                  ${school.tuitionInState.toLocaleString()}
                </div>
                <div className="text-orange-400 font-semibold text-sm">
                  ${school.tuitionOutState.toLocaleString()} (out-of-state)
                </div>
              </div>
            ) : (
              // Private school (same rate for all)
              <div className="text-white/80 text-sm">
                💰 ${school.tuitionInState.toLocaleString()} tuition
              </div>
            )}
          </div>
        )}
      </div>

      {/* Compact Metrics Line */}
      {percentiles && (
        <div className="mt-2 text-[11px] sm:text-xs text-white/70 flex items-center gap-2 flex-wrap">
          <span>📈</span>
          <span>
            AR {acceptanceRate}% · GPA pct {percentiles.gpaPercentile ?? '?'} · SAT pct{' '}
            {percentiles.satPercentile ?? '?'} · Chance {admissionChance}%
            {resolvedMajor && earningsIsLoading && (
              <>
                {' '}
                · <span className="animate-pulse">Loading earnings...</span>
              </>
            )}
            {resolvedMajor && !earningsIsLoading && earningsValue && (
              <>
                {' '}
                · <span className="text-green-400">{resolvedMajor}: ${Math.round(earningsValue / 1000)}K</span>
              </>
            )}
          </span>
        </div>
      )}

      {/* Recommendation Badge - "Should I Apply?" - Shows on ALL cards */}
      <div className="mt-4">
        <RecommendationBadge recommendation={recommendation} />
      </div>

      {/* Smart Analytics Section */}
      {school.smartExplanation && (
        <div className="mt-4 space-y-3">
          <div className="p-3 bg-white/10 rounded-lg">
            <h5 className="font-semibold text-white mb-2 flex items-center gap-2">
              <span>📊</span> Smart Analysis
            </h5>
            <p className="text-white/80 text-sm leading-relaxed">{school.smartExplanation}</p>
          </div>

          {school.personalizedReasons && school.personalizedReasons.length > 0 && (
            <div className="p-3 bg-white/10 rounded-lg">
              <h5 className="font-semibold text-white mb-2">💡 Why This School</h5>
              <ul className="space-y-1 text-white/80 text-sm">
                {school.personalizedReasons.map((reason, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-blue-400 mt-1">•</span>
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {school.nextSteps && school.nextSteps.length > 0 && (
            <div className="p-3 bg-white/10 rounded-lg">
              <h5 className="font-semibold text-white mb-2">📋 Next Steps</h5>
              <ul className="space-y-1 text-white/80 text-sm">
                {school.nextSteps.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-green-400 mt-1">✓</span>
                    {step.type === 'link' ? (
                      <a
                        href={step.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-400 hover:text-blue-300 underline"
                      >
                        {step.text}
                      </a>
                    ) : (
                      <span>{step.text}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Action Button */}
      <div className="mt-4 pt-4 border-t border-white/20">
        <button
          onClick={handleAddToApplications}
          data-testid="add-to-applications"
          className="w-full py-3 px-4 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg font-semibold hover:from-purple-600 hover:to-pink-600 transition-all touch-target"
        >
          ➕ Add to Applications
        </button>
      </div>
    </div>
  );
};
