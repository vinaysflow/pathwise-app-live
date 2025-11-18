/**
 * SchoolSection Component
 *
 * Displays a categorized list of schools (Reach/Match/Safety/etc)
 * with rich data display, pagination, and interactive features.
 *
 * Features:
 * - Individual school cards with classification badges
 * - Scholarship count badges
 * - Tuition display (in-state vs out-of-state)
 * - Admission probability with data-driven insights
 * - Compact metrics with tooltips
 * - Smart analytics sections
 * - "Show More" pagination (shows 3 by default)
 * - Action buttons for adding to applications
 */

import React from 'react';
import type { School, FormData, SmartInsights } from './types/School.types';
import { computePercentiles, getAdmissionProbability } from './utils/admissionCalculations';
import { getSchoolRecommendation } from '../../services/recommendations/recommendationEngine';
import RecommendationBadge from '../recommendations/RecommendationBadge';

/**
 * Props for SchoolSection component
 */
export interface SchoolSectionProps {
  /** Section title (e.g., "🎯 Great Matches") */
  title: string;

  /** Array of schools to display */
  schools: School[];

  /** Whether to show all schools or just first 3 */
  showMore: boolean;

  /** Callback to toggle showMore state */
  setShowMore: (show: boolean) => void;

  /** Callback when user adds school to applications */
  addToApplications: (school: School) => void;

  /** Callback when user clicks on a school card */
  setSelectedSchool: (school: School) => void;

  /** Function to get scholarship count for a school */
  getScholarshipsForSchool: (schoolName: string, formData: FormData) => number;

  /** Student form data */
  formData: FormData;

  /** Function to generate AI insights for a school */
  generateSmartInsights: (school: School, major: string) => SmartInsights;

  /** Callback to set smart insights data */
  setSmartInsightsData: (data: { school: School; insights: SmartInsights }) => void;

  /** Callback to show smart insights modal */
  setShowSmartInsights: (show: boolean) => void;

  /** Initial number of schools to display (default: 3) */
  initialDisplayCount?: number;
}

/**
 * SchoolSection Component
 *
 * Displays a list of schools with rich data and interactive features
 */
