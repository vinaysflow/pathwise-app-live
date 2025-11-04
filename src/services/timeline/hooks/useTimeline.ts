import { useState, useCallback, useEffect } from 'react';
import { TimelineManager } from '../core/TimelineManager';
import { Milestone, TimelineEvent, TimelineStatistics } from '../types';

/**
 * React hook for timeline management
 */
export function useTimeline() {
  const [manager] = useState(() => new TimelineManager());
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [, setRefresh] = useState(0);

  // Load milestones on mount
  useEffect(() => {
    setMilestones(manager.getAllMilestones());
  }, [manager]);

  const refresh = useCallback(() => {
    setMilestones(manager.getAllMilestones());
    setRefresh(r => r + 1);
  }, [manager]);

  const addMilestone = useCallback((data: Omit<Milestone, 'id'>) => {
    const milestone = manager.addMilestone(data);
    refresh();
    return milestone;
  }, [manager, refresh]);

  const updateMilestone = useCallback((id: string, updates: Partial<Milestone>) => {
    const milestone = manager.updateMilestone(id, updates);
    refresh();
    return milestone;
  }, [manager, refresh]);

  const removeMilestone = useCallback((id: string) => {
    const result = manager.removeMilestone(id);
    refresh();
    return result;
  }, [manager, refresh]);

  const completeMilestone = useCallback((id: string) => {
    const milestone = manager.completeMilestone(id);
    refresh();
    return milestone;
  }, [manager, refresh]);

  const getUpcoming = useCallback((days: number = 30): TimelineEvent[] => {
    return manager.getUpcomingMilestones(days);
  }, [manager]);

  const getOverdue = useCallback((): TimelineEvent[] => {
    return manager.getOverdueMilestones();
  }, [manager]);

  const getStatistics = useCallback((): TimelineStatistics => {
    return manager.getStatistics();
  }, [manager]);

  const clearAll = useCallback(() => {
    manager.clearAllMilestones();
    refresh();
  }, [manager, refresh]);

  return {
    milestones,
    addMilestone,
    updateMilestone,
    removeMilestone,
    completeMilestone,
    getUpcoming,
    getOverdue,
    getStatistics,
    clearAll,
    refresh
  };
}
