import React from 'react';
import PropTypes from 'prop-types';

/**
 * BalanceScoreSection - Portfolio Balance Display (LEGO Brick)
 *
 * Shows portfolio balance score with actionable recommendations
 * Inspired by production mypathwiz.com design
 *
 * Design Philosophy: LEGO BRICK
 * - Single responsibility: Display balance score + recommendations
 * - Reusable: Works anywhere portfolio balance is needed
 * - Composable: Standalone but fits in any layout
 * - Self-contained: All logic and styling internal
 *
 * @param {Object} portfolioBalance - Balance data from calculatePortfolioBalance
 * @param {number} portfolioBalance.score - Balance score 0-100
 * @param {string} portfolioBalance.riskLevel - "LOW RISK" | "MODERATE RISK" | "HIGH RISK"
 * @param {string} portfolioBalance.riskColor - "green" | "yellow" | "red"
 * @param {string[]} portfolioBalance.recommendations - List of recommendations
 * @param {number} portfolioBalance.reach - Count of reach schools
 * @param {number} portfolioBalance.match - Count of match schools
 * @param {number} portfolioBalance.safety - Count of safety schools
 * @param {number} portfolioBalance.total - Total school count
 */
const BalanceScoreSection = ({ portfolioBalance }) => {
  if (!portfolioBalance) {
    return null;
  }

  const { score, riskLevel, riskColor, recommendations, reach, match, safety, total } = portfolioBalance;

  // Map risk color to Tailwind classes
  const getScoreColorClass = () => {
    if (riskColor === 'green') return 'text-green-400';
    if (riskColor === 'yellow') return 'text-yellow-400';
    return 'text-red-400';
  };

  const getProgressBarClass = () => {
    if (riskColor === 'green') return 'bg-green-500';
    if (riskColor === 'yellow') return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const getRiskEmoji = () => {
    if (riskColor === 'green') return '✅';
    if (riskColor === 'yellow') return '⚠️';
    return '❌';
  };

  return (
    <div
      className="glass rounded-xl p-4 md:p-6 border border-white/10"
      data-testid="balance-score-section"
    >
      {/* Header with Score */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-4">
        <div className="flex items-center gap-3">
          <span className="text-3xl" role="img" aria-label={riskLevel}>
            {getRiskEmoji()}
          </span>
          <div>
            <h3 className="text-xl font-bold text-white">
              Portfolio Balance
            </h3>
            <p className="text-white/60 text-sm">
              {reach} reach • {match} match • {safety} safety schools
            </p>
          </div>
        </div>

        {/* Balance Score Display */}
        <div className="flex flex-col items-end">
          <div className={`text-4xl md:text-5xl font-bold ${getScoreColorClass()}`}>
            {score}<span className="text-2xl text-white/60">/100</span>
          </div>
          <div className="text-sm text-white/70 uppercase tracking-wide mt-1">
            {riskLevel === 'LOW RISK' && 'Good'}
            {riskLevel === 'MODERATE RISK' && 'Needs Work'}
            {riskLevel === 'HIGH RISK' && 'High Risk'}
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-4">
        <div className="h-2 bg-white/10 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-500 ${getProgressBarClass()}`}
            style={{ width: `${score}%` }}
            role="progressbar"
            aria-valuenow={score}
            aria-valuemin="0"
            aria-valuemax="100"
          ></div>
        </div>
      </div>

      {/* Recommendations */}
      {recommendations && recommendations.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-white/80 uppercase tracking-wide">
            Recommendations:
          </h4>
          <ul className="space-y-1.5" data-testid="recommendations-list">
            {recommendations.map((rec, index) => (
              <li
                key={index}
                className="flex items-start gap-2 text-sm text-white/70"
              >
                <span className="text-blue-400 mt-0.5">•</span>
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

BalanceScoreSection.propTypes = {
  portfolioBalance: PropTypes.shape({
    score: PropTypes.number.isRequired,
    riskLevel: PropTypes.string.isRequired,
    riskColor: PropTypes.string.isRequired,
    recommendations: PropTypes.arrayOf(PropTypes.string),
    reach: PropTypes.number.isRequired,
    match: PropTypes.number.isRequired,
    safety: PropTypes.number.isRequired,
    total: PropTypes.number.isRequired,
  }),
};

export default BalanceScoreSection;
