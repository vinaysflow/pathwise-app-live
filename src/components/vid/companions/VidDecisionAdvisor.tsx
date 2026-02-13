/**
 * VidDecisionAdvisor — Grade 12 (post-submit) inline card component.
 *
 * Celebration, offer comparison, financial aid appeal guidance,
 * waitlist strategy, and encouragement.
 *
 * Pure presentational: props in, JSX out, no data = no render.
 */

import React from 'react';
import { PartyPopper, Scale, DollarSign, Clock } from 'lucide-react';
import { useVidFeatureFlag } from '../../../hooks/useVidFeatureFlag';
import type { ScholarshipContext } from '../../../services/counselor/contracts/CounselorContract';

interface VidDecisionAdvisorProps {
  applicationState?: {
    totalApplications?: number;
    submittedCount?: number;
  };
  scholarshipContext?: ScholarshipContext;
  onAskVid: (prompt: string) => void;
}

const VidDecisionAdvisor: React.FC<VidDecisionAdvisorProps> = ({
  applicationState,
  scholarshipContext,
  onAskVid,
}) => {
  const { vidEnabled } = useVidFeatureFlag();

  if (!vidEnabled) return null;
  if (!applicationState?.submittedCount) return null;

  return (
    <div data-testid="vid-decision-advisor" className="space-y-4">
      {/* Celebration */}
      <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-xl p-5 border border-purple-500/20">
        <div className="flex items-center gap-2 mb-2">
          <PartyPopper size={16} className="text-purple-300" />
          <h4 className="text-sm font-semibold text-white">Congratulations!</h4>
        </div>
        <p className="text-xs text-white/70">
          You&apos;ve submitted {applicationState.submittedCount} application{applicationState.submittedCount !== 1 ? 's' : ''}.
          That&apos;s a huge accomplishment — take a moment to celebrate!
        </p>
      </div>

      {/* Action chips */}
      <div className="bg-white/5 rounded-xl p-5 border border-white/10 space-y-3">
        <h4 className="text-sm font-semibold text-white mb-1">What&apos;s Next?</h4>

        {/* Offer Comparison */}
        <button
          onClick={() => onAskVid('Compare my offers')}
          data-testid="ask-vid-chip"
          className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 transition-colors text-left"
        >
          <Scale size={16} className="text-purple-400 shrink-0" />
          <div>
            <p className="text-sm text-white/90">Compare my offers</p>
            <p className="text-xs text-white/50">Side-by-side analysis of your acceptances</p>
          </div>
        </button>

        {/* Financial Aid Appeal */}
        {scholarshipContext && (
          <button
            onClick={() => onAskVid('How do I appeal for more aid?')}
            data-testid="ask-vid-chip"
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 transition-colors text-left"
          >
            <DollarSign size={16} className="text-green-400 shrink-0" />
            <div>
              <p className="text-sm text-white/90">Appeal for more financial aid</p>
              <p className="text-xs text-white/50">
                {scholarshipContext.matchedCount} scholarship match{scholarshipContext.matchedCount !== 1 ? 'es' : ''} available
              </p>
            </div>
          </button>
        )}

        {/* Waitlist Strategy */}
        <button
          onClick={() => onAskVid('What should I do about waitlists?')}
          data-testid="ask-vid-chip"
          className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 transition-colors text-left"
        >
          <Clock size={16} className="text-amber-400 shrink-0" />
          <div>
            <p className="text-sm text-white/90">Waitlist strategy</p>
            <p className="text-xs text-white/50">How to improve your chances on waitlists</p>
          </div>
        </button>
      </div>
    </div>
  );
};

export default VidDecisionAdvisor;
