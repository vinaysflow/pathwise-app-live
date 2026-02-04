/**
 * Goal Progress Page
 * 
 * Central hub for viewing and managing all user goals
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { StorageHelper } from '../utils/storage';
import { useProfile } from '../hooks/useProfile';
import { GoalService } from '../services/goals/GoalService';
import { GoalReengineeringService } from '../services/goals/GoalReengineeringService';
import { logError } from '../utils/monitoring';
import GoalProgressCard from '../components/goals/GoalProgressCard';
import UpdateProgressModal from '../components/goals/UpdateProgressModal';
import GoalRecommendations from '../components/goals/GoalRecommendations';
import GoalComparison from '../components/goals/GoalComparison';
import EmptyState from '../components/ui/EmptyState';
import type { StudentGoal } from '../types/GoalTypes';
import type { StudentProfile } from '../types/StudentProfile.types';

type FilterType = 'all' | 'dream' | 'target' | 'safety';
type SortType = 'progress' | 'deadline' | 'created';
type ViewType = 'progress' | 'recommendations' | 'compare';

export default function GoalProgressPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { profile } = useProfile();

  const [goals, setGoals] = useState<StudentGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterType>('all');
  const [sort, setSort] = useState<SortType>('progress');
  const [selectedGoal, setSelectedGoal] = useState<StudentGoal | null>(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [viewType, setViewType] = useState<ViewType>('progress');
  const [goalForRecommendations, setGoalForRecommendations] = useState<StudentGoal | null>(null);
  const [selectedGoalsForComparison, setSelectedGoalsForComparison] = useState<string[]>([]);

  // Load goals
  useEffect(() => {
    const loadGoals = async () => {
      try {
        setLoading(true);

        // Check if user is guest
        const isGuest = StorageHelper.isGuest(user);

        if (isGuest) {
          // Guest mode: Load from localStorage
          const guestGoals = StorageHelper.load('goals') || [];
          setGoals(guestGoals);
        } else if (user?.id) {
          // Authenticated mode: Load from database
          const userGoals = await GoalService.getGoals(user.id);
          setGoals(userGoals);
        } else {
          // No user at all
          setGoals([]);
        }
      } catch (err) {
        logError(err instanceof Error ? err : new Error(String(err)), {
          component: 'GoalProgressPage',
          action: 'loadGoals'
        });
        setError('Failed to load goals. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    loadGoals();
  }, [user]);

  // Auto-update progress when profile changes
  useEffect(() => {
    const updateProgress = async () => {
      if (!user?.id || goals.length === 0) return;

      try {
        for (const goal of goals) {
          const updatedProgress = GoalReengineeringService.trackProgress(
            goal,
            profile as StudentProfile
          );
          await GoalService.updateGoal(goal.id, { progress: updatedProgress });
        }
        // Reload goals to show updated progress
        const updatedGoals = await GoalService.getGoals(user.id);
        setGoals(updatedGoals);
        // Set goal for recommendations if not set
        if (updatedGoals.length > 0 && !goalForRecommendations) {
          const primary = updatedGoals.find(g => g.isPrimary);
          setGoalForRecommendations(primary || updatedGoals[0]);
        }
      } catch (err) {
        logError(err instanceof Error ? err : new Error(String(err)), {
          component: 'GoalProgressPage',
          action: 'updateProgress'
        });
      }
    };

    updateProgress();
  }, [profile.gpa, profile.satScore, profile.actScore, user?.id]);

  // Set initial goal for recommendations
  useEffect(() => {
    if (goals.length > 0 && !goalForRecommendations) {
      const primary = goals.find(g => g.isPrimary);
      setGoalForRecommendations(primary || goals[0]);
    }
  }, [goals, goalForRecommendations]);

  // Filter and sort goals
  const filteredAndSortedGoals = React.useMemo(() => {
    let filtered = goals;

    // Apply filter
    if (filter !== 'all') {
      filtered = filtered.filter(goal => goal.priority === filter);
    }

    // Apply sort
    const sorted = [...filtered].sort((a, b) => {
      switch (sort) {
        case 'progress':
          return (b.progress?.completionPercentage ?? 0) - 
                 (a.progress?.completionPercentage ?? 0);
        case 'deadline':
          if (!a.applicationDeadline) return 1;
          if (!b.applicationDeadline) return -1;
          return new Date(a.applicationDeadline).getTime() - 
                 new Date(b.applicationDeadline).getTime();
        case 'created':
          return new Date(b.createdAt).getTime() - 
                 new Date(a.createdAt).getTime();
        default:
          return 0;
      }
    });

    return sorted;
  }, [goals, filter, sort]);

  const primaryGoal = goals.find(g => g.isPrimary);
  const otherGoals = filteredAndSortedGoals.filter(g => !g.isPrimary);

  const handleUpdateProgress = (goal: StudentGoal) => {
    setSelectedGoal(goal);
    setShowUpdateModal(true);
  };

  const handleProgressUpdated = async () => {
    if (!user?.id) return;
    
    // Reload goals
    const updatedGoals = await GoalService.getGoals(user.id);
    setGoals(updatedGoals);
    setShowUpdateModal(false);
    setSelectedGoal(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-black text-white p-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center py-12">
            <div className="animate-spin text-4xl mb-4">⏳</div>
            <p className="text-white/70">Loading your goals...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-black text-white p-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center py-12">
            <p className="text-red-400 mb-4">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-3 bg-blue-500 hover:bg-blue-600 rounded-xl text-white"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-black text-white p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold mb-2">My Goals</h1>
            <p className="text-white/70">
              Track your progress toward your target schools
            </p>
          </div>
          <button
            onClick={() => navigate('/goals/new')}
            className="px-6 py-3 bg-blue-500 hover:bg-blue-600 rounded-xl text-white font-medium transition-colors"
          >
            + Add Goal
          </button>
        </div>

        {/* Filters and Sort */}
        {goals.length > 0 && (
          <div className="flex flex-wrap items-center gap-4 mb-6 p-4 bg-white/10 rounded-xl border border-white/20">
            <div className="flex items-center gap-2">
              <span className="text-sm text-white/70">Filter:</span>
              {(['all', 'dream', 'target', 'safety'] as FilterType[]).map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-3 py-1 rounded-lg text-sm transition-colors ${
                    filter === f
                      ? 'bg-blue-500 text-white'
                      : 'bg-white/10 text-white/70 hover:bg-white/20'
                  }`}
                >
                  {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-white/70">Sort:</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortType)}
                className="px-3 py-1 bg-white/10 border border-white/20 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="progress">Progress</option>
                <option value="deadline">Deadline</option>
                <option value="created">Recently Added</option>
              </select>
            </div>
          </div>
        )}

        {/* View Tabs */}
        {goals.length > 0 && (
          <div className="flex justify-center mb-8">
            <div className="glass rounded-lg p-1 inline-flex gap-1">
              <button
                onClick={() => setViewType('progress')}
                className={`px-6 py-2 rounded-md text-sm font-medium transition-colors ${
                  viewType === 'progress'
                    ? 'bg-blue-500 text-white'
                    : 'text-white/70 hover:text-white hover:bg-white/10'
                }`}
              >
                Progress
              </button>
              <button
                onClick={() => setViewType('recommendations')}
                className={`px-6 py-2 rounded-md text-sm font-medium transition-colors ${
                  viewType === 'recommendations'
                    ? 'bg-blue-500 text-white'
                    : 'text-white/70 hover:text-white hover:bg-white/10'
                }`}
              >
                Recommendations
              </button>
              <button
                onClick={() => setViewType('compare')}
                className={`px-6 py-2 rounded-md text-sm font-medium transition-colors ${
                  viewType === 'compare'
                    ? 'bg-blue-500 text-white'
                    : 'text-white/70 hover:text-white hover:bg-white/10'
                }`}
              >
                Compare
              </button>
            </div>
          </div>
        )}

        {/* Progress View */}
        {viewType === 'progress' && (
          <>
            {/* Primary Goal */}
            {primaryGoal && (
              <div className="mb-8">
                <h2 className="text-2xl font-semibold mb-4">Primary Goal</h2>
                <GoalProgressCard
                  goal={primaryGoal}
                  currentProfile={profile as StudentProfile}
                  onUpdateProgress={() => handleUpdateProgress(primaryGoal)}
                  onViewDetails={() => navigate(`/goals/${primaryGoal.id}`)}
                  isPrimary={true}
                />
              </div>
            )}

            {/* Other Goals */}
            {otherGoals.length > 0 && (
              <div>
                <h2 className="text-2xl font-semibold mb-4">
                  {primaryGoal ? 'Other Goals' : 'All Goals'}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {otherGoals.map(goal => (
                    <GoalProgressCard
                      key={goal.id}
                      goal={goal}
                      currentProfile={profile as StudentProfile}
                      onUpdateProgress={() => handleUpdateProgress(goal)}
                      onViewDetails={() => navigate(`/goals/${goal.id}`)}
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* Recommendations View */}
        {viewType === 'recommendations' && goalForRecommendations && (
          <div>
            <div className="mb-6">
              <h2 className="text-2xl font-semibold mb-2">Recommendations for: {goalForRecommendations.targetSchoolName}</h2>
              {goals.length > 1 && (
                <select
                  value={goalForRecommendations.id}
                  onChange={(e) => {
                    const selected = goals.find(g => g.id === e.target.value);
                    if (selected) setGoalForRecommendations(selected);
                  }}
                  className="px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {goals.map(goal => (
                    <option key={goal.id} value={goal.id}>
                      {goal.targetSchoolName} ({goal.priority})
                    </option>
                  ))}
                </select>
              )}
            </div>
            <GoalRecommendations
              goal={goalForRecommendations}
              currentProfile={profile as StudentProfile}
            />
          </div>
        )}

        {/* Comparison View */}
        {viewType === 'compare' && (
          <div>
            <div className="mb-6">
              <h2 className="text-2xl font-semibold mb-4">Compare Goals</h2>
              {goals.length >= 2 && (
                <div className="p-4 bg-white/10 rounded-lg border border-white/20">
                  <p className="text-white/90 mb-3">Select goals to compare (2-3):</p>
                  <div className="flex flex-wrap gap-2">
                    {goals.map(goal => (
                      <label
                        key={goal.id}
                        className="flex items-center gap-2 px-3 py-2 bg-white/5 rounded-lg border border-white/10 cursor-pointer hover:bg-white/10 transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={selectedGoalsForComparison.includes(goal.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              if (selectedGoalsForComparison.length < 3) {
                                setSelectedGoalsForComparison([...selectedGoalsForComparison, goal.id]);
                              }
                            } else {
                              setSelectedGoalsForComparison(
                                selectedGoalsForComparison.filter(id => id !== goal.id)
                              );
                            }
                          }}
                          disabled={!selectedGoalsForComparison.includes(goal.id) && selectedGoalsForComparison.length >= 3}
                        />
                        <span className="text-white text-sm">{goal.targetSchoolName}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
            {selectedGoalsForComparison.length >= 2 && (
              <GoalComparison
                goals={goals.filter(g => selectedGoalsForComparison.includes(g.id))}
                onFocusGoal={(goalId) => {
                  setViewType('progress');
                }}
              />
            )}
            {selectedGoalsForComparison.length < 2 && (
              <div className="text-center py-8">
                <p className="text-white/70">Select at least 2 goals to compare</p>
              </div>
            )}
          </div>
        )}

        {/* Empty State */}
        {goals.length === 0 && (
          <EmptyState
            type="goals"
            onAction={() => navigate('/goals/new')}
          />
        )}

        {/* Update Progress Modal */}
        {showUpdateModal && selectedGoal && (
          <UpdateProgressModal
            goal={selectedGoal}
            currentProfile={profile as StudentProfile}
            onClose={() => {
              setShowUpdateModal(false);
              setSelectedGoal(null);
            }}
            onSave={handleProgressUpdated}
          />
        )}
      </div>
    </div>
  );
}
