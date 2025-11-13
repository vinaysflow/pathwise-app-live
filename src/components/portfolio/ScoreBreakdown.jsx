/**
 * ScoreBreakdown Component - Phase 2.2
 *
 * Visualizes enhanced matching scores with:
 * - Letter grade display (A+ to F)
 * - 4 dimension scores with progress bars
 * - Compact and expanded modes
 * - Accessibility features
 */

import React from 'react';
import PropTypes from 'prop-types';

export const ScoreBreakdown = ({ enhancedScores, compact = false, onDimensionClick }) => {
  // Handle null/missing scores
  if (!enhancedScores) {
    return (
      <div
        data-testid="score-breakdown"
        className="bg-white/5 backdrop-blur-md rounded-xl p-4 border border-white/10"
      >
        <p className="text-white/60 text-center">No score data available</p>
      </div>
    );
  }

  const {
    letterGrade,
    emoji,
    percentageScore,
    breakdown,
  } = enhancedScores;

  // Color mapping for letter grades
  const getGradeColor = (grade) => {
    const colors = {
      'A+': 'text-green-400 border-green-500/30 bg-green-500/10',
      'A': 'text-green-400 border-green-500/30 bg-green-500/10',
      'B+': 'text-blue-400 border-blue-500/30 bg-blue-500/10',
      'B': 'text-blue-400 border-blue-500/30 bg-blue-500/10',
      'C': 'text-yellow-400 border-yellow-500/30 bg-yellow-500/10',
      'D': 'text-orange-400 border-orange-500/30 bg-orange-500/10',
      'F': 'text-red-400 border-red-500/30 bg-red-500/10',
    };
    return colors[grade] || colors['F'];
  };

  // Color for progress bars based on percentage
  const getProgressColor = (percentage) => {
    if (percentage >= 80) return 'bg-gradient-to-r from-green-500 to-emerald-500';
    if (percentage >= 60) return 'bg-gradient-to-r from-blue-500 to-cyan-500';
    if (percentage >= 40) return 'bg-gradient-to-r from-yellow-500 to-orange-500';
    return 'bg-gradient-to-r from-red-500 to-pink-500';
  };

  // Dimension configuration
  const dimensions = [
    { key: 'programFit', label: 'Program Fit', icon: '📚' },
    { key: 'financialFit', label: 'Financial Fit', icon: '💰' },
    { key: 'outcomesFit', label: 'Outcomes Fit', icon: '🎯' },
    { key: 'diversityFit', label: 'Diversity Fit', icon: '🌍' },
  ];

  // Compact mode - show only grade
  if (compact) {
    return (
      <div
        data-testid="score-breakdown"
        className="compact bg-white/5 backdrop-blur-md rounded-lg p-3 border border-white/10"
      >
        <div className="flex items-center gap-3">
          <div
            data-testid="letter-grade"
            className={`text-2xl font-bold ${getGradeColor(letterGrade)} px-4 py-2 rounded-lg border`}
          >
            {emoji} {letterGrade}
          </div>
          <div className="text-white/60 text-sm">{percentageScore}%</div>
        </div>
      </div>
    );
  }

  // Full breakdown mode
  return (
    <div
      data-testid="score-breakdown"
      className="bg-white/5 backdrop-blur-md rounded-xl p-4 md:p-6 border border-white/10 space-y-4"
    >
      {/* Header with letter grade */}
      <div className="flex items-center justify-between">
        <h3 className="text-white font-semibold text-lg">Enhanced Match Score</h3>
        <div
          data-testid="letter-grade"
          className={`text-3xl font-bold ${getGradeColor(letterGrade)} px-4 py-2 rounded-lg border`}
        >
          {emoji} {letterGrade}
        </div>
      </div>

      {/* Percentage display */}
      <div className="text-center">
        <div className="text-4xl font-bold text-white mb-1">{percentageScore}%</div>
        <div className="text-white/60 text-sm">Overall Match</div>
      </div>

      {/* Dimension breakdowns */}
      <div className="space-y-3">
        {dimensions.map(({ key, label, icon }) => {
          const dim = breakdown[key];
          if (!dim) return null;

          const { score, maxScore, percentage } = dim;

          return (
            <div key={key} className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span>{icon}</span>
                  <span className="text-white font-medium">{label}</span>
                  <button
                    type="button"
                    onClick={() => onDimensionClick && onDimensionClick(key)}
                    className="text-white/40 hover:text-white/80 transition-colors text-xs"
                    aria-label={`More info about ${label}`}
                  >
                    ⓘ
                  </button>
                </div>
                <span className="text-white/60">
                  {score}/{maxScore}
                </span>
              </div>

              {/* Progress bar */}
              <div className="relative w-full h-2 bg-white/10 rounded-full overflow-hidden">
                <div
                  role="progressbar"
                  aria-label={`${label} score: ${percentage}%`}
                  aria-valuenow={percentage}
                  aria-valuemin="0"
                  aria-valuemax="100"
                  className={`absolute top-0 left-0 h-full ${getProgressColor(percentage)} transition-all duration-500`}
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

ScoreBreakdown.propTypes = {
  enhancedScores: PropTypes.shape({
    programFit: PropTypes.number.isRequired,
    financialFit: PropTypes.number.isRequired,
    outcomesFit: PropTypes.number.isRequired,
    diversityFit: PropTypes.number.isRequired,
    totalScore: PropTypes.number.isRequired,
    percentageScore: PropTypes.number.isRequired,
    letterGrade: PropTypes.oneOf(['A+', 'A', 'B+', 'B', 'C', 'D', 'F']).isRequired,
    emoji: PropTypes.string.isRequired,
    breakdown: PropTypes.shape({
      programFit: PropTypes.shape({
        score: PropTypes.number.isRequired,
        maxScore: PropTypes.number.isRequired,
        percentage: PropTypes.number.isRequired,
      }).isRequired,
      financialFit: PropTypes.shape({
        score: PropTypes.number.isRequired,
        maxScore: PropTypes.number.isRequired,
        percentage: PropTypes.number.isRequired,
      }).isRequired,
      outcomesFit: PropTypes.shape({
        score: PropTypes.number.isRequired,
        maxScore: PropTypes.number.isRequired,
        percentage: PropTypes.number.isRequired,
      }).isRequired,
      diversityFit: PropTypes.shape({
        score: PropTypes.number.isRequired,
        maxScore: PropTypes.number.isRequired,
        percentage: PropTypes.number.isRequired,
      }).isRequired,
    }).isRequired,
  }),
  compact: PropTypes.bool,
  onDimensionClick: PropTypes.func,
};

ScoreBreakdown.defaultProps = {
  compact: false,
  enhancedScores: null,
  onDimensionClick: null,
};
