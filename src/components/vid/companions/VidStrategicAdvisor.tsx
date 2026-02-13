/**
 * VidStrategicAdvisor — Grade 11 inline card component.
 *
 * Portfolio balance warning, school fit deep dive, goal stall nudge,
 * scholarship snapshot, and summer planning suggestions.
 *
 * Pure presentational: props in, JSX out, no data = no render.
 */

import React from 'react';
import { AlertTriangle, Target, GraduationCap, DollarSign, Sun } from 'lucide-react';
import { useVidFeatureFlag } from '../../../hooks/useVidFeatureFlag';
import type {
  MatchingIntelligence,
  GoalProgress,
  ScholarshipContext,
} from '../../../services/counselor/contracts/CounselorContract';

interface VidStrategicAdvisorProps {
  matchingIntelligence?: MatchingIntelligence;
  goalProgress?: GoalProgress;
  scholarshipContext?: ScholarshipContext;
  onAskVid: (prompt: string) => void;
}

const CLASSIFICATION_COLORS: Record<string, string> = {
  safety: 'bg-green-500/20 text-green-300 border-green-500/30',
  match: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  reach: 'bg-red-500/20 text-red-300 border-red-500/30',
};

const VidStrategicAdvisor: React.FC<VidStrategicAdvisorProps> = ({
  matchingIntelligence,
  goalProgress,
  scholarshipContext,
  onAskVid,
}) => {
  const { vidEnabled } = useVidFeatureFlag();

  if (!vidEnabled) return null;
  if (!matchingIntelligence && !goalProgress && !scholarshipContext) return null;

  const topSchools = matchingIntelligence?.topSchools?.slice(0, 3) ?? [];
  const stalledGoals = goalProgress?.stalledGoals ?? [];
  const lowBalance = matchingIntelligence && matchingIntelligence.portfolioBalanceScore < 60;

  return (
    <div data-testid="vid-strategic-advisor" className="space-y-4">
      {/* Portfolio Balance Warning */}
      {lowBalance && (
        <div className="bg-amber-500/10 rounded-xl p-5 border border-amber-500/20">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle size={16} className="text-amber-400" />
            <h4 className="text-sm font-semibold text-amber-200">Portfolio Imbalance</h4>
          </div>
          <p className="text-xs text-white/60 mb-3">
            Your school list balance score is {matchingIntelligence!.portfolioBalanceScore}/100.
            A balanced list with reach, match, and safety schools improves your odds.
          </p>
          <button
            onClick={() => onAskVid('How do I balance my list?')}
            data-testid="ask-vid-chip"
            className="px-3 py-1.5 text-xs rounded-full bg-amber-500/20 text-amber-200 border border-amber-500/30 hover:bg-amber-500/30 transition-colors"
          >
            Ask Vid: How do I balance my list?
          </button>
        </div>
      )}

      {/* School Fit Deep Dive */}
      {topSchools.length > 0 && (
        <div className="bg-white/5 rounded-xl p-5 border border-white/10">
          <div className="flex items-center gap-2 mb-3">
            <GraduationCap size={16} className="text-purple-400" />
            <h4 className="text-sm font-semibold text-white">School Fit Analysis</h4>
          </div>
          <div className="space-y-2">
            {topSchools.map((school) => (
              <div key={school.schoolId} className="bg-white/5 rounded-lg px-3 py-2 border border-white/10">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-white/90">{school.schoolName}</span>
                  <span className={`px-2 py-0.5 text-xs rounded-full border ${CLASSIFICATION_COLORS[school.classification] || ''}`}>
                    {school.classification}
                  </span>
                </div>
                <div className="w-full bg-white/10 rounded-full h-1.5 mb-1">
                  <div
                    className="bg-purple-500 h-1.5 rounded-full transition-all"
                    style={{ width: `${Math.min(school.fitScore, 100)}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs text-white/40">
                  <span>Fit: {school.fitScore}/100</span>
                  {school.dealBreakers.length > 0 && (
                    <span className="text-red-400">Warning: {school.dealBreakers[0]}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Goal Stall Nudge */}
      {stalledGoals.length > 0 && (
        <div className="bg-red-500/10 rounded-xl p-5 border border-red-500/20">
          <div className="flex items-center gap-2 mb-2">
            <Target size={16} className="text-red-400" />
            <h4 className="text-sm font-semibold text-red-200">Stalled Goals</h4>
          </div>
          <ul className="space-y-1 mb-3">
            {stalledGoals.map((goal) => (
              <li key={goal} className="text-xs text-white/60">• {goal}</li>
            ))}
          </ul>
          <button
            onClick={() => onAskVid('Help me get back on track')}
            data-testid="ask-vid-chip"
            className="px-3 py-1.5 text-xs rounded-full bg-red-500/20 text-red-200 border border-red-500/30 hover:bg-red-500/30 transition-colors"
          >
            Ask Vid: Help me get back on track
          </button>
        </div>
      )}

      {/* Scholarship Snapshot */}
      {scholarshipContext && scholarshipContext.matchedCount > 0 && (
        <div className="bg-white/5 rounded-xl p-5 border border-white/10">
          <div className="flex items-center gap-2 mb-3">
            <DollarSign size={16} className="text-green-400" />
            <h4 className="text-sm font-semibold text-white">Scholarship Matches</h4>
          </div>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div className="bg-white/5 rounded-lg p-2 border border-white/10 text-center">
              <p className="text-lg font-bold text-white">{scholarshipContext.matchedCount}</p>
              <p className="text-xs text-white/50">Matches</p>
            </div>
            <div className="bg-white/5 rounded-lg p-2 border border-white/10 text-center">
              <p className="text-lg font-bold text-green-300">${scholarshipContext.totalPotentialAid.toLocaleString()}</p>
              <p className="text-xs text-white/50">Potential Aid</p>
            </div>
          </div>
          {scholarshipContext.nearestDeadline && (
            <p className="text-xs text-amber-300 mb-3">Next deadline: {scholarshipContext.nearestDeadline}</p>
          )}
          <button
            onClick={() => onAskVid('Find more scholarships')}
            data-testid="ask-vid-chip"
            className="px-3 py-1.5 text-xs rounded-full bg-green-500/20 text-green-200 border border-green-500/30 hover:bg-green-500/30 transition-colors"
          >
            Ask Vid: Find more scholarships
          </button>
        </div>
      )}

      {/* Summer Planning */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => onAskVid('Plan my summer activities')}
          data-testid="ask-vid-chip"
          className="px-3 py-1.5 text-xs rounded-full bg-purple-600/20 text-purple-200 border border-purple-500/30 hover:bg-purple-500/30 transition-colors"
        >
          <Sun size={12} className="inline mr-1" />
          Ask Vid: Plan my summer activities
        </button>
      </div>
    </div>
  );
};

export default VidStrategicAdvisor;
