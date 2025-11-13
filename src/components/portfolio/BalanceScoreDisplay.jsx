import React from 'react';
import PropTypes from 'prop-types';
import LetterGradeDisplay from './LetterGradeDisplay';

/**
 * BalanceScoreDisplay - Atomic Lego Brick Component
 *
 * Displays the portfolio balance score (0-100) with risk level assessment
 *
 * Design Philosophy: LEGO BRICK
 * - Single responsibility: Display balance score + risk level
 * - Reusable: Works for any score/risk combination
 * - Composable: Used inside PortfolioBalanceCard
 * - Self-contained: All styling and logic internal
 *
 * TDD: Built test-first with 100% coverage
 *
 * @param {number} score - Balance score (0-100)
 * @param {string} riskLevel - Risk level: "LOW RISK"|"MODERATE RISK"|"HIGH RISK"
 * @param {string} riskColor - Color indicator: "green"|"yellow"|"red"
 * @param {number} total - Total number of schools
 */
const BalanceScoreDisplay = ({ score, riskLevel, riskColor, total }) => {
  // Map risk level to display text with emoji
  const getRiskDisplay = () => {
    if (riskColor === 'green') return '✅ Well Balanced';
    if (riskColor === 'yellow') return '⚠️ Needs Adjustment';
    return '❌ High Risk';
  };

  // Map risk color to Tailwind classes
  const getRiskColorClass = () => {
    if (riskColor === 'green') return 'text-green-400';
    if (riskColor === 'yellow') return 'text-yellow-400';
    return 'text-red-400';
  };

  // Pluralize "school" vs "schools"
  const schoolText = total === 1 ? 'school' : 'schools';

  return (
    <div className="text-center pt-4 border-t border-white/10">
      {/* Letter Grade Display - Scoir-inspired A-F grading */}
      <div className="mb-3">
        <LetterGradeDisplay score={score} />
      </div>

      {/* Numeric Balance Score */}
      <div className="text-sm font-medium text-white/70 mb-2">
        Balance Score: {score}/100
      </div>

      {/* Risk Level with color-coded styling */}
      <div className={`text-sm ${getRiskColorClass()}`}>
        {getRiskDisplay()}
      </div>

      {/* Total school count */}
      <div className="text-xs text-white/60 mt-1">
        Total: {total} {schoolText}
      </div>
    </div>
  );
};

BalanceScoreDisplay.propTypes = {
  score: PropTypes.number.isRequired,
  riskLevel: PropTypes.oneOf(['LOW RISK', 'MODERATE RISK', 'HIGH RISK']).isRequired,
  riskColor: PropTypes.oneOf(['green', 'yellow', 'red']).isRequired,
  total: PropTypes.number.isRequired
};

export default BalanceScoreDisplay;
