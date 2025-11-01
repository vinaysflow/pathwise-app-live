/**
 * useActivities Hook
 *
 * React hook for managing activities with the ActivityTracker service.
 */

import { useState, useCallback, useMemo } from 'react';
import { ActivityTracker } from '../core/ActivityTracker';
import { ImpactScorer } from '../core/ImpactScorer';
import type {
  Activity,
  ActivityInput,
  PartialActivity,
  ActivityStatistics,
  ActivityQueryOptions,
  ActivitySortOptions,
  ImpactScoreBreakdown,
  DepthBreadthAnalysis,
} from '../types';

/**
 * useActivities Hook
 * Provides full CRUD operations for activities with React state management
 */
export function useActivities(initialActivities?: Activity[]) {
  // Initialize tracker
  const [tracker] = useState(() => new ActivityTracker(initialActivities));

  // Force re-render when activities change
  const [, setUpdateTrigger] = useState(0);
  const forceUpdate = useCallback(() => {
    setUpdateTrigger((prev) => prev + 1);
  }, []);

  // Get all activities (memoized)
  const activities = useMemo(
    () => tracker.getAllActivities(),
    [tracker, tracker.getActivityCount()]
  );

  // Add activity
  const addActivity = useCallback(
    (input: ActivityInput) => {
      try {
        const activity = tracker.addActivity(input);
        forceUpdate();
        return { success: true, activity, error: null };
      } catch (error) {
        return {
          success: false,
          activity: null,
          error: error instanceof Error ? error.message : 'Failed to add activity',
        };
      }
    },
    [tracker, forceUpdate]
  );

  // Update activity
  const updateActivity = useCallback(
    (activityId: string, updates: PartialActivity) => {
      try {
        const activity = tracker.updateActivity(activityId, updates);
        forceUpdate();
        return { success: true, activity, error: null };
      } catch (error) {
        return {
          success: false,
          activity: null,
          error: error instanceof Error ? error.message : 'Failed to update activity',
        };
      }
    },
    [tracker, forceUpdate]
  );

  // Remove activity
  const removeActivity = useCallback(
    (activityId: string) => {
      try {
        const success = tracker.removeActivity(activityId);
        forceUpdate();
        return { success, error: null };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Failed to remove activity',
        };
      }
    },
    [tracker, forceUpdate]
  );

  // Get single activity
  const getActivity = useCallback(
    (activityId: string) => {
      return tracker.getActivity(activityId);
    },
    [tracker]
  );

  // Query activities
  const queryActivities = useCallback(
    (options?: ActivityQueryOptions) => {
      return tracker.queryActivities(options);
    },
    [tracker]
  );

  // Sort activities
  const sortActivities = useCallback(
    (activitiesToSort: Activity[], options?: ActivitySortOptions) => {
      return tracker.sortActivities(activitiesToSort, options);
    },
    [tracker]
  );

  // Get statistics
  const statistics: ActivityStatistics = useMemo(
    () => tracker.getStatistics(),
    [tracker, activities.length]
  );

  // Check if can add more activities
  const canAddActivity = useMemo(
    () => tracker.canAddActivity(),
    [tracker, activities.length]
  );

  // Get remaining slots
  const remainingSlots = useMemo(
    () => tracker.getRemainingSlots(),
    [tracker, activities.length]
  );

  // Export activities
  const exportActivities = useCallback(() => {
    return tracker.exportActivities();
  }, [tracker]);

  // Import activities
  const importActivities = useCallback(
    (jsonData: string) => {
      const result = tracker.importActivities(jsonData);
      if (result.success) {
        forceUpdate();
      }
      return result;
    },
    [tracker, forceUpdate]
  );

  // Clear all activities
  const clearAll = useCallback(() => {
    tracker.clearAll();
    forceUpdate();
  }, [tracker, forceUpdate]);

  return {
    // Data
    activities,
    statistics,
    canAddActivity,
    remainingSlots,

    // Methods
    addActivity,
    updateActivity,
    removeActivity,
    getActivity,
    queryActivities,
    sortActivities,

    // Utility
    exportActivities,
    importActivities,
    clearAll,

    // For advanced use
    tracker,
  };
}

/**
 * useActivityImpact Hook
 * Specialized hook for calculating activity impact scores
 */
export function useActivityImpact(activities: Activity[]) {
  const [scorer] = useState(() => new ImpactScorer());

  // Calculate impact breakdowns for all activities
  const impactBreakdowns: ImpactScoreBreakdown[] = useMemo(
    () => scorer.calculateAllImpacts(activities),
    [scorer, activities]
  );

  // Calculate depth vs breadth analysis
  const depthBreadthAnalysis: DepthBreadthAnalysis = useMemo(
    () => scorer.analyzeDepthBreadth(activities),
    [scorer, activities]
  );

  // Get impact breakdown for a single activity
  const getActivityImpact = useCallback(
    (activity: Activity) => {
      return scorer.calculateImpactBreakdown(activity);
    },
    [scorer]
  );

  // Get activities sorted by impact score
  const activitiesByImpact = useMemo(() => {
    return [...activities].sort((a, b) => {
      const scoreA = scorer.calculateImpactBreakdown(a).totalScore;
      const scoreB = scorer.calculateImpactBreakdown(b).totalScore;
      return scoreB - scoreA; // Descending
    });
  }, [scorer, activities]);

  return {
    impactBreakdowns,
    depthBreadthAnalysis,
    activitiesByImpact,
    getActivityImpact,
    scorer,
  };
}