export const SchoolSection: React.FC<SchoolSectionProps> = ({
  title,
  schools,
  showMore,
  setShowMore,
  addToApplications,
  setSelectedSchool,
  getScholarshipsForSchool,
  formData,
  generateSmartInsights,
  setSmartInsightsData,
  setShowSmartInsights,
  initialDisplayCount = 3
}) => {
  // Don't render if no schools
  if (!schools || schools.length === 0) return null;

  // Determine which schools to display
  const displaySchools = showMore ? schools : schools.slice(0, initialDisplayCount);
  const hasMore = schools.length > initialDisplayCount;

  return (
    <div className="mb-8">
      {/* Section Header */}
      <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
        {title}
        <span className="text-sm font-normal text-white/60">({schools.length})</span>
      </h2>

      {/* School Cards */}
      <div className="space-y-4">
        {displaySchools.map((school, idx) => (
          <div
            key={idx}
            onClick={() => setSelectedSchool(school)}
            className={`relative overflow-visible bg-white/5 rounded-2xl p-4 sm:p-6 backdrop-blur-xl border border-white/30 shadow-2xl shadow-black/20 hover:bg-white/20 hover:scale-[1.01] transition-all cursor-pointer ${
              idx === 0 ? 'school-card' : ''
            }`}
          >
            {/* Category Badge - Top Left */}
            {school.classification && (
              <div className="absolute top-2 left-2 z-10">
                <div
                  className={`bg-gradient-to-br ${school.classification.color} text-white px-3 py-2 rounded-xl font-bold shadow-xl text-xs sm:text-sm flex items-center gap-1`}
                >
                  <span>{school.classification.icon}</span>
                  <span>{school.classification.label}</span>
                </div>
              </div>
            )}

            {/* Scholarship Badge - Top Right */}
            {(() => {
              const scholarshipCount = getScholarshipsForSchool(school.name, formData);
              return scholarshipCount > 0 ? (
                <div className="absolute top-2 right-2 z-10">
                  <div className="bg-gradient-to-br from-yellow-500 to-amber-600 text-white px-3 py-2 rounded-xl font-bold shadow-xl text-xs sm:text-sm flex items-center gap-1">
                    <span>🎓</span>
                    <span>
                      {scholarshipCount} {scholarshipCount === 1 ? 'scholarship' : 'scholarships'}
                    </span>
                  </div>
                </div>
              ) : null;
            })()}

            {/* School Info */}
            <div className="pt-12 pb-2">
              <div className="flex items-center justify-between mb-1">
                <h3 className="text-lg sm:text-xl font-bold text-white">{school.name}</h3>
                {school.admissionProbability && (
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
                      <div className="text-xs text-white/80 italic text-right">
                        {school.prediction.insight}
                      </div>
                    )}
                  </div>
                )}
              </div>
              <p className="text-white/70 text-sm">{school.location}</p>

              {/* Tuition Display */}
              {school.stateCode && school.tuitionInState && school.tuitionOutState && (
                <div className="mt-2 flex items-center gap-2">
                  {formData.homeState === school.stateCode ? (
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

            {/* Compact Metrics Line with Tooltip */}
            {(() => {
              try {
                const student = {
                  gpa: parseFloat(formData?.gpa || '0') || 0,
                  satScore: formData?.satScore
                    ? parseInt(formData.satScore)
                    : formData?.actScore
                    ? Math.round(parseInt(formData.actScore) * 40 + 600)
                    : 0
                };
                const percentiles = computePercentiles(student, school);
                const acceptanceRate = school.acceptanceRate || school.ar || 50;
                const chance = Math.round(
                  typeof school.admissionProbability === 'number'
                    ? school.admissionProbability
                    : getAdmissionProbability(student, school)
                );
                const tooltip = [
                  `Acceptance Rate: ${acceptanceRate}%`,
                  `GPA: ${school.gpa25 ?? '?'}–${school.gpa75 ?? '?'} | You: ${student.gpa || '?'} (pct ${
                    percentiles.gpaPercentile ?? '?'
                  })`,
                  `SAT: ${school.sat25 ?? '?'}–${school.sat75 ?? '?'} | You: ${
                    student.satScore || '?'
                  } (pct ${percentiles.satPercentile ?? '?'})`,
                  `Overall Percentile: ${percentiles.overallPercentile ?? '?'}`,
                  `Admission Chance: ${chance}%`
                ].join('\n');
                return (
                  <div
                    className="mt-2 text-[11px] sm:text-xs text-white/70 flex items-center gap-2"
                    title={tooltip}
                  >
                    <span>📈</span>
                    <span>
                      AR {acceptanceRate}% · GPA pct {percentiles.gpaPercentile ?? '?'} · SAT pct{' '}
                      {percentiles.satPercentile ?? '?'} · Chance {chance}%
                    </span>
                  </div>
                );
              } catch (e) {
                return null;
              }
            })()}

            {/* Recommendation Badge - "Should I Apply?" */}
            {(() => {
              const recommendation = getSchoolRecommendation(
                {
                  name: school.name,
                  admissionProbability: school.admissionProbability,
                  matchScore: school.matchScore,
                  acceptanceRate: school.acceptanceRate || school.ar || 50,
                },
                {
                  gpa: parseFloat(String(formData.gpa || 0)),
                  satScore: parseInt(String(formData.satScore || 0)),
                }
              );
              return (
                <div className="mt-4">
                  <RecommendationBadge recommendation={recommendation} />
                </div>
              );
            })()}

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
                onClick={(e) => {
                  e.stopPropagation();
                  const insights = generateSmartInsights(school, formData.major || 'Undecided');
                  setSmartInsightsData({ school, insights });
                  setShowSmartInsights(true);
                }}
                className="w-full py-3 px-4 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg font-semibold hover:from-purple-600 hover:to-pink-600 transition-all touch-target"
              >
                ➕ Add to Applications
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Load More Button */}
      {hasMore && !showMore && (
        <button
          onClick={() => setShowMore(true)}
          className="mt-4 w-full py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold transition-all border border-white/20"
        >
          Load More ({schools.length - initialDisplayCount} more)
        </button>
      )}
    </div>
  );
};

export default SchoolSection;
