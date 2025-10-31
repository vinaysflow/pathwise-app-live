/**
 * ScholarshipMatcher Component
 *
 * Displays personalized scholarship matches for students based on their profile.
 * Features:
 * - Individual scholarship cards with match scores and ROI
 * - Collapsible list with "Show More" functionality
 * - Total value calculation
 * - Missing requirements and qualification warnings
 * - Direct application links
 */

import React, { useState } from 'react';
import { findScholarshipMatches } from './ScholarshipMatcher.ts';
import type { ScholarshipMatch, StudentProfile } from './types/Scholarship.types';

/**
 * Props for ScholarshipCard component
 */
interface ScholarshipCardProps {
  scholarship: ScholarshipMatch;
}

/**
 * Individual scholarship card display
 */
const ScholarshipCard: React.FC<ScholarshipCardProps> = ({ scholarship }) => {
  const getEffortColor = (effort: string): string => {
    if (effort === 'low') return 'text-green-400 bg-green-500/20';
    if (effort === 'medium') return 'text-yellow-400 bg-yellow-500/20';
    if (effort === 'high') return 'text-orange-400 bg-orange-500/20';
    return 'text-red-400 bg-red-500/20';
  };

  const getMatchColor = (score: number): string => {
    if (score >= 80) return 'text-green-400';
    if (score >= 60) return 'text-yellow-400';
    return 'text-orange-400';
  };

  const daysLeft = scholarship.daysUntilDeadline;
  const isUrgent = daysLeft > 0 && daysLeft < 30;

  return (
    <div className="bg-white/5 rounded-xl p-6 border border-white/10 hover:border-purple-500/50 transition-all">
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <h3 className="text-xl font-bold text-white mb-2">{scholarship.name}</h3>
          <div className="flex flex-wrap gap-2 mb-3">
            {scholarship.categories?.map(cat => (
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

      {/* Warning indicators for missing requirements and qualification concerns */}
      {(scholarship.missingRequirements?.length > 0 || scholarship.mayNotQualify?.length > 0) && (
        <div className="mb-4 p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/30">
          {scholarship.missingRequirements?.length > 0 && (
            <div className="text-xs text-yellow-300 mb-2">
              <div className="font-semibold mb-1 flex items-center gap-1">
                <span>ℹ️</span>
                <span>Additional Info Needed:</span>
              </div>
              <ul className="list-disc list-inside space-y-1 pl-2">
                {scholarship.missingRequirements?.map((req, i) => (
                  <li key={i} className="text-yellow-200">{req}</li>
                ))}
              </ul>
            </div>
          )}
          {scholarship.mayNotQualify?.length > 0 && (
            <div className="text-xs text-orange-300">
              <div className="font-semibold mb-1 flex items-center gap-1">
                <span>⚠️</span>
                <span>May Not Fully Qualify:</span>
              </div>
              <ul className="list-disc list-inside space-y-1 pl-2">
                {scholarship.mayNotQualify?.map((req, i) => (
                  <li key={i} className="text-orange-200">{req}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <div className="text-white/60 text-sm mb-1">ROI</div>
          <div className="text-white font-semibold">${scholarship.roi?.toLocaleString() || '0'}/hr</div>
        </div>
        <div>
          <div className="text-white/60 text-sm mb-1">Effort</div>
          <div className={`text-sm font-medium px-2 py-1 rounded ${getEffortColor(scholarship.effort)}`}>
            {scholarship.effort ? scholarship.effort.replace('_', ' ') : 'Unknown'}
          </div>
        </div>
        <div>
          <div className="text-white/60 text-sm mb-1">Deadline</div>
          <div className={`text-white text-sm ${isUrgent ? 'text-orange-400 font-semibold' : ''}`}>
            {new Date(scholarship.deadline).toLocaleDateString()}
            {isUrgent && ` (${daysLeft} days!)`}
          </div>
        </div>
        <div>
          <div className="text-white/60 text-sm mb-1">Match Score</div>
          <div className={`font-semibold ${getMatchColor(scholarship.matchScore)}`}>
            {scholarship.matchScore}%
          </div>
        </div>
      </div>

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

/**
 * Props for ScholarshipMatcher component
 */
export interface ScholarshipMatcherProps {
  /** Student profile data for matching */
  studentProfile: StudentProfile;

  /** Matched schools for school-specific scholarships */
  matchedSchools?: Record<string, any[]>;

  /** Initial number of scholarships to display (default: 6) */
  initialDisplayCount?: number;
}

/**
 * Main ScholarshipMatcher component
 *
 * Displays personalized scholarship matches for a student based on their profile.
 * Shows scholarship cards with match scores, ROI, deadlines, and application links.
 */
export const ScholarshipMatcher: React.FC<ScholarshipMatcherProps> = ({
  studentProfile,
  matchedSchools,
  initialDisplayCount = 6
}) => {
  const [showMore, setShowMore] = useState(false);

  // Find matching scholarships
  const scholarships = findScholarshipMatches(studentProfile, matchedSchools);

  // Return null if no scholarships match
  if (!scholarships || scholarships.length === 0) {
    return null;
  }

  // Calculate total value
  const totalValue = scholarships.reduce((sum, s) => sum + (s?.totalValue || 0), 0);

  // Determine how many to display
  const displayCount = showMore ? scholarships.length : Math.min(initialDisplayCount, scholarships.length);

  return (
    <div className="bg-gradient-to-r from-green-500/10 to-emerald-500/10 rounded-2xl p-6 border-2 border-green-500/30">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">💰 Scholarship Matches</h2>
          <p className="text-white/60">
            {scholarships.length} scholarships worth ${totalValue.toLocaleString()} total
          </p>
        </div>
        <div className="text-right">
          <div className="text-3xl font-bold text-green-400">${totalValue.toLocaleString()}</div>
          <div className="text-sm text-white/60">Total potential value</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        {scholarships.slice(0, displayCount).map(scholarship => (
          <ScholarshipCard key={scholarship.id} scholarship={scholarship} />
        ))}
      </div>

      {scholarships.length > initialDisplayCount && (
        <button
          onClick={() => setShowMore(!showMore)}
          className="w-full py-3 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-all font-semibold"
        >
          {showMore
            ? '↑ Show Less'
            : `↓ Show ${scholarships.length - initialDisplayCount} More Scholarships`
          }
        </button>
      )}
    </div>
  );
};

export default ScholarshipMatcher;
