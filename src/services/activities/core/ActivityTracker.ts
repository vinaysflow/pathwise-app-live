/**
 * ActivityTracker
 *
 * Core service for managing extracurricular activities.
 * Tracks activities with detailed information about involvement, leadership, and impact.
 */

import type {
  Activity,
  PartialActivity,
  ActivityInput,
  ActivityStatistics,
  ActivityQueryOptions,
  ActivitySortOptions,
  ActivitySummary,
  ActivityValidationResult,
  ActivityExportData,
  ActivityImportResult,
  ActivityCategory,
} from '../types';
import { ActivityError, ActivityErrorCodes } from '../types';
import { storageAdapter } from '../../../lib/storage';
import {
  generateId,
  calculateTotalHours,
  formatTimeCommitment,
  formatLeadership,
  sortByName,
  sortByHours,
  sortByYears,
  sortByDate,
  average,
  validateActivityInput,
  validateActivity,
  isDuplicateActivity,
} from '../utils';

// Constants
const MAX_ACTIVITIES = 20; // Reasonable limit for high school activities
const STORAGE_KEY = 'pathwise_activities';
const STORAGE_VERSION = '1.0.0';

/**
 * ActivityTracker Class
 *
 * Main service for activity management with CRUD operations,
 * statistics, and impact tracking.
 */
export class ActivityTracker {
  private activities: Map<string, Activity>;

  constructor(initialActivities?: Activity[]) {
    this.activities = new Map();

    // Load from initial data
    if (initialActivities) {
      initialActivities.forEach((activity) => {
        this.activities.set(activity.id, activity);
      });
    } else {
      // Load from localStorage
      this.loadFromStorage();
    }
  }

  // ===== CRUD OPERATIONS =====

  /**
   * Add a new activity
   */
  addActivity(input: ActivityInput): Activity {
    // Validate input
    const validation = validateActivityInput(input);
    if (!validation.valid) {
      throw new ActivityError(
        `Invalid activity input: ${validation.errors.join(', ')}`,
        ActivityErrorCodes.VALIDATION_FAILED,
        validation
      );
    }

    // Check max limit
    if (this.activities.size >= MAX_ACTIVITIES) {
      throw new ActivityError(
        `Cannot add more than ${MAX_ACTIVITIES} activities`,
        ActivityErrorCodes.MAX_ACTIVITIES_REACHED
      );
    }

    // Check for duplicates
    if (isDuplicateActivity(this.activities, input.name)) {
      throw new ActivityError(
        `Activity "${input.name}" already exists`,
        ActivityErrorCodes.DUPLICATE_ACTIVITY
      );
    }

    // Create new activity
    const now = new Date().toISOString();
    const activity: Activity = {
      id: generateId(),
      name: input.name,
      category: input.category,
      hoursPerWeek: input.hoursPerWeek,
      weeksPerYear: input.weeksPerYear,
      yearsOfParticipation: input.yearsOfParticipation,
      hasLeadershipRole: input.hasLeadershipRole || false,
      leadershipTitle: input.leadershipTitle,
      description: input.description,
      details: input.details,
      createdDate: now,
      lastUpdatedDate: now,
    };

    this.activities.set(activity.id, activity);
    this.saveToStorage();

    return activity;
  }

  /**
   * Update an existing activity
   */
  updateActivity(activityId: string, updates: PartialActivity): Activity {
    const activity = this.activities.get(activityId);
    if (!activity) {
      throw new ActivityError(
        `Activity ${activityId} not found`,
        ActivityErrorCodes.ACTIVITY_NOT_FOUND
      );
    }

    // Check for duplicate name (if name is being updated)
    if (updates.name && updates.name !== activity.name) {
      if (isDuplicateActivity(this.activities, updates.name, activityId)) {
        throw new ActivityError(
          `Activity "${updates.name}" already exists`,
          ActivityErrorCodes.DUPLICATE_ACTIVITY
        );
      }
    }

    // Apply updates
    const updatedActivity: Activity = {
      ...activity,
      ...updates,
      lastUpdatedDate: new Date().toISOString(),
    };

    // Validate updated activity
    const validation = validateActivity(updatedActivity);
    if (!validation.valid) {
      throw new ActivityError(
        `Invalid activity update: ${validation.errors.join(', ')}`,
        ActivityErrorCodes.VALIDATION_FAILED,
        validation
      );
    }

    this.activities.set(activityId, updatedActivity);
    this.saveToStorage();

    return updatedActivity;
  }

  /**
   * Remove an activity
   */
  removeActivity(activityId: string): boolean {
    const existed = this.activities.delete(activityId);
    if (existed) {
      this.saveToStorage();
    }
    return existed;
  }

  /**
   * Get a single activity
   */
  getActivity(activityId: string): Activity | null {
    return this.activities.get(activityId) || null;
  }

