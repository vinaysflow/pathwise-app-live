/**
 * Goal Detail Page
 *
 * Shows detailed view of a single goal with progress tracking,
 * requirements, gaps, and action plan.
 */

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { StorageHelper } from '../utils/storage';
import { GoalService } from '../services/goals/GoalService';
import { logError } from '../utils/monitoring';
import type { StudentGoal } from '../types/GoalTypes';
import type { StudentProfile } from '../types/StudentProfile.types';

export default function GoalDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const profile = StorageHelper.load('profile') || {};

  const [goal, setGoal] = useState<StudentGoal | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadGoal = async () => {
      if (!id) {
        setError('Goal ID is required');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);

        // Try to load from database first (authenticated users)
        if (user?.id && !user.id.includes('guest')) {
          const goalData = await GoalService.getGoalById(id);
          if (goalData) {
            setGoal(goalData);
            setLoading(false);
            return;
          }
        }

        // Fall back to localStorage (guest users)
        const goals = StorageHelper.load('goals') || [];
        const foundGoal = goals.find((g: StudentGoal) => g.id === id);

        if (foundGoal) {
          setGoal(foundGoal);
        } else {
          setError('Goal not found');
        }

      } catch (err) {
        logError(err instanceof Error ? err : new Error(String(err)), {
          component: 'GoalDetailPage',
          action: 'loadGoal',
          goalId: id
        });
        setError('Failed to load goal');
      } finally {
        setLoading(false);
      }
    };

    loadGoal();
  }, [id, user]);

  const getConfidenceBadge = (confidence: number) => {
    if (confidence >= 80) {
      return { color: 'green', text: 'High Confidence', icon: '✅' };
    } else if (confidence >= 50) {
      return { color: 'yellow', text: 'Medium Confidence', icon: '⚠️' };
    } else {
      return { color: 'red', text: 'Low Confidence', icon: '⚠️' };
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-black text-white p-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center py-12">
            <div className="animate-spin text-4xl mb-4">⏳</div>
            <p className="text-white/70">Loading goal details...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !goal) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-black text-white p-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center py-12">
            <p className="text-red-400 mb-4">{error || 'Goal not found'}</p>
            <button
              onClick={() => navigate('/goals')}
              className="px-6 py-3 bg-blue-500 hover:bg-blue-600 rounded-xl text-white"
            >
              Back to Goals
            </button>
          </div>
        </div>
      </div>
    );
  }

  const requirements = goal.requirements;
  const gaps = goal.gaps;
  const actionPlan = goal.actionPlan;
  const confidenceBadge = getConfidenceBadge(requirements?.confidence || 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-black text-white p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold mb-2">Goal Details</h1>
            <p className="text-white/70">Track your progress toward {goal.targetSchoolName}</p>
          </div>
          <button
            onClick={() => navigate('/goals')}
            className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-xl text-white transition-colors"
          >
            ← Back to Goals
          </button>
        </div>

        {/* Goal Overview */}
        <div className="p-6 bg-white/10 border border-white/20 rounded-xl mb-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-2xl font-semibold text-white mb-2">
                🎓 {goal.targetSchoolName}
              </h2>
              <p className="text-white/70 mb-2">
                Target Major: {Array.isArray(goal.targetMajor)
                  ? goal.targetMajor.join(', ')
                  : goal.targetMajor || 'Not specified'}
              </p>
              <div className="flex items-center gap-2">
                <span className={`
                  px-3 py-1 rounded-full text-sm font-medium
                  ${goal.priority === 'dream' ? 'bg-purple-500/30 text-purple-200' :
                    goal.priority === 'target' ? 'bg-blue-500/30 text-blue-200' :
                    'bg-green-500/30 text-green-200'}
                `}>
                  {goal.priority.charAt(0).toUpperCase() + goal.priority.slice(1)} Priority
                </span>
                {goal.applicationDeadline && (
                  <span className="text-sm text-white/60">
                    Deadline: {new Date(goal.applicationDeadline).toLocaleDateString()}
                  </span>
                )}
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-white mb-1">
                {goal.progress?.completionPercentage || 0}%
              </div>
              <div className="text-sm text-white/60">Complete</div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full h-3 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-500 transition-all duration-500"
              style={{ width: `${goal.progress?.completionPercentage || 0}%` }}
            />
          </div>
        </div>

        {/* Requirements */}
        {requirements && (
          <div className="p-6 bg-white/10 border border-white/20 rounded-xl mb-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-white">📋 Requirements</h3>
              <span className={`px-3 py-1 rounded-full text-xs font-medium bg-${confidenceBadge.color}-500/20 text-${confidenceBadge.color}-200`}>
                {confidenceBadge.icon} {confidenceBadge.text}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="text-white/90 mb-2">
                  <span className="font-medium">Target GPA:</span> {requirements.academic.targetGPA?.toFixed(2) || 'N/A'}
                </div>
                <div className="text-white/90 mb-2">
                  <span className="font-medium">Target SAT:</span> {requirements.academic.targetSAT || 'N/A'}
                </div>
                <div className="text-white/90">
                  <span className="font-medium">Target ACT:</span> {requirements.academic.targetACT || 'N/A'}
                </div>
              </div>

              {requirements.testPrep?.toeflTarget && (
                <div>
                  <div className="text-white/90 mb-2">
                    <span className="font-medium">Target TOEFL:</span> {requirements.testPrep.toeflTarget}
                  </div>
                  <div className="text-white/90">
                    <span className="font-medium">Target IELTS:</span> {requirements.testPrep.ieltsTarget}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Gap Analysis */}
        {gaps && gaps.confidence > 0 && gaps.academic && (
          <div className="p-6 bg-purple-500/20 border border-purple-500/30 rounded-xl mb-6">
            <h3 className="text-xl font-semibold text-purple-200 mb-4">📊 Gap Analysis</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {gaps.academic.gpaGap !== null && gaps.academic.gpaGap !== undefined && (
                <div>
                  <span className="font-medium text-white">GPA Gap:</span>{' '}
                  <span className={gaps.academic.gpaGap <= 0 ? 'text-green-400' : 'text-red-400'}>
                    {gaps.academic.gpaGap > 0 ? '+' : ''}{gaps.academic.gpaGap.toFixed(2)} points
                  </span>
                </div>
              )}
              {gaps.academic.satGap !== null && gaps.academic.satGap !== undefined && (
                <div>
                  <span className="font-medium text-white">SAT Gap:</span>{' '}
                  <span className={gaps.academic.satGap <= 0 ? 'text-green-400' : 'text-red-400'}>
                    {gaps.academic.satGap > 0 ? '+' : ''}{gaps.academic.satGap} points
                  </span>
                </div>
              )}
            </div>

            {gaps.timeline && (
              <div className="mt-4 text-white/70">
                Timeline: {gaps.timeline.monthsUntilDeadline} months until deadline
              </div>
            )}
          </div>
        )}

        {/* Action Plan */}
        {actionPlan && actionPlan.items && actionPlan.items.length > 0 && (
          <div className="p-6 bg-green-500/20 border border-green-500/30 rounded-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-green-200">✅ Action Plan</h3>
              <span className="text-xs text-white/60">
                {actionPlan.source === 'data-driven' && '📊 Data-Driven'}
                {actionPlan.source === 'estimated' && '📈 Estimated'}
                {actionPlan.source === 'roadmap' && '🗺️ Roadmap'}
              </span>
            </div>

            <div className="space-y-3">
              {actionPlan.items.map((item) => (
                <div
                  key={item.id}
                  className={`p-4 rounded-lg border ${
                    item.completed
                      ? 'bg-green-500/10 border-green-500/20'
                      : 'bg-white/5 border-white/10'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          item.priority === 'high' ? 'bg-red-500/20 text-red-200' :
                          item.priority === 'medium' ? 'bg-yellow-500/20 text-yellow-200' :
                          'bg-blue-500/20 text-blue-200'
                        }`}>
                          {item.priority.toUpperCase()}
                        </span>
                        <span className="text-xs text-white/60">{item.category}</span>
                        {item.completed && <span className="text-green-400 text-xs">✓ Done</span>}
                      </div>
                      <div className="font-medium text-white mb-1">{item.task}</div>
                      <div className="text-sm text-white/70 mb-2">{item.description}</div>
                      {item.dueDate && (
                        <div className="text-xs text-white/60">
                          Due: {new Date(item.dueDate).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}