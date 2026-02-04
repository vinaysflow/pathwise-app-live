/**
 * Goal Progress Card Component
 * 
 * Displays progress toward a specific goal with visual indicators
 */

import React from 'react';
import type { StudentGoal } from '../../types/GoalTypes';
import type { StudentProfile } from '../../types/StudentProfile.types';

interface GoalProgressCardProps {
  goal: StudentGoal;
  currentProfile: StudentProfile;
  onUpdateProgress: () => void;
  onViewDetails: () => void;
  isPrimary?: boolean;
}

export default function GoalProgressCard({
  goal,
  currentProfile,
  onUpdateProgress,
  onViewDetails,
  isPrimary = false
}: GoalProgressCardProps) {
  const progress = goal.progress || {
    milestonesCompleted: [],
    lastUpdated: new Date().toISOString(),
    completionPercentage: 0
  };

  const requirements = goal.requirements;
  const gaps = goal.gaps;

  // Calculate progress status
  const getProgressStatus = () => {
    const percentage = progress.completionPercentage;
    if (percentage >= 80) return { color: 'green', text: 'On Track', icon: '✅' };
    if (percentage >= 50) return { color: 'yellow', text: 'Behind', icon: '⚠️' };
    return { color: 'red', text: 'Far Behind', icon: '⚠️' };
  };

  const status = getProgressStatus();

  // Calculate GPA gap
  const gpaGap = gaps?.academic?.gpaGap ?? null;
  const satGap = gaps?.academic?.satGap ?? null;

  // Get target values
  const targetGPA = requirements?.academic?.targetGPA ?? 0;
  const targetSAT = requirements?.academic?.targetSAT ?? 0;
  const currentGPA = progress.currentGPA ?? currentProfile.gpa ?? null;
  const currentSAT = progress.currentSAT ?? currentProfile.satScore ?? null;

  // Calculate action plan completion
  const actionPlanItems = goal.actionPlan?.items || [];
  const completedItems = actionPlanItems.filter(item => item.completed);
  const actionPlanProgress = actionPlanItems.length > 0
    ? Math.round((completedItems.length / actionPlanItems.length) * 100)
    : 0;

  return (
    <div
      data-testid="goal-progress-card"
      className={`
        p-6 rounded-xl border-2 transition-all duration-200
        ${isPrimary
          ? 'bg-gradient-to-br from-blue-500/20 to-purple-500/20 border-blue-400 shadow-lg'
          : 'bg-white/10 border-white/20 hover:bg-white/15'
        }
      `}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          {isPrimary && (
            <span className="inline-block px-2 py-1 mb-2 text-xs font-medium bg-blue-500/30 text-blue-200 rounded">
              Primary Goal
            </span>
          )}
          <h3 className="text-xl font-semibold text-white mb-1">
            🎓 {goal.targetSchoolName}
          </h3>
          <p className="text-white/70 text-sm">
            {Array.isArray(goal.targetMajor) 
              ? goal.targetMajor.join(', ') 
              : goal.targetMajor || 'No major specified'}
          </p>
          <div className="flex items-center gap-2 mt-2">
            <span className={`
              px-2 py-1 text-xs font-medium rounded
              ${goal.priority === 'dream' ? 'bg-purple-500/30 text-purple-200' :
                goal.priority === 'target' ? 'bg-blue-500/30 text-blue-200' :
                'bg-green-500/30 text-green-200'}
            `}>
              {goal.priority.charAt(0).toUpperCase() + goal.priority.slice(1)}
            </span>
            {goal.applicationDeadline && (
              <span className="text-xs text-white/60">
                Deadline: {new Date(goal.applicationDeadline).toLocaleDateString()}
              </span>
            )}
          </div>
        </div>
        <button
          onClick={onViewDetails}
          className="px-3 py-1 text-sm text-white/70 hover:text-white transition-colors"
        >
          View →
        </button>
      </div>

      {/* Progress Bar */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-white">Overall Progress</span>
          <span className={`text-sm font-bold ${
            status.color === 'green' ? 'text-green-400' :
            status.color === 'yellow' ? 'text-yellow-400' :
            'text-red-400'
          }`}>
            {progress.completionPercentage}%
          </span>
        </div>
        <div className="w-full h-3 bg-white/10 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-500 ${
              status.color === 'green' ? 'bg-green-500' :
              status.color === 'yellow' ? 'bg-yellow-500' :
              'bg-red-500'
            }`}
            style={{ width: `${Math.min(100, progress.completionPercentage)}%` }}
          />
        </div>
        <div className="flex items-center gap-2 mt-2">
          <span className={`text-xs ${
            status.color === 'green' ? 'text-green-400' :
            status.color === 'yellow' ? 'text-yellow-400' :
            'text-red-400'
          }`}>
            {status.icon} {status.text}
          </span>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        {/* GPA Metric */}
        <div className="p-3 bg-white/5 rounded-lg border border-white/10">
          <div className="text-xs text-white/60 mb-1">GPA</div>
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-bold text-white">
              {currentGPA?.toFixed(2) ?? 'N/A'}
            </span>
            <span className="text-sm text-white/50">/ {targetGPA.toFixed(2)}</span>
          </div>
          {gpaGap !== null && (
            <div className={`text-xs mt-1 ${
              gpaGap <= 0 ? 'text-green-400' : 'text-red-400'
            }`}>
              {gpaGap > 0 ? '+' : ''}{gpaGap.toFixed(2)} gap
            </div>
          )}
        </div>

        {/* SAT Metric */}
        <div className="p-3 bg-white/5 rounded-lg border border-white/10">
          <div className="text-xs text-white/60 mb-1">SAT</div>
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-bold text-white">
              {currentSAT ?? 'N/A'}
            </span>
            <span className="text-sm text-white/50">/ {targetSAT || 'N/A'}</span>
          </div>
          {satGap !== null && (
            <div className={`text-xs mt-1 ${
              satGap <= 0 ? 'text-green-400' : 'text-red-400'
            }`}>
              {satGap > 0 ? '+' : ''}{satGap} gap
            </div>
          )}
        </div>
      </div>

      {/* Action Plan Progress */}
      {actionPlanItems.length > 0 && (
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-white">Action Plan</span>
            <span className="text-sm text-white/70">
              {completedItems.length}/{actionPlanItems.length} completed
            </span>
          </div>
          <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-500 transition-all duration-500"
              style={{ width: `${actionPlanProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Next Milestone */}
      {actionPlanItems.length > 0 && (
        <div className="mb-4 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
          <div className="text-xs text-blue-200 mb-1">Next Milestone</div>
          <div className="text-sm text-white">
            {actionPlanItems
              .filter(item => !item.completed)
              .sort((a, b) => {
                if (a.priority === 'high' && b.priority !== 'high') return -1;
                if (b.priority === 'high' && a.priority !== 'high') return 1;
                return 0;
              })[0]?.task || 'All milestones completed! 🎉'}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2">
        <button
          onClick={onUpdateProgress}
          className="flex-1 px-4 py-2 bg-blue-500 hover:bg-blue-600 rounded-lg text-white font-medium transition-colors text-sm"
        >
          Update Progress
        </button>
        <button
          onClick={onViewDetails}
          className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-white transition-colors text-sm"
        >
          Details
        </button>
      </div>
    </div>
  );
}
