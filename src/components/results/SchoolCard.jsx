import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSchoolEarnings } from '../../hooks/useSchoolEarnings';
import { FitBreakdown } from './FitBreakdown';
import { ClassificationExplainer } from './ClassificationExplainer';
import { MatchFactorBreakdown } from './MatchFactorBreakdown';
import { computeMatchFactors } from '../../services/classification';

/**
 * School Card Component - P1.11 Enhanced
 * Individual school display with scholarship info and mobile-responsive design
 */
const SchoolCard = ({
  school,
  userProfile,
  onAddToApplications,
  onViewDetails,
  onCompare,
  studentMajor,
  prefetchedEarnings
}) => {
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);

  const handleAdd = async () => {
    setAdding(true);
    await onAddToApplications(school);
    setAdding(false);
  };

  // Helper function: Get residency-aware tuition display
  const getTuitionDisplay = () => {
    // Return null if no tuition data
    if (!school.tuition_in_state && !school.tuition_out_state) {
      return null;
    }

    // Determine residency
    const userHomeState = userProfile?.state?.toUpperCase();
    const schoolState = school.state?.toUpperCase();
    const isInState = userHomeState && schoolState && userHomeState === schoolState;

    // Select tuition and label
    let tuition = null;
    let label = 'Tuition';
    let badge = null;

    if (isInState && school.tuition_in_state) {
      tuition = school.tuition_in_state;
      label = 'In-State Tuition';
      badge = <span className="ml-1 text-[10px] px-1.5 py-0.5 bg-blue-500/20 text-blue-300 rounded">In-State</span>;
    } else if (!isInState && school.tuition_out_state) {
      tuition = school.tuition_out_state;
      label = 'Out-of-State Tuition';
      badge = <span className="ml-1 text-[10px] px-1.5 py-0.5 bg-orange-500/20 text-orange-300 rounded">Out-of-State</span>;
    } else {
      // Fallback: use whatever is available
      tuition = school.tuition_in_state || school.tuition_out_state;
    }

    if (!tuition) return null;

    return (
      <div className="flex justify-between items-center text-white/60">
        <span className="flex items-center gap-1">
          {label}
          {badge}
        </span>
        <span className="font-medium text-white/90">${(tuition / 1000).toFixed(0)}K/year</span>
      </div>
    );
  };

  const getCategoryColor = () => {
    switch (school.category) {
      case 'reach': return 'bg-red-500/20 text-red-200 border-red-500/30';
      case 'match':
      case 'target': return 'bg-yellow-500/20 text-yellow-200 border-yellow-500/30';
      case 'safety': return 'bg-green-500/20 text-green-200 border-green-500/30';
      default: return 'bg-gray-500/20 text-gray-200 border-gray-500/30';
    }
  };

  const getCategoryIcon = () => {
    switch (school.category) {
      case 'reach': return '🎯';
      case 'match':
      case 'target': return '⚡';
      case 'safety': return '✅';
      default: return '📌';
    }
  };

  const formatCategory = (cat) => {
    if (cat === 'target') return 'Match';
    return cat.charAt(0).toUpperCase() + cat.slice(1);
  };

  // P1.11: Estimate potential scholarship based on school and admission probability
  const estimateScholarship = () => {
    if (!school.tuition_in_state) return null;

    // Higher admission probability = more likely to get merit aid
    const admissionProb = school.admissionProbability || 50;
    let scholarshipPercent = 0;

    if (admissionProb > 80) {
      scholarshipPercent = 0.3 + Math.random() * 0.2; // 30-50%
    } else if (admissionProb > 60) {
      scholarshipPercent = 0.2 + Math.random() * 0.15; // 20-35%
    } else if (admissionProb > 40) {
      scholarshipPercent = 0.1 + Math.random() * 0.1; // 10-20%
    } else {
      scholarshipPercent = 0.05 + Math.random() * 0.1; // 5-15%
    }

    const scholarshipAmount = Math.round(school.tuition_in_state * scholarshipPercent);
    return scholarshipAmount;
  };

  const scholarshipEstimate = estimateScholarship();

  const resolvedMajor =
    studentMajor ||
    (Array.isArray(userProfile?.major) ? userProfile.major[0] : userProfile?.major) ||
    (Array.isArray(userProfile?.intendedMajors) ? userProfile.intendedMajors[0] : userProfile?.intendedMajors) ||
    (Array.isArray(userProfile?.intended_majors) ? userProfile.intended_majors[0] : userProfile?.intended_majors);

  const rawScorecardId =
    school.college_scorecard_id ||
    school.scorecard_id ||
    (typeof school.id === 'string' && school.id.startsWith('school-')
      ? school.id.replace('school-', '')
      : '');

  const shouldFetchEarnings = !prefetchedEarnings && !!resolvedMajor && !!rawScorecardId;
  const schoolId = String(school.id || school.name);

  const { earnings, isLoading: earningsLoading } = useSchoolEarnings(
    shouldFetchEarnings ? schoolId : undefined,
    shouldFetchEarnings ? rawScorecardId : undefined,
    shouldFetchEarnings ? resolvedMajor : undefined
  );

  const matchFactors = useMemo(
    () => computeMatchFactors(userProfile, school),
    [userProfile, school],
  );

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

  const acceptanceRate =
    school.acceptance_rate ?? school.acceptanceRate ?? school.ar ?? null;
  const admissionChance = Math.round(school.admissionProbability || 0);

  return (
    <div
      data-testid="school-card"
      className="bg-white/5 rounded-xl p-4 md:p-5 hover:bg-white/10 transition-all hover:scale-105 duration-200 border border-white/10"
    >
      {/* School Name & Location */}
      <div className="mb-3">
        <div className="flex items-start justify-between gap-2 mb-1">
          <h3 className="text-base md:text-lg font-semibold text-white line-clamp-2 flex-1">{school.name}</h3>
          {/* School Type Badge */}
          {school.type && (
            <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold uppercase shrink-0 ${
              school.type === 'public'
                ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                : school.type === 'private'
                ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                : 'bg-gray-500/20 text-gray-300 border border-gray-500/30'
            }`}>
              {school.type}
            </span>
          )}
        </div>
        <p className="text-white/60 text-xs md:text-sm flex items-center gap-1">
          <span>📍</span>
          {school.city}, {school.state}
        </p>
      </div>

      {/* Admission Chance Badge - Prominent (from alpha) */}
      {school.admissionProbability && (
        <div className="mb-3">
          <div className="inline-flex items-center gap-2 px-3 md:px-4 py-2 md:py-2.5 bg-green-500 text-white rounded-lg font-semibold text-sm md:text-base shadow-lg">
            <span>🎯</span>
            <span>{school.admissionProbability}% Admission Chance</span>
          </div>
        </div>
      )}

      {/* Earnings Badge */}
      {resolvedMajor ? (
        <div className="mb-3">
          {earningsIsLoading ? (
            <div className="inline-flex items-center gap-2 px-3 md:px-4 py-2 md:py-2.5 bg-white/20 rounded-lg animate-pulse">
              <div className="h-4 w-16 bg-white/30 rounded"></div>
            </div>
          ) : earningsValue ? (
            <div className="inline-flex items-center gap-2 px-3 md:px-4 py-2 md:py-2.5 bg-gradient-to-br from-green-500 to-emerald-600 text-white rounded-lg font-semibold text-sm md:text-base shadow-lg">
              <span>💰</span>
              <span>${Math.round(earningsValue / 1000)}K {resolvedMajor}</span>
            </div>
          ) : (
            <div
              title="Program earnings data not available for this school"
              className="inline-flex items-center gap-2 px-3 md:px-4 py-2 md:py-2.5 bg-white/10 text-white/60 rounded-lg text-sm font-medium border border-white/20"
            >
              Earnings data unavailable
            </div>
          )}
        </div>
      ) : (
        <div className="mb-3">
          <button
            type="button"
            onClick={() => navigate('/profile-enhance')}
            className="inline-flex items-center gap-2 px-3 md:px-4 py-2 md:py-2.5 bg-white/10 text-white/60 rounded-lg text-sm font-medium border border-white/20 hover:text-white/80 hover:border-white/40 transition-colors"
          >
            Set major for earnings
          </button>
        </div>
      )}

      {/* Category Badge - Enhanced (from alpha) */}
      <div className="mb-3">
        <span className={`inline-flex items-center gap-1.5 px-3 md:px-4 py-1.5 md:py-2 rounded-full text-xs md:text-sm font-bold border-2 ${getCategoryColor()}`}>
          <span className="text-base md:text-lg">{getCategoryIcon()}</span>
          <span>{formatCategory(school.category)}</span>
        </span>
      </div>

      {/* Quick fit explainer — one-line "why" */}
      {school.quickExplainer && (
        <p className="text-white/60 text-xs mb-2 leading-relaxed">{school.quickExplainer}</p>
      )}

      {/* Key Stats */}
      <div className="mb-3 space-y-2 text-xs md:text-sm">
        {school.acceptance_rate !== null && school.acceptance_rate !== undefined && (
          <div className="flex justify-between text-white/60">
            <span>Acceptance:</span>
            <span className="font-medium text-white/90">{school.acceptance_rate.toFixed(1)}%</span>
          </div>
        )}
        {getTuitionDisplay()}

        {/* P1.11: Scholarship Estimate */}
        {scholarshipEstimate && (
          <div className="flex justify-between items-center bg-green-500/10 rounded-lg px-2 py-1.5 border border-green-500/20">
            <span className="flex items-center gap-1 text-green-200 font-medium">
              <span>🎓</span>
              <span>Est. Scholarship:</span>
            </span>
            <span className="font-bold text-green-300">${(scholarshipEstimate / 1000).toFixed(0)}K</span>
          </div>
        )}
      </div>

      {/* Metrics Line */}
      <div className="mt-2 text-[11px] sm:text-xs text-white/70 flex items-center gap-2 flex-wrap">
        <span>📈</span>
        <span>
          AR {acceptanceRate ?? '?'}% · GPA pct ? · SAT pct ? · Chance {admissionChance}%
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

      {/* Enhanced 3-Dimension Match Score with Explainability */}
      {school.threeDimensionMatch && (
        <div className="mb-4">
          {/* Overall Score */}
          <div className="flex items-center justify-between mb-2">
            <span className="text-white/70 text-xs">Match Score (Weighted)</span>
            <div className="flex items-center gap-2">
              {school.letterGrade && (
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  school.letterGrade.startsWith('A') ? 'bg-green-500/20 text-green-300 border border-green-500/30' :
                  school.letterGrade.startsWith('B') ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' :
                  school.letterGrade.startsWith('C') ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30' :
                  'bg-red-500/20 text-red-300 border border-red-500/30'
                }`}>
                  {school.letterGrade}
                </span>
              )}
              <span className="text-white font-bold text-sm">{isNaN(school.matchScore) ? '0' : school.matchScore}%</span>
            </div>
          </div>
          
          {/* Weighted Score Bar */}
          <div className="h-2 bg-white/10 rounded-full overflow-hidden mb-2">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-500"
              style={{ width: `${isNaN(school.matchScore) ? 0 : Math.max(0, Math.min(100, school.matchScore))}%` }}
            ></div>
          </div>

          {/* Deal-Breakers (Critical Issues) */}
          {school.dealBreakers && school.dealBreakers.length > 0 && (
            <div className="mb-3 p-2 rounded-lg text-xs bg-red-500/20 border border-red-500/40">
              <div className="flex items-start gap-2">
                <span className="text-base">🚫</span>
                <div>
                  <div className="font-medium text-red-200 mb-1">Deal-Breakers</div>
                  <ul className="text-red-300 space-y-1">
                    {school.dealBreakers.map((breaker, idx) => (
                      <li key={idx}>• {breaker}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Warnings (Non-Critical Issues) */}
          {school.warnings && school.warnings.length > 0 && (
            <div className="mb-3 p-2 rounded-lg text-xs bg-yellow-500/10 border border-yellow-500/20">
              <div className="flex items-start gap-2">
                <span className="text-base">⚠️</span>
                <div>
                  <div className="font-medium text-yellow-200 mb-1">Warnings</div>
                  <ul className="text-yellow-300 space-y-1">
                    {school.warnings.map((warning, idx) => (
                      <li key={idx}>• {warning}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Bucket Explanation */}
          {school.bucketReason && (
            <div className={`mb-3 p-2 rounded-lg text-xs ${
              school.category === 'safety' ? 'bg-green-500/10 border border-green-500/20' :
              school.category === 'match' ? 'bg-yellow-500/10 border border-yellow-500/20' :
              'bg-red-500/10 border border-red-500/20'
            }`}>
              <div className="flex items-start gap-2">
                <span className="text-base">{school.category === 'safety' ? '✅' : school.category === 'match' ? '🎯' : '🚀'}</span>
                <div>
                  <div className="font-medium text-white mb-1">
                    {school.category === 'safety' ? 'Safety' : school.category === 'match' ? 'Match' : 'Reach'}
                  </div>
                  <div className="text-white/70">{school.bucketReason}</div>
                </div>
              </div>
            </div>
          )}

          {/* Enhanced 3-Dimension Breakdown — hidden by default, enable with VITE_SHOW_LEGACY_BREAKDOWN=true.
              Kept because it contains Major Fit data not yet in the 5-dimension system.
              TODO: Fold Major/Program Fit into FitScoreService as a 6th dimension, then remove this. */}
          {import.meta.env.VITE_SHOW_LEGACY_BREAKDOWN === 'true' && (
          <details className="mt-2">
            <summary className="text-white/60 hover:text-white text-xs cursor-pointer flex items-center gap-1 mb-2">
              <span>📊</span>
              <span>View Enhanced 3-Dimension Breakdown</span>
            </summary>
            
            <div className="mt-3 space-y-3 pt-2 border-t border-white/10">
              {/* Admission Fit */}
              {school.admissionFitDetail && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs">🎯</span>
                      <span className="text-white/70 text-xs">Admission Fit</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                        school.admissionFitDetail.confidence === 'high' ? 'bg-green-500/20 text-green-300' :
                        school.admissionFitDetail.confidence === 'medium' ? 'bg-yellow-500/20 text-yellow-300' :
                        school.admissionFitDetail.confidence === 'none' ? 'bg-white/10 text-white/50' :
                        'bg-red-500/20 text-red-300'
                      }`}>
                        {school.admissionFitDetail.confidence === 'none' ? 'no data' : school.admissionFitDetail.confidence}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-500 transition-all"
                          style={{ width: `${isNaN(school.admissionFitDetail.score) ? 0 : Math.max(0, Math.min(100, school.admissionFitDetail.score))}%` }}
                        ></div>
                      </div>
                      <span className="text-white text-xs font-medium w-12 text-right">
                        {isNaN(school.admissionFitDetail.score) ? '0' : school.admissionFitDetail.score}%
                      </span>
                    </div>
                  </div>
                  <div className="text-white/60 text-[10px] pl-5">{school.admissionFitDetail.reason}</div>
                  {school.admissionFitDetail.actionable && (
                    <div className="text-blue-300 text-[10px] pl-5 italic">💡 {school.admissionFitDetail.actionable}</div>
                  )}
                </div>
              )}

              {/* Major Fit */}
              {school.majorFitDetail && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs">📚</span>
                      <span className="text-white/70 text-xs">Major Fit</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                        school.majorFitDetail.confidence === 'high' ? 'bg-green-500/20 text-green-300' :
                        school.majorFitDetail.confidence === 'medium' ? 'bg-yellow-500/20 text-yellow-300' :
                        school.majorFitDetail.confidence === 'none' ? 'bg-white/10 text-white/50' :
                        'bg-red-500/20 text-red-300'
                      }`}>
                        {school.majorFitDetail.confidence === 'none' ? 'no data' : school.majorFitDetail.confidence}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-purple-500 transition-all"
                          style={{ width: `${isNaN(school.majorFitDetail.score) ? 0 : Math.max(0, Math.min(100, school.majorFitDetail.score))}%` }}
                        ></div>
                      </div>
                      <span className="text-white text-xs font-medium w-12 text-right">
                        {isNaN(school.majorFitDetail.score) ? '0' : school.majorFitDetail.score}%
                      </span>
                    </div>
                  </div>
                  <div className="text-white/60 text-[10px] pl-5">{school.majorFitDetail.reason}</div>
                  {school.majorFitDetail.actionable && (
                    <div className="text-blue-300 text-[10px] pl-5 italic">💡 {school.majorFitDetail.actionable}</div>
                  )}
                </div>
              )}

              {/* Financial Fit */}
              {school.financialFitDetail && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs">💰</span>
                      <span className="text-white/70 text-xs">Financial Fit</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                        school.financialFitDetail.confidence === 'high' ? 'bg-green-500/20 text-green-300' :
                        school.financialFitDetail.confidence === 'medium' ? 'bg-yellow-500/20 text-yellow-300' :
                        school.financialFitDetail.confidence === 'none' ? 'bg-white/10 text-white/50' :
                        'bg-red-500/20 text-red-300'
                      }`}>
                        {school.financialFitDetail.confidence === 'none' ? 'no data' : school.financialFitDetail.confidence}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-500 transition-all"
                          style={{ width: `${isNaN(school.financialFitDetail.score) ? 0 : Math.max(0, Math.min(100, school.financialFitDetail.score))}%` }}
                        ></div>
                      </div>
                      <span className="text-white text-xs font-medium w-12 text-right">
                        {isNaN(school.financialFitDetail.score) ? '0' : school.financialFitDetail.score}%
                      </span>
                    </div>
                  </div>
                  <div className="text-white/60 text-[10px] pl-5">{school.financialFitDetail.reason}</div>
                  {school.financialFitDetail.actionable && (
                    <div className="text-blue-300 text-[10px] pl-5 italic">💡 {school.financialFitDetail.actionable}</div>
                  )}
                </div>
              )}

              {/* Score Calculation */}
              <div className="pt-2 mt-2 border-t border-white/10 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-white/90 text-xs font-medium">Weighted Score</span>
                  <span className="text-white text-xs font-bold">
                    {isNaN(school.matchScore) ? '0' : school.matchScore}%
                  </span>
                </div>
                {school.weights && (
                  <div className="text-white/60 text-[10px]">
                    ({Math.round(school.weights.admission * 100)}% × Admission) + ({Math.round(school.weights.major * 100)}% × Major) + ({Math.round(school.weights.financial * 100)}% × Financial)
                  </div>
                )}
                <div className="flex items-center justify-between mt-1">
                  <span className="text-white/70 text-xs">Average Score</span>
                  <span className="text-white/70 text-xs">
                    {isNaN(school.averageScore) ? '0' : school.averageScore}%
                  </span>
                </div>
              </div>
            </div>
          </details>
          )}

          {/* Quick-glance match factor breakdown */}
          {matchFactors.length > 0 && (
            <MatchFactorBreakdown
              factors={matchFactors}
              classification={school.category || 'match'}
            />
          )}

          {/* 5-Dimension Fit Breakdown + Classification Explainer */}
          {school.fitScore && (
            <details className="mt-2">
              <summary className="text-white/60 hover:text-white text-xs cursor-pointer flex items-center gap-1 mb-2">
                <span>🔍</span>
                <span>Why is this a {school.category}? See full fit breakdown</span>
              </summary>
              <div className="mt-3 space-y-4 pt-2 border-t border-white/10">
                <ClassificationExplainer
                  explanation={school.explanation}
                  classification={school.fitScore.classification}
                  schoolName={school.name}
                />
                <FitBreakdown fitScore={school.fitScore} />
              </div>
            </details>
          )}
        </div>
      )}

      {/* Fallback: Show legacy match score if 3-dimension data not available */}
      {!school.threeDimensionMatch && (
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-white/70 text-xs">Match Score</span>
            <div className="flex items-center gap-2">
              {school.letterGrade && (
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  school.letterGrade.startsWith('A') ? 'bg-green-500/20 text-green-300 border border-green-500/30' :
                  school.letterGrade.startsWith('B') ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' :
                  school.letterGrade.startsWith('C') ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30' :
                  'bg-red-500/20 text-red-300 border border-red-500/30'
                }`}>
                  {school.letterGrade}
                </span>
              )}
              <span className="text-white font-bold text-sm">{school.matchScore || 0}%</span>
            </div>
          </div>
          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-500"
              style={{ width: `${school.matchScore || 0}%` }}
            ></div>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="space-y-2">
        <button
          onClick={handleAdd}
          disabled={adding}
          data-testid="add-to-applications"
          className="w-full py-2.5 md:py-2 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white rounded-lg text-xs md:text-sm font-medium transition-all disabled:opacity-50 shadow-lg"
        >
          {adding ? '⏳ Adding...' : '+ Add to Apps'}
        </button>
        <div className="flex gap-2">
          <button
            onClick={() => onViewDetails(school)}
            data-testid="view-details"
            className="flex-1 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs md:text-sm transition-colors"
          >
            Details
          </button>
          <button
            onClick={() => onCompare ? onCompare(school) : null}
            className="flex-1 py-2 bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 rounded-lg text-xs md:text-sm transition-colors border border-purple-500/30"
          >
            Compare
          </button>
        </div>
      </div>
    </div>
  );
};

export default SchoolCard;
