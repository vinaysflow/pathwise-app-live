/**
 * useApplications Hook
 *
 * React hook for managing applications with the ApplicationTracker service.
 */

import { useState, useCallback, useMemo } from 'react';
import { ApplicationTracker, SchoolInput } from '../core/ApplicationTracker';
import type {
  Application,
  PartialApplication,
  ApplicationStatistics,
  ApplicationStatus,
} from '../types';
import { StatusManager } from '../managers/StatusManager';
import { DeadlineManager } from '../managers/DeadlineManager';

/**
 * useApplications Hook
 * Provides full CRUD operations for applications with React state management
 */
export function useApplications(initialApplications?: Application[]) {
  // Initialize tracker with applications from localStorage or props
  const [tracker] = useState(() => new ApplicationTracker(initialApplications));

  // Force re-render when applications change
  const [, setUpdateTrigger] = useState(0);
  const forceUpdate = useCallback(() => {
    setUpdateTrigger((prev) => prev + 1);
  }, []);

  // Get all applications (memoized)
  const applications = useMemo(() => tracker.getAllApplications(), [tracker, tracker.getApplicationCount()]);

  // Add application
  const addApplication = useCallback(
    (school: SchoolInput) => {
      try {
        const app = tracker.addApplication(school);
        forceUpdate();
        return { success: true, application: app, error: null };
      } catch (error) {
        return {
          success: false,
          application: null,
          error: error instanceof Error ? error.message : 'Failed to add application',
        };
      }
    },
    [tracker, forceUpdate]
  );

  // Remove application
  const removeApplication = useCallback(
    (applicationId: string) => {
      try {
        const success = tracker.removeApplication(applicationId);
        forceUpdate();
        return { success, error: null };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Failed to remove application',
        };
      }
    },
    [tracker, forceUpdate]
  );

  // Update application
  const updateApplication = useCallback(
    (applicationId: string, updates: PartialApplication) => {
      try {
        const app = tracker.updateApplication(applicationId, updates);
        forceUpdate();
        return { success: true, application: app, error: null };
      } catch (error) {
        return {
          success: false,
          application: null,
          error: error instanceof Error ? error.message : 'Failed to update application',
        };
      }
    },
    [tracker, forceUpdate]
  );

  // Get single application
  const getApplication = useCallback(
    (applicationId: string) => {
      return tracker.getApplication(applicationId);
    },
    [tracker]
  );

  // Get statistics
  const statistics: ApplicationStatistics = useMemo(
    () => tracker.getStatistics(),
    [tracker, applications.length]
  );

  // Check if can add more applications
  const canAddApplication = useMemo(
    () => tracker.canAddApplication(),
    [tracker, applications.length]
  );

  // Get remaining slots
  const remainingSlots = useMemo(
    () => tracker.getRemainingSlots(),
    [tracker, applications.length]
  );

  // Export applications
  const exportApplications = useCallback(() => {
    return tracker.exportApplications();
  }, [tracker]);

  // Import applications
  const importApplications = useCallback(
    (jsonData: string) => {
      const result = tracker.importApplications(jsonData);
      if (result.success) {
        forceUpdate();
      }
      return result;
    },
    [tracker, forceUpdate]
  );

  // Clear all applications
  const clearAll = useCallback(() => {
    tracker.clearAll();
    forceUpdate();
  }, [tracker, forceUpdate]);

  return {
    // Data
    applications,
    statistics,
    canAddApplication,
    remainingSlots,

    // Methods
    addApplication,
    removeApplication,
    updateApplication,
    getApplication,

    // Utility
    exportApplications,
    importApplications,
    clearAll,

    // For advanced use
    tracker,
  };
}

/**
 * useApplicationStatus Hook
 * Specialized hook for managing application status transitions
 */
export function useApplicationStatus(applications: Map<string, Application>) {
  const [statusManager] = useState(() => new StatusManager(applications));

  const updateStatus = useCallback(
    (applicationId: string, newStatus: ApplicationStatus, notes?: string) => {
      try {
        const result = statusManager.updateStatus(applicationId, newStatus, notes);
        return { success: true, result, error: null };
      } catch (error) {
        return {
          success: false,
          result: null,
          error: error instanceof Error ? error.message : 'Failed to update status',
        };
      }
    },
    [statusManager]
  );

  const getValidNextStatuses = useCallback(
    (applicationId: string) => {
      return statusManager.getValidNextStatuses(applicationId);
    },
    [statusManager]
  );

  const canTransitionTo = useCallback(
    (applicationId: string, newStatus: ApplicationStatus) => {
      return statusManager.canTransitionTo(applicationId, newStatus);
    },
    [statusManager]
  );

  const getStatusHistory = useCallback(
    (applicationId: string) => {
      return statusManager.getStatusHistory(applicationId);
    },
    [statusManager]
  );

  return {
    updateStatus,
    getValidNextStatuses,
    canTransitionTo,
    getStatusHistory,
    statusManager,
  };
}

/**
 * useDeadlines Hook
 * Specialized hook for managing deadlines and warnings
 */
export function useDeadlines(applications: Map<string, Application>) {
  const [deadlineManager] = useState(() => new DeadlineManager(applications));

  const upcomingDeadlines = useMemo(
    () => deadlineManager.getUpcomingDeadlines(30),
    [deadlineManager, applications.size]
  );

  const overdueDeadlines = useMemo(
    () => deadlineManager.getOverdueDeadlines(),
    [deadlineManager, applications.size]
  );

  const deadlinesToday = useMemo(
    () => deadlineManager.getDeadlinesToday(),
    [deadlineManager, applications.size]
  );

  const alertCount = useMemo(
    () => deadlineManager.getAlertCount(),
    [deadlineManager, applications.size]
  );

  const statistics = useMemo(
    () => deadlineManager.getDeadlineStatistics(),
    [deadlineManager, applications.size]
  );

  return {
    upcomingDeadlines,
    overdueDeadlines,
    deadlinesToday,
    alertCount,
    statistics,
    deadlineManager,
  };
}
