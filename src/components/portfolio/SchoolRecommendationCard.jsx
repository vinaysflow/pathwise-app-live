/**
 * SchoolRecommendationCard Component
 *
 * Displays an actionable school recommendation with:
 * - School name, location, and classification
 * - Admission probability and fit reasons
 * - Time estimate and balance impact
 * - Supplement information
 * - Add to Applications action button
 *
 * Design Philosophy: ACTIONABLE LEGO BRICK
 * - Shows specific, actionable data
 * - Clear call-to-action
 * - Visual hierarchy for scanning
 * - Accessible and responsive
 *
 * Built with TDD (40+ tests written first)
 */

import React from 'react';
import PropTypes from 'prop-types';

/**
 * Category color mapping for borders and backgrounds
 */
const CATEGORY_COLORS = {
  safety: 'border-green-500/30 bg-green-500/5',
  match: 'border-blue-500/30 bg-blue-500/5',
  reach: 'border-red-500/30 bg-red-500/5',
};

/**
 * SchoolRecommendationCard - Individual school recommendation
 *
 * @param {Object} school - Enriched school data with classification and metadata
 * @param {string} category - Category override (safety|match|reach)
 * @param {Function} onAdd - Callback when "Add to Applications" clicked
 */
const SchoolRecommendationCard = ({ school, category, onAdd }) => {
  // Determine category from school classification or prop
  const schoolCategory = category || school.classification?.category || 'match';
  const categoryColor = CATEGORY_COLORS[schoolCategory] || CATEGORY_COLORS.match;

  // Extract data with safe defaults
  const {
    name = 'Unknown School',
    location,
    classification = {},
    timeToAdd = 0,
    balanceImpact = 0,
    fitReasons = [],
    hasCommonApp = true,
    supplementCount = 0,
    supplementWordCount = 0,
  } = school;

  const { icon, chance = 0 } = classification;

  /**
   * Handle add button click
   */
  const handleAdd = () => {
    if (onAdd && typeof onAdd === 'function') {
      onAdd(school);
    }
  };

  /**
   * Format supplement information
   */
  const getSupplementInfo = () => {
    if (!hasCommonApp) {
      return 'Separate application';
    }
    if (supplementCount === 0) {
      return 'Common App only';
    }
    if (supplementCount === 1) {
      return `1 supplement (${supplementWordCount} words)`;
    }
    return `${supplementCount} supplements (${supplementWordCount} words total)`;
  };

  return (
    <div className={`glass rounded-lg p-3 border ${categoryColor}`}>
      {/* School Name & Location */}
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1">
          <h4 className="font-semibold text-white text-sm">
            {name}
          </h4>
          {location && (
            <div className="text-xs text-white/60">
              {location}
            </div>
          )}
        </div>
        {icon && (
          <div className="text-lg ml-2">{icon}</div>
        )}
      </div>

      {/* Match Info */}
      <div className="flex items-center gap-2 mb-2">
        <div className="text-xs text-white/70">
          =Ê <span className="font-semibold text-green-400">
            {chance}% match
          </span> for your profile
        </div>
        <div className="text-[10px] text-white/50 italic mt-0.5">
          Based on academic metrics only
        </div>
      </div>

      {/* Fit Reasons (max 2) */}
      {fitReasons && fitReasons.length > 0 && (
        <div className="space-y-1 mb-2">
          {fitReasons.slice(0, 2).map((reason, idx) => (
            <div key={idx} className="text-xs text-white/60 fit-reason">
               {reason}
            </div>
          ))}
        </div>
      )}

      {/* Supplement Info */}
      <div className="text-xs text-white/60 mb-2">
        =Ý {getSupplementInfo()}
      </div>

      {/* Time & Impact */}
      <div className="flex items-center justify-between text-xs mb-2">
        <div className="text-white/60">
          ñ  {timeToAdd} min to add
        </div>
        <div className="text-green-400 font-semibold">
          +{balanceImpact} points
        </div>
      </div>

      {/* Action Button */}
      <button
        onClick={handleAdd}
        className="w-full mt-2 py-1.5 bg-white/10 hover:bg-white/20 rounded text-xs text-white font-medium transition-colors"
        aria-label={`Add ${name} to applications`}
      >
        + Add to Applications
      </button>
    </div>
  );
};

SchoolRecommendationCard.propTypes = {
  school: PropTypes.shape({
    id: PropTypes.string,
    name: PropTypes.string.isRequired,
    location: PropTypes.string,
    classification: PropTypes.shape({
      label: PropTypes.string,
      category: PropTypes.oneOf(['safety', 'match', 'reach', 'possible']),
      chance: PropTypes.number,
      color: PropTypes.string,
      icon: PropTypes.string,
    }),
    timeToAdd: PropTypes.number,
    balanceImpact: PropTypes.number,
    fitReasons: PropTypes.arrayOf(PropTypes.string),
    hasCommonApp: PropTypes.bool,
    supplementCount: PropTypes.number,
    supplementWordCount: PropTypes.number,
  }).isRequired,
  category: PropTypes.oneOf(['safety', 'match', 'reach']),
  onAdd: PropTypes.func,
};

SchoolRecommendationCard.defaultProps = {
  category: null,
  onAdd: null,
};

export default SchoolRecommendationCard;
