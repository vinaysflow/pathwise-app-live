import React, { useState } from 'react';
import Modal from '../ui/Modal';
import { ScholarshipMatchingService } from '../../services/scholarships/ScholarshipMatchingService';
import { useVidFeatureFlag } from '../../hooks/useVidFeatureFlag';
import ErrorBoundary from '../error/ErrorBoundary';

/**
 * School Detail Modal Component (Gen Alpha Optimized)
 * Shows detailed school information with:
 * - Your Position (SAT/GPA percentiles)
 * - Overall Assessment
 * - Real Scholarship Matches (3-tier system)
 *
 * Design: Mobile-first, swipeable cards, visual tags, TikTok/Instagram style
 */
const SchoolDetailModal = ({ school, userProfile, scholarships, isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState('scholarships'); // 'scholarships' | 'stats' | 'timeline'
  const { vidEnabled } = useVidFeatureFlag();

  // Calculate percentile position
  const calculatePercentile = (value, min, max) => {
    if (!value || !min || !max) return null;
    const range = max - min;
    const position = value - min;
    return Math.round((position / range) * 100);
  };

  const satPercentile = userProfile?.sat_score ?
    calculatePercentile(userProfile.sat_score, school.sat_25th, school.sat_75th) : null;

  const gpaPercentile = userProfile?.gpa ?
    calculatePercentile(userProfile.gpa, school.gpa_25th || 3.0, school.gpa_75th || 4.0) : null;

  // Calculate overall assessment
  const getAssessment = () => {
    const admissionProb = school.admissionProbability || 0;
    if (admissionProb >= 70) return { label: 'Strong - Competitive candidate', color: 'text-green-400', icon: '✅' };
    if (admissionProb >= 40) return { label: 'Moderate - Solid chance', color: 'text-yellow-400', icon: '⚡' };
    return { label: 'Reach - Challenging admission', color: 'text-red-400', icon: '🎯' };
  };

  const assessment = getAssessment();

  // REAL Scholarship Matching (3-Tier System) - Using ScholarshipMatchingService
  const getScholarshipEstimates = () => {
    if (!scholarships || scholarships.length === 0 || !userProfile) {
      return { likelyAid: [], priorityApps: [], reachOpps: [] };
    }

    try {
      const studentProfile = {
        gpa: userProfile.gpa || 0,
        sat_score: userProfile.sat_score || null,
        act_score: userProfile.act_score || null,
        family_income: userProfile.family_income || null,
        state: userProfile.state || null,
        grade_level: userProfile.grade || userProfile.grade_level || null,
        interests: userProfile.interests || [],
        demographics: userProfile.demographics || {}
      };

      const schoolState = school.state_code || school.state;
      const schoolName = school.name.toLowerCase();

      const applicableScholarships = scholarships.filter(scholarship => {
        if (scholarship.scholarship_type === 'school-specific' || scholarship.type === 'school-specific') {
          const scholarshipName = scholarship.name.toLowerCase();
          const schoolNameParts = schoolName.split(/[\s,\-]+/).filter(part => part.length > 2);
          const isMatch = schoolNameParts.some(part => scholarshipName.includes(part));
          if (!isMatch) {
            return false;
          }
        }

        if (scholarship.scholarship_type === 'state' || scholarship.type === 'state') {
          const scholarshipStates = scholarship.eligibility_criteria?.states ||
                                   scholarship.eligibility?.states ||
                                   [];
          if (scholarshipStates.length > 0 && schoolState) {
            return scholarshipStates.some(state =>
              state.toUpperCase() === schoolState.toUpperCase()
            );
          }
          return false;
        }

        return true;
      });

      const matched = ScholarshipMatchingService.matchToProfile(studentProfile, applicableScholarships);

      const transformMatch = (match) => ({
        name: match.scholarship.name,
        amount: match.estimatedAward,
        type: match.tags[0] || (match.tier === 'likely' ? 'AUTO-QUALIFY ✅' : match.tier === 'priority' ? 'PRIORITY' : 'REACH'),
        hours: match.estimatedHours,
        action: match.scholarship.requirements?.summary || 'View requirements',
        deadline: match.scholarship.deadline ? new Date(match.scholarship.deadline).toLocaleDateString() : 'Rolling',
        tier: match.tier,
        color: match.tier === 'likely' ? 'green' : match.tier === 'priority' ? 'yellow' : 'purple',
        tags: match.tags,
        winProbability: match.winProbability
      });

      return {
        likelyAid: matched.likelyAid.items.map(transformMatch),
        priorityApps: matched.priorityApplications.items.map(transformMatch),
        reachOpps: matched.reachOpportunities.items.map(transformMatch)
      };
    } catch (error) {
      console.error('❌ Error in scholarship matching:', error);
      return { likelyAid: [], priorityApps: [], reachOpps: [] };
    }
  };

  const { likelyAid, priorityApps, reachOpps } = getScholarshipEstimates();

  const totalLikelyAid = likelyAid.reduce((sum, s) => sum + s.amount, 0);
  const totalPriorityPotential = priorityApps.reduce((sum, s) => sum + s.amount, 0);

  return (
    <Modal isOpen={isOpen} onClose={onClose} closeOnBackdrop={false} showCloseButton={true}>
      <div className="relative">
        {/* Header - Sticky */}
        <div className="sticky top-0 bg-gradient-to-b from-purple-900/95 to-transparent pb-4 mb-4 z-10 pr-8">
          <h2 className="text-xl md:text-2xl font-bold text-white mb-1">{school.name}</h2>
          <p className="text-white/60 text-sm flex items-center gap-2">
            <span>📍</span>
            {school.city}, {school.state}
          </p>

          {/* Admission Chance - Prominent */}
          {school.admissionProbability && (
            <div className="mt-3">
              <div className="inline-flex items-center gap-2 px-3 md:px-4 py-2 bg-green-500 text-white rounded-full font-bold text-sm md:text-base shadow-lg animate-pulse">
                <span className="text-lg">🎯</span>
                <span>{school.admissionProbability}% Admission Chance</span>
              </div>
            </div>
          )}
        </div>

        {/* Tab Navigation - Gen Alpha Style */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          <button
            onClick={() => setActiveTab('scholarships')}
            className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all ${
              activeTab === 'scholarships'
                ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg scale-105'
                : 'bg-white/10 text-white/70 hover:bg-white/20'
            }`}
          >
            💰 Money
          </button>
          <button
            onClick={() => setActiveTab('stats')}
            className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all ${
              activeTab === 'stats'
                ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg scale-105'
                : 'bg-white/10 text-white/70 hover:bg-white/20'
            }`}
          >
            📊 Your Stats
          </button>
          <button
            onClick={() => setActiveTab('timeline')}
            className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all ${
              activeTab === 'timeline'
                ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg scale-105'
                : 'bg-white/10 text-white/70 hover:bg-white/20'
            }`}
          >
            ⏰ Timeline
          </button>
        </div>

        {/* SCHOLARSHIPS TAB - Gen Alpha 3-Tier System */}
        {activeTab === 'scholarships' && (
          <div className="space-y-6">
            {/* Summary Card - Big Numbers */}
            {totalLikelyAid > 0 && (
              <div className="p-5 rounded-2xl bg-gradient-to-br from-green-500/20 to-emerald-500/20 border-2 border-green-500/40">
                <div className="text-center">
                  <div className="text-4xl font-black text-white mb-2">
                    ${(totalLikelyAid / 1000).toFixed(1)}K
                  </div>
                  <div className="text-green-300 font-bold text-sm">Likely Aid (Auto-Qualify)</div>
                  <div className="text-white/60 text-xs mt-1">Complete FAFSA to unlock</div>
                </div>
              </div>
            )}

            {/* TIER 1: Likely Aid - Green Cards */}
            {likelyAid.length > 0 && (
              <div>
                <h3 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
                  <span className="text-2xl">✅</span>
                  <span>You'll Likely Get</span>
                </h3>
                <div className="space-y-3">
                  {likelyAid.map((s, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-gradient-to-r from-green-500/10 to-green-500/5 border border-green-500/30 hover:scale-102 transition-transform">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="text-white font-bold text-base">{s.name}</h4>
                            <span className="px-2 py-0.5 bg-green-500 text-white text-xs font-black rounded-full">{s.type}</span>
                          </div>
                          <p className="text-white/60 text-xs mb-2">{s.action}</p>
                          <div className="flex items-center gap-2 text-xs text-white/50">
                            <span>⏰ {s.deadline}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-black text-green-400">${(s.amount / 1000).toFixed(1)}K</div>
                          <div className="text-xs text-green-300 font-medium">per year</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TIER 2: Priority Apps - Yellow Cards with Tags */}
            {priorityApps.length > 0 && (
              <div>
                <h3 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
                  <span className="text-2xl">🎯</span>
                  <span>Worth Applying For</span>
                </h3>
                <div className="space-y-3">
                  {priorityApps.map((s, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-gradient-to-r from-yellow-500/10 to-orange-500/10 border border-yellow-500/30 hover:scale-102 transition-transform">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <h4 className="text-white font-bold text-base">{s.name}</h4>
                            {s.tags && s.tags.map((tag, i) => (
                              <span key={i} className="px-2 py-0.5 bg-yellow-500/20 text-yellow-300 text-xs font-bold rounded-full border border-yellow-500/40">
                                {tag}
                              </span>
                            ))}
                          </div>
                          <p className="text-white/60 text-xs mb-2">{s.action}</p>
                          <div className="flex items-center gap-3 text-xs text-white/50">
                            <span>⏱️ ~{s.hours}hrs</span>
                            <span>•</span>
                            <span>⏰ {s.deadline}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-black text-yellow-400">${(s.amount / 1000).toFixed(1)}K</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TIER 3: Reach - Purple Cards */}
            {reachOpps.length > 0 && (
              <div>
                <h3 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
                  <span className="text-2xl">🚀</span>
                  <span>Reach Opportunities</span>
                </h3>
                <div className="space-y-3">
                  {reachOpps.map((s, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/30 hover:scale-102 transition-transform">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <h4 className="text-white font-bold text-base">{s.name}</h4>
                            {s.tags && s.tags.map((tag, i) => (
                              <span key={i} className="px-2 py-0.5 bg-purple-500/20 text-purple-300 text-xs font-bold rounded-full border border-purple-500/40">
                                {tag}
                              </span>
                            ))}
                          </div>
                          <p className="text-white/60 text-xs mb-2">{s.action}</p>
                          <div className="flex items-center gap-3 text-xs text-white/50">
                            <span>⏱️ ~{s.hours}hrs</span>
                            <span>•</span>
                            <span>⏰ {s.deadline}</span>
                            <span>•</span>
                            <span className="text-purple-300">Competitive</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-black text-purple-400">${(s.amount / 1000).toFixed(1)}K</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Empty State */}
            {likelyAid.length === 0 && priorityApps.length === 0 && reachOpps.length === 0 && (
              <div className="text-center py-8">
                <div className="text-5xl mb-3">💡</div>
                <p className="text-white/70 text-sm">Complete your profile to see personalized scholarship matches</p>
              </div>
            )}
          </div>
        )}

        {/* STATS TAB - Your Position */}
        {activeTab === 'stats' && (
          <div className="space-y-6">
            {/* Overall Assessment */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-blue-500/30">
              <h3 className="text-sm font-bold text-white/70 mb-2">Overall Assessment</h3>
              <div className={`flex items-center gap-2 ${assessment.color} text-lg font-bold`}>
                <span className="text-2xl">{assessment.icon}</span>
                <span>{assessment.label}</span>
              </div>
            </div>

            {/* SAT Percentile */}
            {userProfile?.sat_score && school.sat_25th && school.sat_75th && (
              <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-white font-bold">SAT Score</span>
                  <span className="text-white/70 text-sm">{userProfile.sat_score} vs {school.sat_25th}-{school.sat_75th}</span>
                </div>
                <div className="h-4 bg-white/10 rounded-full relative overflow-hidden mb-2">
                  <div className="absolute h-full w-0.5 bg-white/30" style={{ left: '25%' }} />
                  <div className="absolute h-full w-0.5 bg-white/30" style={{ left: '50%' }} />
                  <div className="absolute h-full w-0.5 bg-white/30" style={{ left: '75%' }} />
                  {satPercentile && (
                    <div
                      className="absolute h-full w-2 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full shadow-lg"
                      style={{ left: `${Math.max(0, Math.min(100, satPercentile))}%` }}
                    />
                  )}
                </div>
                {satPercentile && satPercentile >= 75 && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-500/20 text-green-300 rounded-full text-xs font-bold">
                    <span>✅</span>
                    <span>Above 75th percentile</span>
                  </div>
                )}
                {satPercentile && satPercentile >= 25 && satPercentile < 75 && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-yellow-500/20 text-yellow-300 rounded-full text-xs font-bold">
                    <span>⚡</span>
                    <span>Within typical range</span>
                  </div>
                )}
              </div>
            )}

            {/* GPA */}
            {userProfile?.gpa && (
              <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-white font-bold">GPA</span>
                  <span className="text-white/70 text-sm">{userProfile.gpa.toFixed(2)}</span>
                </div>
                <div className="h-4 bg-white/10 rounded-full relative overflow-hidden">
                  <div className="absolute h-full w-0.5 bg-white/30" style={{ left: '25%' }} />
                  <div className="absolute h-full w-0.5 bg-white/30" style={{ left: '50%' }} />
                  <div className="absolute h-full w-0.5 bg-white/30" style={{ left: '75%' }} />
                  {gpaPercentile && (
                    <div
                      className="absolute h-full w-2 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full shadow-lg"
                      style={{ left: `${Math.max(0, Math.min(100, gpaPercentile))}%` }}
                    />
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TIMELINE TAB */}
        {activeTab === 'timeline' && (
          <div className="space-y-4">
            <div className="text-center py-8">
              <div className="text-5xl mb-3">📅</div>
              <p className="text-white/70 text-sm">Scholarship application timeline coming soon!</p>
            </div>
          </div>
        )}

        {/* Vid AI Counselor — per-school prompt */}
        {vidEnabled && (
          <ErrorBoundary fallback={null}>
            <div className="mt-4 pt-4 border-t border-white/10">
              <button
                data-testid="ask-vid-school"
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/30 rounded-xl text-sm text-purple-200 transition-colors"
                onClick={() => {}}
              >
                <span>💬</span>
                <span>Ask Vid about {school?.name || 'this school'}</span>
              </button>
            </div>
          </ErrorBoundary>
        )}
      </div>
    </Modal>
  );
};

export default SchoolDetailModal;
