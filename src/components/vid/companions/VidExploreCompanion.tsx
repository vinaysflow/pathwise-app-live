/**
 * VidExploreCompanion — Grade 9-10 inline card component.
 *
 * Post-assessment synthesis, school match explainer, interest bridge
 * suggestions, and return visit prompts.
 *
 * Pure presentational: props in, JSX out, no data = no render.
 */

import React from 'react';
import { Compass, School, Sparkles } from 'lucide-react';
import { useVidFeatureFlag } from '../../../hooks/useVidFeatureFlag';
import type {
  ExplorationContext,
  MatchingIntelligence,
} from '../../../services/counselor/contracts/CounselorContract';

interface VidExploreCompanionProps {
  explorationContext?: ExplorationContext;
  matchingIntelligence?: MatchingIntelligence;
  onAskVid: (prompt: string) => void;
}

const CLASSIFICATION_COLORS: Record<string, string> = {
  safety: 'bg-green-500/20 text-green-300 border-green-500/30',
  match: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  reach: 'bg-red-500/20 text-red-300 border-red-500/30',
};

const VidExploreCompanion: React.FC<VidExploreCompanionProps> = ({
  explorationContext,
  matchingIntelligence,
  onAskVid,
}) => {
  const { vidEnabled } = useVidFeatureFlag();

  if (!vidEnabled) return null;
  if (!explorationContext && !matchingIntelligence) return null;

  const topSchools = matchingIntelligence?.topSchools?.slice(0, 3) ?? [];
  const activities = explorationContext?.explorationProfile?.suggestedActivities ?? [];

  return (
    <div data-testid="vid-explore-companion" className="space-y-4">
      {/* Post-Assessment Synthesis */}
      {explorationContext?.assessmentCompleted && (
        <div className="bg-white/5 rounded-xl p-5 border border-white/10">
          <div className="flex items-center gap-2 mb-3">
            <Compass size={16} className="text-purple-400" />
            <h4 className="text-sm font-semibold text-white">Your Exploration Profile</h4>
          </div>

          {explorationContext.riasecScores && (
            <div className="mb-3">
              <p className="text-xs text-white/50 mb-1.5">RIASEC Scores</p>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(explorationContext.riasecScores)
                  .sort(([, a], [, b]) => b - a)
                  .map(([key, val]) => (
                    <span
                      key={key}
                      className="px-2 py-0.5 text-xs rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30"
                    >
                      {key}: {val}
                    </span>
                  ))}
              </div>
            </div>
          )}

          {explorationContext.explorationProfile && (
            <div className="flex flex-wrap gap-1.5">
              {explorationContext.explorationProfile.strengthAreas.map((s) => (
                <span key={s} className="px-2 py-0.5 text-xs rounded-full bg-green-500/20 text-green-300 border border-green-500/30">
                  {s}
                </span>
              ))}
              {explorationContext.explorationProfile.growthAreas.map((g) => (
                <span key={g} className="px-2 py-0.5 text-xs rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {g}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* School Match Explainer */}
      {topSchools.length > 0 && (
        <div className="bg-white/5 rounded-xl p-5 border border-white/10">
          <div className="flex items-center gap-2 mb-3">
            <School size={16} className="text-purple-400" />
            <h4 className="text-sm font-semibold text-white">Schools to Explore</h4>
          </div>
          <div className="space-y-2">
            {topSchools.map((school) => (
              <div
                key={school.schoolId}
                className="flex items-center justify-between bg-white/5 rounded-lg px-3 py-2 border border-white/10"
              >
                <span className="text-sm text-white/90">{school.schoolName}</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-white/50">Fit: {school.fitScore}</span>
                  <span className={`px-2 py-0.5 text-xs rounded-full border ${CLASSIFICATION_COLORS[school.classification] || ''}`}>
                    {school.classification}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Interest Bridge Suggestions */}
      {activities.length > 0 && (
        <div className="bg-white/5 rounded-xl p-5 border border-white/10">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles size={16} className="text-purple-400" />
            <h4 className="text-sm font-semibold text-white">Activities to Try</h4>
          </div>
          <div className="flex flex-wrap gap-2">
            {activities.map((activity) => (
              <span
                key={activity}
                className="px-3 py-1.5 text-xs rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/20"
              >
                {activity}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Return Visit Prompts */}
      <div className="flex flex-wrap gap-2">
        {[
          'What careers match my interests?',
          'Explore activities for me',
          'What are my strengths?',
        ].map((prompt) => (
          <button
            key={prompt}
            onClick={() => onAskVid(prompt)}
            data-testid="ask-vid-chip"
            className="px-3 py-1.5 text-xs rounded-full bg-purple-600/20 text-purple-200 border border-purple-500/30 hover:bg-purple-500/30 transition-colors"
          >
            Ask Vid: {prompt}
          </button>
        ))}
      </div>
    </div>
  );
};

export default VidExploreCompanion;