  /**
   * Get all activities
   */
  getAllActivities(): Activity[] {
    return Array.from(this.activities.values());
  }

  /**
   * Get activity count
   */
  getActivityCount(): number {
    return this.activities.size;
  }

  /**
   * Check if can add more activities
   */
  canAddActivity(): boolean {
    return this.activities.size < MAX_ACTIVITIES;
  }

  /**
   * Get remaining activity slots
   */
  getRemainingSlots(): number {
    return MAX_ACTIVITIES - this.activities.size;
  }

  // ===== QUERY & FILTER =====

  /**
   * Query activities with filters
   */
  queryActivities(options?: ActivityQueryOptions): Activity[] {
    let activities = this.getAllActivities();

    if (!options) {
      return activities;
    }

    // Filter by category
    if (options.category) {
      activities = activities.filter((a) => a.category === options.category);
    }

    // Filter by leadership
    if (options.hasLeadership !== undefined) {
      activities = activities.filter((a) => a.hasLeadershipRole === options.hasLeadership);
    }

    // Filter by minimum hours per week
    if (options.minHoursPerWeek !== undefined) {
      activities = activities.filter(
        (a) => (a.hoursPerWeek || 0) >= options.minHoursPerWeek!
      );
    }

    // Filter by minimum years
    if (options.minYearsOfParticipation !== undefined) {
      activities = activities.filter(
        (a) => (a.yearsOfParticipation || 0) >= options.minYearsOfParticipation!
      );
    }

    // Filter by search term
    if (options.searchTerm) {
      const term = options.searchTerm.toLowerCase();
      activities = activities.filter(
        (a) =>
          a.name.toLowerCase().includes(term) ||
          a.description?.toLowerCase().includes(term) ||
          a.leadershipTitle?.toLowerCase().includes(term) ||
          a.impactNarrative?.toLowerCase().includes(term)
      );
    }

    return activities;
  }

  /**
   * Get activities by category
   */
  getActivitiesByCategory(category: ActivityCategory): Activity[] {
    return this.queryActivities({ category });
  }

  /**
   * Get activities with leadership roles
   */
  getLeadershipActivities(): Activity[] {
    return this.queryActivities({ hasLeadership: true });
  }

  /**
   * Sort activities
   */
  sortActivities(activities: Activity[], options?: ActivitySortOptions): Activity[] {
    if (!options) {
      return activities;
    }

    const sorted = [...activities];

    switch (options.sortBy) {
      case 'name':
        sorted.sort(sortByName);
        break;
      case 'hours':
        sorted.sort(sortByHours);
        break;
      case 'years':
        sorted.sort(sortByYears);
        break;
      case 'date':
        sorted.sort(sortByDate);
        break;
      default:
        break;
    }

    if (options.order === 'asc') {
      sorted.reverse();
    }

    return sorted;
  }

  // ===== STATISTICS =====

  /**
   * Get activity statistics
   */
  getStatistics(): ActivityStatistics {
    const activities = this.getAllActivities();
    const totalActivities = activities.length;

    if (totalActivities === 0) {
      return {
        totalActivities: 0,
        activitiesWithLeadership: 0,
        averageHoursPerWeek: 0,
        totalYearsOfInvolvement: 0,
        categoriesRepresented: [],
        categoryBreakdown: {} as Record<ActivityCategory, number>,
        depthScore: 0,
        breadthScore: 0,
        overallImpactScore: 0,
      };
    }

    const activitiesWithLeadership = activities.filter((a) => a.hasLeadershipRole).length;

    const hoursPerWeek = activities
      .map((a) => a.hoursPerWeek || 0)
      .filter((h) => h > 0);
    const averageHoursPerWeek = hoursPerWeek.length > 0 ? average(hoursPerWeek) : 0;

    const totalYearsOfInvolvement = activities.reduce(
      (sum, a) => sum + (a.yearsOfParticipation || 0),
      0
    );

    // Category analysis
    const categorySet = new Set<ActivityCategory>();
    const categoryBreakdown: Partial<Record<ActivityCategory, number>> = {};

    activities.forEach((activity) => {
      categorySet.add(activity.category);
      categoryBreakdown[activity.category] = (categoryBreakdown[activity.category] || 0) + 1;
    });

    const categoriesRepresented = Array.from(categorySet);

    // Calculate depth score (0-100)
    const depthScore = this.calculateDepthScore();

    // Calculate breadth score (0-100)
    const breadthScore = this.calculateBreadthScore();

    // Calculate overall impact score (0-100)
    const overallImpactScore = this.calculateOverallImpactScore();

    return {
      totalActivities,
      activitiesWithLeadership,
      averageHoursPerWeek,
      totalYearsOfInvolvement,
      categoriesRepresented,
      categoryBreakdown: categoryBreakdown as Record<ActivityCategory, number>,
      depthScore,
      breadthScore,
      overallImpactScore,
    };
  }

