/**
 * Goal Comparison Component
 * 
 * Side-by-side comparison of 2-3 goals
 */

import React from 'react';
import type { StudentGoal } from '../../types/GoalTypes';

interface GoalComparisonProps {
  goals: StudentGoal[];
  onFocusGoal?: (goalId: string) => void;
}

export default function GoalComparison({
  goals,
  onFocusGoal
}: GoalComparisonProps) {
  if (goals.length < 2) {
    return (
      <div className="text-center py-8">
        <p className="text-white/70">Select at least 2 goals to compare</p>
      </div>
    );
  }

  // Limit to 3 goals for comparison
  const goalsToCompare = goals.slice(0, 3);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-semibold text-white">
          Comparing {goalsToCompare.length} Goals
        </h3>
        {goalsToCompare.length === 3 && (
          <p className="text-sm text-white/60">
            Maximum 3 goals can be compared at once
          </p>
        )}
      </div>

      {/* Comparison Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-white/20">
              <th className="text-left p-3 text-white/70 font-medium">Metric</th>
              {goalsToCompare.map(goal => (
                <th key={goal.id} className="text-left p-3 text-white font-semibold">
                  <div className="flex items-center gap-2">
                    <span>{goal.targetSchoolName}</span>
                    {goal.isPrimary && (
                      <span className="px-2 py-1 text-xs bg-blue-500/30 text-blue-200 rounded">
                        Primary
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-white/60 mt-1">
                    {goal.priority.charAt(0).toUpperCase() + goal.priority.slice(1)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {/* Target GPA */}
            <tr className="border-b border-white/10">
              <td className="p-3 text-white/90 font-medium">Target GPA</td>
              {goalsToCompare.map(goal => (
                <td key={goal.id} className="p-3 text-white">
                  {goal.requirements?.academic?.targetGPA?.toFixed(2) ?? 'N/A'}
                </td>
              ))}
            </tr>

            {/* Target SAT */}
            <tr className="border-b border-white/10">
              <td className="p-3 text-white/90 font-medium">Target SAT</td>
              {goalsToCompare.map(goal => (
                <td key={goal.id} className="p-3 text-white">
                  {goal.requirements?.academic?.targetSAT ?? 'N/A'}
                </td>
              ))}
            </tr>

            {/* Current GPA Gap */}
            <tr className="border-b border-white/10">
              <td className="p-3 text-white/90 font-medium">GPA Gap</td>
              {goalsToCompare.map(goal => {
                const gap = goal.gaps?.academic?.gpaGap;
                return (
                  <td key={goal.id} className="p-3">
                    {gap !== null && gap !== undefined ? (
                      <span className={gap <= 0 ? 'text-green-400' : 'text-red-400'}>
                        {gap > 0 ? '+' : ''}{gap.toFixed(2)}
                      </span>
                    ) : (
                      <span className="text-white/60">N/A</span>
                    )}
                  </td>
                );
              })}
            </tr>

            {/* Current SAT Gap */}
            <tr className="border-b border-white/10">
              <td className="p-3 text-white/90 font-medium">SAT Gap</td>
              {goalsToCompare.map(goal => {
                const gap = goal.gaps?.academic?.satGap;
                return (
                  <td key={goal.id} className="p-3">
                    {gap !== null && gap !== undefined ? (
                      <span className={gap <= 0 ? 'text-green-400' : 'text-red-400'}>
                        {gap > 0 ? '+' : ''}{gap}
                      </span>
                    ) : (
                      <span className="text-white/60">N/A</span>
                    )}
                  </td>
                );
              })}
            </tr>

            {/* Progress */}
            <tr className="border-b border-white/10">
              <td className="p-3 text-white/90 font-medium">Progress</td>
              {goalsToCompare.map(goal => (
                <td key={goal.id} className="p-3">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-500 transition-all"
                        style={{ width: `${goal.progress?.completionPercentage ?? 0}%` }}
                      />
                    </div>
                    <span className="text-sm text-white/70">
                      {goal.progress?.completionPercentage ?? 0}%
                    </span>
                  </div>
                </td>
              ))}
            </tr>

            {/* Action Plan Items */}
            <tr className="border-b border-white/10">
              <td className="p-3 text-white/90 font-medium">Action Items</td>
              {goalsToCompare.map(goal => {
                const items = goal.actionPlan?.items || [];
                const completed = items.filter(i => i.completed).length;
                return (
                  <td key={goal.id} className="p-3 text-white">
                    {completed}/{items.length} completed
                  </td>
                );
              })}
            </tr>

            {/* Timeline */}
            <tr className="border-b border-white/10">
              <td className="p-3 text-white/90 font-medium">Months Until Deadline</td>
              {goalsToCompare.map(goal => (
                <td key={goal.id} className="p-3 text-white">
                  {goal.gaps?.timeline?.monthsUntilDeadline ?? 'N/A'}
                </td>
              ))}
            </tr>

            {/* Confidence */}
            <tr className="border-b border-white/10">
              <td className="p-3 text-white/90 font-medium">Data Confidence</td>
              {goalsToCompare.map(goal => {
                const confidence = goal.requirements?.confidence ?? 0;
                return (
                  <td key={goal.id} className="p-3">
                    <span className={`px-2 py-1 rounded text-xs ${
                      confidence >= 80 ? 'bg-green-500/20 text-green-200' :
                      confidence >= 50 ? 'bg-yellow-500/20 text-yellow-200' :
                      'bg-red-500/20 text-red-200'
                    }`}>
                      {confidence}%
                    </span>
                  </td>
                );
              })}
            </tr>

            {/* Application Deadline */}
            <tr>
              <td className="p-3 text-white/90 font-medium">Application Deadline</td>
              {goalsToCompare.map(goal => (
                <td key={goal.id} className="p-3 text-white">
                  {goal.applicationDeadline 
                    ? new Date(goal.applicationDeadline).toLocaleDateString()
                    : 'Not set'}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Focus Actions */}
      {onFocusGoal && (
        <div className="flex gap-3 pt-4 border-t border-white/20">
          {goalsToCompare.map(goal => (
            <button
              key={goal.id}
              onClick={() => onFocusGoal(goal.id)}
              className="flex-1 px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/30 rounded-lg text-blue-200 transition-colors"
            >
              Focus on {goal.targetSchoolName}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
