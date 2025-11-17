import React from 'react';
import PropTypes from 'prop-types';
import PortfolioStatBox from './PortfolioStatBox';
import BalanceScoreDisplay from './BalanceScoreDisplay';
import BalanceScoreExplanation from './BalanceScoreExplanation';
import PortfolioRecommendations from './PortfolioRecommendations';

/**
 * PortfolioBalanceCard - Container Lego Brick Component
 *
 * Assembles all portfolio balance atomic components into a complete widget
 *
 * Design Philosophy: LEGO CONTAINER
 * - Composition: Assembles smaller bricks (StatBox, ScoreDisplay, Recommendations)
 * - Single responsibility: Display complete portfolio balance
 * - Reusable: Works on Dashboard, Results page, any page
 * - Props down: Accepts portfolioBalance object, passes data to children
 *
 * TDD: Built test-first with integration testing
 *
 * @param {Object} portfolioBalance - Portfolio balance data from calculatePortfolioBalance()
 * @param {number} portfolioBalance.safety - Count of safety schools
 * @param {number} portfolioBalance.match - Count of match schools
 * @param {number} portfolioBalance.reach - Count of reach schools
 * @param {number} portfolioBalance.possible - Count of possible match schools
 * @param {number} portfolioBalance.total - Total school count
 * @param {number} portfolioBalance.score - Balance score (0-100)
 * @param {string} portfolioBalance.riskLevel - Risk level text
 * @param {string} portfolioBalance.riskColor - Risk color indicator
 * @param {string[]} portfolioBalance.recommendations - Recommendation strings
 */
const PortfolioBalanceCard = ({ portfolioBalance }) => {
  // Don't render if no data or no schools
  if (!portfolioBalance || portfolioBalance.total === 0) {
    return null;
  }

  const { safety, match, reach, possible, total, score, riskLevel, riskColor, recommendations, scoringBreakdown } = portfolioBalance;

  return (
    <div className="glass rounded-xl p-5 md:p-6">
      {/* Title */}
      <h2 className="text-lg md:text-xl font-bold text-white mb-4 flex items-center gap-2">
        <span>📊</span>
        Portfolio Balance
      </h2>

      {/* 4-column grid of stat boxes */}
      <div className="grid grid-cols-4 gap-3 md:gap-4 mb-4" data-testid="stat-grid">
        <PortfolioStatBox
          count={reach}
          label="Reach"
          ideal="2-3 ideal"
          color="red"
        />
        <PortfolioStatBox
          count={match}
          label="Match"
          ideal="4-6 ideal"
          color="yellow"
        />
        <PortfolioStatBox
          count={safety}
          label="Safety"
          ideal="2-3 ideal"
          color="green"
        />
        <PortfolioStatBox
          count={possible}
          label="Possible"
          ideal="Info"
          color="amber"
        />
      </div>

      {/* Balance Score Display */}
      <BalanceScoreDisplay
        score={score}
        riskLevel={riskLevel}
        riskColor={riskColor}
        total={total}
      />

      {/* Balance Score Explanation (NEW) */}
      <BalanceScoreExplanation
        scoringBreakdown={scoringBreakdown}
        safety={safety}
        match={match}
        reach={reach}
      />

      {/* Recommendations */}
      <PortfolioRecommendations recommendations={recommendations} />
    </div>
  );
};

PortfolioBalanceCard.propTypes = {
  portfolioBalance: PropTypes.shape({
    safety: PropTypes.number.isRequired,
    match: PropTypes.number.isRequired,
    reach: PropTypes.number.isRequired,
    possible: PropTypes.number.isRequired,
    total: PropTypes.number.isRequired,
    score: PropTypes.number.isRequired,
    riskLevel: PropTypes.oneOf(['LOW RISK', 'MODERATE RISK', 'HIGH RISK']).isRequired,
    riskColor: PropTypes.oneOf(['green', 'yellow', 'red']).isRequired,
    recommendations: PropTypes.arrayOf(PropTypes.string)
  })
};

export default PortfolioBalanceCard;
