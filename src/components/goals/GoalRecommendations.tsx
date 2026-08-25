/**
 * Goal Recommendations Component
 * 
 * Displays recommendations based on a goal:
 * - Recommended schools
 * - Action recommendations
 * - Timeline recommendations
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { GoalRecommendationService } from '../../services/goals/GoalRecommendationService';
import { supabase } from '../../lib/supabase';
import { logError } from '../../utils/monitoring';
import type { StudentGoal } from '../../types/GoalTypes';
import type { StudentProfile } from '../../types/StudentProfile.types';
import type { RecommendedSchool, ActionRecommendation } from '../../services/goals/GoalRecommendationService';

interface GoalRecommendationsProps {
  goal: StudentGoal;
  currentProfile: StudentProfile;
  onAddSchool?: (schoolId: string) => void;
}

export default function GoalRecommendations({
  goal,
  currentProfile,
  onAddSchool
}: GoalRecommendationsProps) {
  const navigate = useNavigate();
  const [recommendedSchools, setRecommendedSchools] = useState<RecommendedSchool[]>([]);
  const [actionRecommendations, setActionRecommendations] = useState<ActionRecommendation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadRecommendations = async () => {
      try {
        setLoading(true);

        // Load all schools from Supabase
        const { data: schoolsData, error: schoolsError } = await supabase
          .from('schools')
          .select('*')
          .limit(1000); // Get up to 1000 schools for recommendations
        
        if (schoolsError || !schoolsData) {
          console.error('Failed to load schools for recommendations:', schoolsError);
          setLoading(false);
          return;
        }
        
        const allSchools = schoolsData as any[];

        // Get recommended schools
        const schools = await GoalRecommendationService.getRecommendedSchools(
          goal,
          allSchools,
          currentProfile
        );
        setRecommendedSchools(schools);

        // Get action recommendations
        const actions = GoalRecommendationService.getActionRecommendations(
          goal,
          currentProfile
        );
        setActionRecommendations(actions);

      } catch (error) {
        logError(error as Error, {
          component: 'GoalRecommendations',
          action: 'loadRecommendations'
        });
      } finally {
        setLoading(false);
      }
    };

    loadRecommendations();
  }, [goal, currentProfile]);

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin text-4xl mb-4">⏳</div>
        <p className="text-white/70">Loading recommendations...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Recommended Schools */}
      {recommendedSchools.length > 0 && (
        <div>
          <h3 className="text-xl font-semibold text-white mb-4">Recommended Schools</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recommendedSchools.map((rec) => (
              <div
                key={rec.school.id}
                className="p-4 bg-white/10 border border-white/20 rounded-lg hover:bg-white/15 transition-colors"
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <h4 className="text-white font-medium mb-1">{rec.school.name}</h4>
                    <p className="text-white/70 text-sm mb-2">{rec.matchReason}</p>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        rec.category === 'reach' ? 'bg-purple-500/20 text-purple-200' :
                        rec.category === 'target' ? 'bg-blue-500/20 text-blue-200' :
                        'bg-green-500/20 text-green-200'
                      }`}>
                        {rec.category.charAt(0).toUpperCase() + rec.category.slice(1)}
                      </span>
                      <span className="text-xs text-white/60">
                        {rec.matchScore}% match
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={() => navigate(`/schools?q=${encodeURIComponent(rec.school.name || '')}`)}
                    className="flex-1 px-3 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-white text-sm transition-colors"
                  >
                    View Details
                  </button>
                  {onAddSchool && (
                    <button
                      onClick={() => onAddSchool(rec.school.id!)}
                      className="px-3 py-2 bg-blue-500 hover:bg-blue-600 rounded-lg text-white text-sm transition-colors"
                    >
                      Add to List
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action Recommendations */}
      {actionRecommendations.length > 0 && (
        <div>
          <h3 className="text-xl font-semibold text-white mb-4">Recommended Actions</h3>
          <div className="space-y-3">
            {actionRecommendations.map((action) => (
              <div
                key={action.id}
                className="p-4 bg-white/10 border border-white/20 rounded-lg"
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        action.priority === 'high' ? 'bg-red-500/20 text-red-200' :
                        action.priority === 'medium' ? 'bg-yellow-500/20 text-yellow-200' :
                        'bg-blue-500/20 text-blue-200'
                      }`}>
                        {action.priority.toUpperCase()}
                      </span>
                      <span className="text-xs text-white/60">{action.type}</span>
                    </div>
                    <h4 className="text-white font-medium mb-1">{action.title}</h4>
                    <p className="text-white/70 text-sm">{action.description}</p>
                    {action.dueDate && (
                      <p className="text-xs text-white/60 mt-2">
                        Due: {new Date(action.dueDate).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                </div>
                <div className="mt-2 text-xs text-white/60">
                  Estimated: {action.estimatedHours} hours
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Timeline Summary */}
      {goal.gaps?.timeline && (
        <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
          <h3 className="text-lg font-semibold text-blue-200 mb-2">Timeline</h3>
          <div className="space-y-2 text-white/90">
            <div>
              <span className="font-medium">Months until deadline:</span>{' '}
              {goal.gaps.timeline.monthsUntilDeadline}
            </div>
            <div>
              <span className="font-medium">Months until test:</span>{' '}
              {goal.gaps.timeline.monthsUntilTest}
            </div>
            {goal.applicationDeadline && (
              <div className="text-sm text-white/70 mt-2">
                Application deadline: {new Date(goal.applicationDeadline).toLocaleDateString()}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Empty State */}
      {recommendedSchools.length === 0 && actionRecommendations.length === 0 && (
        <div className="text-center py-8">
          <p className="text-white/70">No recommendations available at this time.</p>
        </div>
      )}
    </div>
  );
}
