import { useState, useCallback, useEffect } from 'react';
import { ScholarshipMatcher } from '../core/ScholarshipMatcher';
import { ScholarshipTracker } from '../core/ScholarshipTracker';
import { SCHOLARSHIP_DATABASE } from '../data/scholarshipDatabase';
import {
  Scholarship,
  ScholarshipMatch,
  StudentProfile,
  ScholarshipApplication,
  ScholarshipStatistics
} from '../types';

/**
 * React hook for scholarship matching and tracking
 */
export function useScholarships() {
  const [matcher] = useState(() => new ScholarshipMatcher());
  const [tracker] = useState(() => new ScholarshipTracker());
  const [applications, setApplications] = useState<ScholarshipApplication[]>([]);
  const [statistics, setStatistics] = useState<ScholarshipStatistics | null>(null);

  // Load applications and statistics
  useEffect(() => {
    loadData();
  }, []);

  const loadData = useCallback(() => {
    const apps = tracker.getAllApplications();
    const stats = tracker.getStatistics();
    setApplications(apps);
    setStatistics(stats);
  }, [tracker]);

  /**
   * Match scholarships to student profile
   */
  const matchScholarships = useCallback((
    student: StudentProfile,
    scholarships: Scholarship[] = SCHOLARSHIP_DATABASE
  ): ScholarshipMatch[] => {
    return matcher.matchScholarships(student, scholarships);
  }, [matcher]);

  /**
   * Get recommended scholarships
   */
  const getRecommendedScholarships = useCallback((
    student: StudentProfile,
    limit: number = 10
  ): ScholarshipMatch[] => {
    return matcher.getRecommendedScholarships(student, SCHOLARSHIP_DATABASE, limit);
  }, [matcher]);

  /**
   * Get high-value scholarships
   */
  const getHighValueScholarships = useCallback((
    student: StudentProfile,
    minAmount: number = 10000
  ): ScholarshipMatch[] => {
    return matcher.getHighValueScholarships(student, SCHOLARSHIP_DATABASE, minAmount);
  }, [matcher]);

  /**
   * Add scholarship application
   */
  const addApplication = useCallback((
    data: Omit<ScholarshipApplication, 'id'>
  ): ScholarshipApplication => {
    const app = tracker.addApplication(data);
    loadData();
    return app;
  }, [tracker, loadData]);

  /**
   * Update scholarship application
   */
  const updateApplication = useCallback((
    id: string,
    updates: Partial<ScholarshipApplication>
  ): ScholarshipApplication | null => {
    const app = tracker.updateApplication(id, updates);
    loadData();
    return app;
  }, [tracker, loadData]);

  /**
   * Remove scholarship application
   */
  const removeApplication = useCallback((id: string): boolean => {
    const success = tracker.removeApplication(id);
    if (success) loadData();
    return success;
  }, [tracker, loadData]);

  /**
   * Get single application
   */
  const getApplication = useCallback((id: string): ScholarshipApplication | null => {
    return tracker.getApplication(id);
  }, [tracker]);

  /**
   * Get applications by status
   */
  const getApplicationsByStatus = useCallback((
    status: ScholarshipApplication['status']
  ): ScholarshipApplication[] => {
    return tracker.getApplicationsByStatus(status);
  }, [tracker]);

  return {
    // Database
    scholarships: SCHOLARSHIP_DATABASE,

    // Matching
    matchScholarships,
    getRecommendedScholarships,
    getHighValueScholarships,

    // Application tracking
    applications,
    addApplication,
    updateApplication,
    removeApplication,
    getApplication,
    getApplicationsByStatus,

    // Statistics
    statistics,

    // Utilities
    refresh: loadData
  };
}
