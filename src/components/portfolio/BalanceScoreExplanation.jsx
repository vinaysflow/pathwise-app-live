/**
 * BalanceScoreExplanation - Atomic Lego Brick Component
 *
 * Shows detailed breakdown of WHY portfolio balance score is what it is.
 * Addresses #1 Reddit pain point: Students don't understand their score.
 *
 * Design Philosophy: LEGO BRICK
 * - Single responsibility: Explain score breakdown
 * - Reusable: Works with any scoring breakdown
 * - Composable: Used inside PortfolioBalanceCard
 * - Self-contained: All styling internal
 * - Collapsible: Progressive disclosure (don't overwhelm)
 *
 * TDD: Built test-first with 27 comprehensive unit tests
 *
 * @param {ScoringBreakdown} scoringBreakdown - Detailed scoring breakdown
 * @param {number} safety - Count of safety schools
 * @param {number} match - Count of match schools
 * @param {number} reach - Count of reach schools
 */

import React, { useState } from 'react';
import PropTypes from 'prop-types';

const BalanceScoreExplanation = ({
  scoringBreakdown,
  safety = 0,
  match = 0,
  reach = 0
}) => {
  // Don't render if no breakdown data
  if (!scoringBreakdown) {
    return null;
  }

  // Local state for expand/collapse
  const [expanded, setExpanded] = useState(false);

  // Safely extract breakdown values with defaults
  const {
    safetyPoints = 0,
    safetyMaxPoints = 35,
    matchPoints = 0,
    matchMaxPoints = 45,
    reachPoints = 0,
    reachMaxPoints = 20,
    penalties = []
  } = scoringBreakdown;

  return (
    <div className="mt-4 pt-4 border-t border-white/10">
      {/* Toggle Button */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="text-sm font-semibold text-white/90 flex items-center gap-2 hover:text-white transition-colors w-full text-left"
        type="button"
        aria-expanded={expanded}
      >
        <span>❓ Why This Score?</span>
        <span className="text-xs">{expanded ? '▼' : '▶'}</span>
      </button>

      {/* Expanded Content */}
      {expanded && (
        <div className="mt-3 space-y-2">
          {/* Safety Schools Breakdown */}
          <div className="text-xs">
            <div className="flex justify-between items-center">
              <span className="text-white/80">
                <span className="mr-1">🟢</span>
                Safety Schools ({safety})
              </span>
              <span className="text-white/70 font-mono">
                {safetyPoints}/{safetyMaxPoints} pts
              </span>
            </div>

            {/* Show penalty if safety has one */}
            {penalties
              .filter((p) => p.category === 'safety')
              .map((penalty, idx) => (
                <div
                  key={`safety-penalty-${idx}`}
                  className="ml-5 mt-1 text-white/60 flex items-start gap-1"
                >
                  <span>↳</span>
                  <span className="flex-1">{penalty.reason}</span>
                  <span className="text-red-400 font-mono">
                    {penalty.pointsLost} pts
                  </span>
                </div>
              ))}
          </div>

          {/* Match Schools Breakdown */}
          <div className="text-xs">
            <div className="flex justify-between items-center">
              <span className="text-white/80">
                <span className="mr-1">🔵</span>
                Match Schools ({match})
              </span>
              <span className="text-white/70 font-mono">
                {matchPoints}/{matchMaxPoints} pts
              </span>
            </div>

            {/* Show penalty if match has one */}
            {penalties
              .filter((p) => p.category === 'match')
              .map((penalty, idx) => (
                <div
                  key={`match-penalty-${idx}`}
                  className="ml-5 mt-1 text-white/60 flex items-start gap-1"
                >
                  <span>↳</span>
                  <span className="flex-1">{penalty.reason}</span>
                  <span className="text-red-400 font-mono">
                    {penalty.pointsLost} pts
                  </span>
                </div>
              ))}
          </div>

          {/* Reach Schools Breakdown */}
          <div className="text-xs">
            <div className="flex justify-between items-center">
              <span className="text-white/80">
                <span className="mr-1">🔴</span>
                Reach Schools ({reach})
              </span>
              <span className="text-white/70 font-mono">
                {reachPoints}/{reachMaxPoints} pts
              </span>
            </div>

            {/* Show penalty if reach has one */}
            {penalties
              .filter((p) => p.category === 'reach')
              .map((penalty, idx) => (
                <div
                  key={`reach-penalty-${idx}`}
                  className="ml-5 mt-1 text-white/60 flex items-start gap-1"
                >
                  <span>↳</span>
                  <span className="flex-1">{penalty.reason}</span>
                  <span className="text-red-400 font-mono">
                    {penalty.pointsLost} pts
                  </span>
                </div>
              ))}
          </div>

          {/* Summary (if any penalties exist) */}
          {penalties.length > 0 && (
            <div className="mt-3 pt-2 border-t border-white/5 text-xs text-white/60">
              <div className="flex justify-between">
                <span>Total Impact:</span>
                <span className="text-red-400 font-mono">
                  {penalties.reduce((sum, p) => sum + p.pointsLost, 0)} pts
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

BalanceScoreExplanation.propTypes = {
  scoringBreakdown: PropTypes.shape({
    safetyPoints: PropTypes.number,
    safetyMaxPoints: PropTypes.number,
    matchPoints: PropTypes.number,
    matchMaxPoints: PropTypes.number,
    reachPoints: PropTypes.number,
    reachMaxPoints: PropTypes.number,
    penalties: PropTypes.arrayOf(
      PropTypes.shape({
        category: PropTypes.oneOf(['safety', 'match', 'reach']).isRequired,
        reason: PropTypes.string.isRequired,
        pointsLost: PropTypes.number.isRequired
      })
    )
  }),
  safety: PropTypes.number,
  match: PropTypes.number,
  reach: PropTypes.number
};

export default BalanceScoreExplanation;
