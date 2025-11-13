/**
 * RecommendationBadge Component
 *
 * Displays "Should I Apply?" guidance badges for college recommendations.
 *
 * Architecture: Atomic Lego Brick Component
 * - Reusable across different views (results, portfolio, detail pages)
 * - Single responsibility: Display recommendation information
 * - No business logic (consumes RecommendationEngine output)
 * - Fully accessible with ARIA labels
 *
 * Design: Follows existing PathWise patterns
 * - Color-coded borders (red/green/blue/yellow)
 * - Rounded corners, padding, clean typography
 * - Responsive and mobile-friendly
 *
 * @param {Object} props
 * @param {RecommendationResult} props.recommendation - Recommendation data from engine
 */

import React from 'react';
import PropTypes from 'prop-types';

/**
 * Color mapping for badge styling
 * Maps recommendation colors to Tailwind CSS classes
 */
const COLOR_STYLES = {
  red: {
    border: 'border-red-400',
    text: 'text-red-400',
    bg: 'bg-red-900/10',
  },
  green: {
    border: 'border-green-400',
    text: 'text-green-400',
    bg: 'bg-green-900/10',
  },
  blue: {
    border: 'border-blue-400',
    text: 'text-blue-400',
    bg: 'bg-blue-900/10',
  },
  yellow: {
    border: 'border-yellow-400',
    text: 'text-yellow-400',
    bg: 'bg-yellow-900/10',
  },
};

const RecommendationBadge = ({ recommendation }) => {
  const { label, message, color } = recommendation;

  // Get color-specific styles
  const styles = COLOR_STYLES[color] || COLOR_STYLES.blue;

  return (
    <div
      data-testid="recommendation-badge"
      role="status"
      aria-label={`Application recommendation: ${label}`}
      className={`
        rounded-lg border-2 p-3
        ${styles.border}
        ${styles.bg}
        transition-all duration-200
      `}
    >
      {/* Label */}
      <div className={`font-semibold text-sm mb-1 ${styles.text}`}>
        {label}
      </div>

      {/* Message */}
      {message && (
        <div className="text-gray-300 text-xs leading-relaxed">
          {message}
        </div>
      )}
    </div>
  );
};

RecommendationBadge.propTypes = {
  recommendation: PropTypes.shape({
    label: PropTypes.string.isRequired,
    message: PropTypes.string.isRequired,
    reasoning: PropTypes.string.isRequired,
    color: PropTypes.oneOf(['red', 'green', 'blue', 'yellow']).isRequired,
    priority: PropTypes.number.isRequired,
  }).isRequired,
};

export default RecommendationBadge;
