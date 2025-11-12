import React from 'react';
import PropTypes from 'prop-types';

/**
 * PortfolioRecommendations - Atomic Lego Brick Component
 *
 * Displays actionable recommendations for portfolio balance
 *
 * Design Philosophy: LEGO BRICK
 * - Single responsibility: Display recommendations list
 * - Reusable: Works with any recommendation array
 * - Composable: Used inside PortfolioBalanceCard
 * - Self-contained: All styling internal
 *
 * TDD: Built test-first with 100% coverage
 *
 * @param {string[]} recommendations - Array of recommendation strings
 */
const PortfolioRecommendations = ({ recommendations }) => {
  // Don't render if no recommendations
  if (!recommendations || recommendations.length === 0) {
    return null;
  }

  return (
    <div className="mt-4 pt-4 border-t border-white/10">
      {/* Heading */}
      <div className="text-sm font-semibold text-white/90 mb-2">
        💡 Recommendations:
      </div>

      {/* Recommendations list */}
      <div className="space-y-1">
        {recommendations.map((rec, idx) => (
          <div key={idx} className="text-xs text-white/70">
            • {rec}
          </div>
        ))}
      </div>
    </div>
  );
};

PortfolioRecommendations.propTypes = {
  recommendations: PropTypes.arrayOf(PropTypes.string)
};

export default PortfolioRecommendations;
