/**
 * SmartRecommendations Component
 *
 * Container component that orchestrates smart portfolio recommendations.
 * Shows specific, actionable schools to add/remove/replace with reasoning.
 *
 * Design Philosophy: SMART CONTAINER
 * - Generates recommendations using recommendation engine
 * - Displays 4 sections: Quick Wins, Safety to Add, Match to Add, Reach to Replace
 * - Shows empty state when portfolio is balanced
 * - Uses memoization for performance
 *
 * Built with TDD (30+ tests written first)
 */

import React, { useMemo } from 'react';
import PropTypes from 'prop-types';
import { generateSmartRecommendations } from '../../services/recommendations/portfolioRecommendationEngine';
import SchoolRecommendationCard from './SchoolRecommendationCard';

/**
 * SmartRecommendations - Container for actionable portfolio recommendations
 *
 * @param {Object} portfolioBalance - Current portfolio balance data
 * @param {Object} student - Student profile
 * @param {Array} applications - Current applications
 * @param {Array} allSchools - All available schools from database
 * @param {Function} onAddSchool - Callback when user clicks "Add to Applications"
 */
const SmartRecommendations = ({ portfolioBalance, student, applications, allSchools, onAddSchool }) => {
  // Validate required props
  if (!portfolioBalance || !student) {
    return null;
  }

  // Memoize arrays so useMemo deps are stable references (not new arrays every render)
  const safeApplications = useMemo(() => applications || [], [applications]);
  const safeAllSchools = useMemo(() => {
    const all = allSchools || [];
    // Cap at 200 schools to prevent render freeze from classifying 2000+ schools synchronously
    if (all.length <= 200) return all;
    return all.slice(0, 200);
  }, [allSchools]);

  // Generate recommendations using memoization for performance
  const recommendations = useMemo(() => {
    if (safeAllSchools.length === 0) return { isEmpty: true, safetyToAdd: [], matchToAdd: [], reachToReplace: [], quickWins: [] };
    return generateSmartRecommendations({
      portfolioBalance,
      student,
      applications: safeApplications,
      allSchools: safeAllSchools,
    });
  }, [portfolioBalance, student, safeApplications, safeAllSchools]);

  // Show empty state if portfolio is well-balanced
  if (!recommendations || recommendations.isEmpty) {
    return (
      <div className="text-white/70 text-sm">
         Your portfolio is well-balanced!
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Quick Wins Section (Show first - immediate action) */}
      {recommendations.quickWins && recommendations.quickWins.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-white/90 mb-2">
            ⚡ Quick Wins - Add in {"<"}30 Minutes
          </h3>
          <div className="space-y-2">
            {recommendations.quickWins.map((school) => (
              <SchoolRecommendationCard
                key={school.id || school.name}
                school={school}
                category={school.classification?.category}
                onAdd={onAddSchool}
              />
            ))}
          </div>
        </div>
      )}

      {/* Safety Schools to Add */}
      {recommendations.safetyToAdd && recommendations.safetyToAdd.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-white/90 mb-2">
            🎯 Recommended Safety Schools
          </h3>
          <div className="space-y-2">
            {recommendations.safetyToAdd.map((school) => (
              <SchoolRecommendationCard
                key={school.id || school.name}
                school={school}
                category="safety"
                onAdd={onAddSchool}
              />
            ))}
          </div>
        </div>
      )}

      {/* Match Schools to Add */}
      {recommendations.matchToAdd && recommendations.matchToAdd.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-white/90 mb-2">
            🎯 Recommended Match Schools
          </h3>
          <div className="space-y-2">
            {recommendations.matchToAdd.map((school) => (
              <SchoolRecommendationCard
                key={school.id || school.name}
                school={school}
                category="match"
                onAdd={onAddSchool}
              />
            ))}
          </div>
        </div>
      )}

      {/* Reach Schools to Replace (show replacements differently) */}
      {recommendations.reachToReplace && recommendations.reachToReplace.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-white/90 mb-2">
            🔄 Consider Replacing These Reaches
          </h3>
          <div className="space-y-3">
            {recommendations.reachToReplace.map((replacement) => (
              <div key={replacement.current.id || replacement.current.name} className="glass rounded-lg p-3 border border-yellow-500/30">
                {/* Current School */}
                <div className="text-xs text-white/60 mb-2">
                  =4 <span className="font-semibold text-red-400">
                    {replacement.current.schoolData?.name || replacement.current.name}
                  </span> ({replacement.current.classification?.chance || 0}% chance)
                </div>

                {/* Suggestion Arrow */}
                <div className="text-xs text-white/60 mb-2 pl-4">
                  � Replace with:
                </div>

                {/* Better Alternative */}
                <div className="pl-4">
                  <SchoolRecommendationCard
                    school={replacement.betterOption}
                    category="reach"
                    onAdd={onAddSchool}
                  />
                </div>

                {/* Reasons */}
                {replacement.reasons && replacement.reasons.length > 0 && (
                  <div className="mt-2 text-xs text-white/60 space-y-1">
                    {replacement.reasons.map((reason, idx) => (
                      <div key={idx}> {reason}</div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

SmartRecommendations.propTypes = {
  portfolioBalance: PropTypes.shape({
    safety: PropTypes.number,
    match: PropTypes.number,
    reach: PropTypes.number,
    possible: PropTypes.number,
    total: PropTypes.number,
    score: PropTypes.number,
    riskLevel: PropTypes.string,
    riskColor: PropTypes.string,
    recommendations: PropTypes.arrayOf(PropTypes.string),
  }),
  student: PropTypes.shape({
    gpa: PropTypes.number,
    satScore: PropTypes.number,
    actScore: PropTypes.number,
  }),
  applications: PropTypes.arrayOf(PropTypes.object),
  allSchools: PropTypes.arrayOf(PropTypes.object),
  onAddSchool: PropTypes.func,
};

export default SmartRecommendations;
