/**
 * ScholarshipCard Component
 *
 * Displays scholarship information in a card format with:
 * - Amount and total value (if renewable)
 * - Categories/tags
 * - Warning system (missing requirements, may not qualify)
 * - Info grid (ROI, effort, deadline, match score)
 * - Apply button with external link
 *
 * Features glassmorphism styling optimized for dark backgrounds.
 *
 * @component
 * @example
 * ```tsx
 * <ScholarshipCard
 *   scholarship={{
 *     name: "Merit Scholarship",
 *     amount: 5000,
 *     effort: "medium",
 *     deadline: "2025-12-31",
 *     daysUntilDeadline: 45,
 *     matchScore: 85,
 *     url: "https://example.com/apply"
 *   }}
 * />
 * ```
 */

import React from 'react';
import type { ScholarshipCardProps, EffortLevel } from './ScholarshipCard.types';
import {
  EFFORT_COLORS,
  MATCH_SCORE_THRESHOLDS,
  URGENT_DEADLINE_DAYS
} from './ScholarshipCard.types';

/**
 * Get CSS classes for effort level color coding
 */
const getEffortColor = (effort: EffortLevel): string => {
  return EFFORT_COLORS[effort];
};

/**
 * Get CSS class for match score color coding
 */
const getMatchColor = (score: number): string => {
  if (score >= MATCH_SCORE_THRESHOLDS.HIGH) return 'text-green-400';
  if (score >= MATCH_SCORE_THRESHOLDS.MEDIUM) return 'text-yellow-400';
  return 'text-orange-400';
};

/**
 * ScholarshipCard Component
 */
export const ScholarshipCard: React.FC<ScholarshipCardProps> = ({ scholarship }) => {
  const daysLeft = scholarship.daysUntilDeadline;
  const isUrgent = daysLeft > 0 && daysLeft < URGENT_DEADLINE_DAYS;

  return (
    <div className="bg-white/5 rounded-xl p-6 border border-white/10 hover:border-purple-500/50 transition-all">
      {/* Header: Name, Categories, Amount */}
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <h3 className="text-xl font-bold text-white mb-2">{scholarship.name}</h3>
          <div className="flex flex-wrap gap-2 mb-3">
            {scholarship.categories?.map((cat) => (
              <span
                key={cat}
                className="px-2 py-1 text-xs rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30"
              >
                {cat}
              </span>
            ))}
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-green-400">
            ${scholarship.amount?.toLocaleString() || '0'}
          </div>
          {scholarship.renewable && (
            <div className="text-xs text-white/60 mt-1">
              ${scholarship.totalValue?.toLocaleString() || '0'} total
            </div>
          )}
        </div>
      </div>

      {/* Warning Section: Missing Requirements & May Not Qualify */}
      {(scholarship.missingRequirements?.length || 0) > 0 ||
      (scholarship.mayNotQualify?.length || 0) > 0 ? (
        <div className="mb-4 p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/30">
          {/* Missing Requirements */}
          {scholarship.missingRequirements && scholarship.missingRequirements.length > 0 && (
            <div className="text-xs text-yellow-300 mb-2">
              <div className="font-semibold mb-1 flex items-center gap-1">
                <span>ℹ️</span>
                <span>Additional Info Needed:</span>
              </div>
              <ul className="list-disc list-inside space-y-1 pl-2">
                {scholarship.missingRequirements.map((req, i) => (
                  <li key={i} className="text-yellow-200">
                    {req}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* May Not Qualify */}
          {scholarship.mayNotQualify && scholarship.mayNotQualify.length > 0 && (
            <div className="text-xs text-orange-300">
              <div className="font-semibold mb-1 flex items-center gap-1">
                <span>⚠️</span>
                <span>May Not Fully Qualify:</span>
              </div>
              <ul className="list-disc list-inside space-y-1 pl-2">
                {scholarship.mayNotQualify.map((req, i) => (
                  <li key={i} className="text-orange-200">
                    {req}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : null}

      {/* Info Grid: ROI, Effort, Deadline, Match Score */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        {/* ROI */}
        <div>
          <div className="text-white/60 text-sm mb-1">ROI</div>
          <div className="text-white font-semibold">
            ${scholarship.roi?.toLocaleString() || '0'}/hr
          </div>
        </div>

        {/* Effort */}
        <div>
          <div className="text-white/60 text-sm mb-1">Effort</div>
          <div className={`text-sm font-medium px-2 py-1 rounded ${getEffortColor(scholarship.effort)}`}>
            {scholarship.effort ? scholarship.effort.replace('_', ' ') : 'Unknown'}
          </div>
        </div>

        {/* Deadline */}
        <div>
          <div className="text-white/60 text-sm mb-1">Deadline</div>
          <div className={`text-white text-sm ${isUrgent ? 'text-orange-400 font-semibold' : ''}`}>
            {new Date(scholarship.deadline).toLocaleDateString()}
            {isUrgent && ` (${daysLeft} days!)`}
          </div>
        </div>

        {/* Match Score */}
        <div>
          <div className="text-white/60 text-sm mb-1">Match Score</div>
          <div className={`font-semibold ${getMatchColor(scholarship.matchScore)}`}>
            {scholarship.matchScore}%
          </div>
        </div>
      </div>

      {/* Apply Button */}
      <a
        href={scholarship.url}
        target="_blank"
        rel="noopener noreferrer"
        className="block w-full text-center px-4 py-2 rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold hover:from-purple-600 hover:to-pink-600 transition-all"
      >
        Apply Now →
      </a>
    </div>
  );
};
