import React from 'react';
import PropTypes from 'prop-types';

/**
 * PortfolioStatBox - Atomic Lego Brick Component
 *
 * Displays a single statistic for portfolio balance (Reach/Match/Safety/Possible)
 *
 * Design Philosophy: LEGO BRICK
 * - Single responsibility: Display one portfolio stat
 * - Reusable: Works for any category
 * - Composable: Used inside PortfolioBalanceCard
 * - Self-contained: All styling internal
 *
 * TDD: Built test-first with 100% coverage
 *
 * @param {number} count - Number of schools in this category
 * @param {string} label - Display label (e.g., "Reach Schools")
 * @param {string} ideal - Ideal range text (e.g., "2-3 ideal")
 * @param {string} color - Color variant: "red"|"yellow"|"green"|"amber"
 */
const PortfolioStatBox = ({ count, label, ideal, color = 'yellow' }) => {
  // Color mapping for backgrounds, borders, and text
  const colorClasses = {
    red: {
      bg: 'bg-red-500/10',
      border: 'border-red-500/20',
      text: 'text-red-300',
      idealText: 'text-red-400/60'
    },
    yellow: {
      bg: 'bg-yellow-500/10',
      border: 'border-yellow-500/20',
      text: 'text-yellow-300',
      idealText: 'text-yellow-400/60'
    },
    green: {
      bg: 'bg-green-500/10',
      border: 'border-green-500/20',
      text: 'text-green-300',
      idealText: 'text-green-400/60'
    },
    amber: {
      bg: 'bg-amber-500/10',
      border: 'border-amber-500/20',
      text: 'text-amber-300',
      idealText: 'text-amber-400/60'
    }
  };

  const colors = colorClasses[color] || colorClasses.yellow;

  return (
    <div
      className={`${colors.bg} rounded-lg p-3 md:p-4 border ${colors.border}`}
      data-testid="portfolio-stat-box"
    >
      {/* Count - Large and prominent */}
      <div className={`text-2xl md:text-3xl font-bold ${colors.text} mb-2`}>
        {count}
      </div>

      {/* Label */}
      <div className="text-white/70 text-xs md:text-sm mt-1">
        {label}
      </div>

      {/* Ideal guidance */}
      {ideal && (
        <div className={`${colors.idealText} text-xs mt-1`}>
          {ideal}
        </div>
      )}
    </div>
  );
};

PortfolioStatBox.propTypes = {
  count: PropTypes.number.isRequired,
  label: PropTypes.string.isRequired,
  ideal: PropTypes.string,
  color: PropTypes.oneOf(['red', 'yellow', 'green', 'amber']).isRequired
};

export default PortfolioStatBox;