  /**
   * Get activity summaries
   */
  getActivitySummaries(): ActivitySummary[] {
    return this.getAllActivities().map((activity) => ({
      id: activity.id,
      name: activity.name,
      category: activity.category,
      timeCommitment: formatTimeCommitment(activity.hoursPerWeek, activity.yearsOfParticipation),
      leadership: formatLeadership(activity.hasLeadershipRole, activity.leadershipTitle),
      impactScore: this.calculateActivityImpactScore(activity),
    }));
  }

  // ===== SCORING (Basic implementations, will be enhanced in ImpactScorer) =====

  /**
   * Calculate depth score (deep involvement in few activities)
   */
  calculateDepthScore(): number {
    const activities = this.getAllActivities();
    if (activities.length === 0) return 0;

    // Depth = high hours × years in activities
    const depthScores = activities.map((activity) => {
      const hours = activity.hoursPerWeek || 0;
      const years = activity.yearsOfParticipation || 0;
      const leadership = activity.hasLeadershipRole ? 1.5 : 1;
      return hours * years * leadership;
    });

    const maxDepthScore = Math.max(...depthScores);
    const avgDepthScore = average(depthScores);

    // Normalize to 0-100
    return Math.min(100, (maxDepthScore + avgDepthScore) / 2);
  }

  /**
   * Calculate breadth score (variety of activities)
   */
  calculateBreadthScore(): number {
    const activities = this.getAllActivities();
    if (activities.length === 0) return 0;

    const categorySet = new Set(activities.map((a) => a.category));
    const uniqueCategories = categorySet.size;

    // More categories = higher breadth
    // Normalize to 0-100 (assume max 10 categories)
    return Math.min(100, (uniqueCategories / 10) * 100);
  }

  /**
   * Calculate overall impact score
   */
  calculateOverallImpactScore(): number {
    const depthScore = this.calculateDepthScore();
    const breadthScore = this.calculateBreadthScore();

    // Weighted average: 60% depth, 40% breadth
    return depthScore * 0.6 + breadthScore * 0.4;
  }

  /**
   * Calculate impact score for a single activity
   */
  private calculateActivityImpactScore(activity: Activity): number {
    const hours = activity.hoursPerWeek || 0;
    const years = activity.yearsOfParticipation || 0;
    const leadership = activity.hasLeadershipRole ? 1.5 : 1;

    const score = hours * years * leadership;
    return Math.min(100, score);
  }

  // ===== EXPORT / IMPORT =====

  /**
   * Export activities to JSON
   */
  exportActivities(): string {
    const data: ActivityExportData = {
      activities: this.getAllActivities(),
      statistics: this.getStatistics(),
      exportDate: new Date().toISOString(),
      version: STORAGE_VERSION,
    };

    return JSON.stringify(data, null, 2);
  }

  /**
   * Import activities from JSON
   */
  importActivities(jsonData: string): ActivityImportResult {
    try {
      const data = JSON.parse(jsonData) as ActivityExportData;
      let importedCount = 0;
      let skippedCount = 0;
      const errors: string[] = [];

      data.activities.forEach((activity) => {
        try {
          // Check if activity already exists
          if (isDuplicateActivity(this.activities, activity.name)) {
            skippedCount++;
            return;
          }

          // Validate activity
          const validation = validateActivity(activity);
          if (!validation.valid) {
            errors.push(`${activity.name}: ${validation.errors.join(', ')}`);
            skippedCount++;
            return;
          }

          // Add activity
          this.activities.set(activity.id, activity);
          importedCount++;
        } catch (error) {
          errors.push(
            `${activity.name}: ${error instanceof Error ? error.message : 'Unknown error'}`
          );
          skippedCount++;
        }
      });

      this.saveToStorage();

      return {
        success: importedCount > 0,
        importedCount,
        skippedCount,
        errors,
      };
    } catch (error) {
      throw new ActivityError(
        `Failed to import activities: ${error instanceof Error ? error.message : 'Unknown error'}`,
        ActivityErrorCodes.IMPORT_FAILED
      );
    }
  }

  /**
   * Clear all activities
   */
  clearAll(): void {
    this.activities.clear();
    this.saveToStorage();
  }

  // ===== STORAGE =====

  /**
   * Save to localStorage
   */
  private saveToStorage(): void {
    try {
      const data = {
        activities: Array.from(this.activities.values()),
        version: STORAGE_VERSION,
      };
      storageAdapter.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('Failed to save activities to localStorage:', error);
    }
  }

  /**
   * Load from localStorage
   */
  private loadFromStorage(): void {
    try {
      const stored = storageAdapter.getItem(STORAGE_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        data.activities?.forEach((activity: Activity) => {
          this.activities.set(activity.id, activity);
        });
      }
    } catch (error) {
      console.error('Failed to load activities from localStorage:', error);
    }
  }
}
