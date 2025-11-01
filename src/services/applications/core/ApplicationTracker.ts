/**
 * Application Tracker
 *
 * Core service for managing college applications with a 12-school limit.
 * CRITICAL: This manages the user's entire college application workflow.
 */

import type {
  Application,
  PartialApplication,
  ApplicationStatistics,
  ApplicationSummary,
  ApplicationQueryFilters,
  ApplicationSortOptions,
  ApplicationExportData,
  ApplicationImportResult,
  ValidationResult,
} from '../types';
import { ApplicationStatus, EssayStatus, ApplicationError, ApplicationErrorCodes } from '../types';
import type { ClassificationResult } from '../../classification';
import { MAX_APPLICATIONS, DEFAULT_REQUIREMENTS } from '../constants';
import {
  generateId,
  calculateProgress,
  isApplicationComplete,
  calculateDaysUntil,
  calculateDefaultDeadline,
  areSchoolNamesSimilar,
  isValidDeadline,
  sortByDeadline,
  sortBySchoolName,
  sortByProgress,
  sortByMatchPercentage,
} from '../utils/helpers';

/**
 * School Input (minimal required data)
 */
export interface SchoolInput {
  name: string;
  id?: string;
  matchPercentage?: number;
  classification?: ClassificationResult;
  deadline?: string; // ISO date string
  schoolData?: Record<string, unknown>;
}

/**
 * ApplicationTracker Class
 * Main service for application management
 */
export class ApplicationTracker {
  private applications: Map<string, Application> = new Map();

  constructor(initialApplications?: Application[]) {
    if (initialApplications && initialApplications.length > 0) {
      initialApplications.forEach((app) => {
        this.applications.set(app.id, app);
      });
    }
  }

  // ===== CRUD OPERATIONS =====

  /**
   * Add a new application
   * Enforces 12-school hard limit
   */
  addApplication(school: SchoolInput): Application {
    // 1. Check 12-school hard limit
    if (this.applications.size >= MAX_APPLICATIONS) {
      throw new ApplicationError(
        `Maximum ${MAX_APPLICATIONS} schools allowed. Remove a school first to add ${school.name}.`,
        ApplicationErrorCodes.MAX_APPLICATIONS_REACHED,
        { currentCount: this.applications.size, maxAllowed: MAX_APPLICATIONS }
      );
    }

    // 2. Check for duplicate
    if (this.isDuplicate(school.name)) {
      throw new ApplicationError(
        `${school.name} is already in your applications.`,
        ApplicationErrorCodes.DUPLICATE_APPLICATION,
        { schoolName: school.name }
      );
    }

    // 3. Create application object
    const now = new Date().toISOString();
    const deadline = school.deadline && isValidDeadline(school.deadline)
      ? school.deadline
      : calculateDefaultDeadline();

    const application: Application = {
      // Identification
      id: generateId(),
      schoolName: school.name,
      schoolId: school.id,

      // Deadlines
      primaryDeadline: deadline,
      deadlines: [
        {
          id: generateId(),
          type: 'regular',
          date: deadline,
          label: 'Regular Decision',
          isPrimary: true,
        },
      ],

      // Status & Progress
      status: ApplicationStatus.NOT_STARTED,
      progress: 0,
      statusHistory: [
        {
          timestamp: now,
          previousStatus: ApplicationStatus.NOT_STARTED,
          newStatus: ApplicationStatus.NOT_STARTED,
        },
      ],

      // Requirements & Documents
      requirements: DEFAULT_REQUIREMENTS.map((req) => ({
        ...req,
        id: generateId(),
      })),

      // Essays
      essays: [],
      essayStatus: EssayStatus.NOT_STARTED,

      // Recommendations
      recommendations: [],

      // Financial Aid
      financialAid: {
        fafsaCompleted: false,
        cssProfileRequired: false,
        cssProfileCompleted: false,
        schoolSpecificForms: [],
      },

      // School Information
      matchPercentage: school.matchPercentage || 50,
      classification: school.classification || {
        label: 'Match',
        category: 'match',
        chance: 50,
      },
      schoolData: school.schoolData,

      // Metadata
      addedDate: now,
      lastUpdatedDate: now,
    };

    // 4. Add to map
    this.applications.set(application.id, application);

    return application;
  }

  /**
   * Remove an application by ID
   */
  removeApplication(applicationId: string): boolean {
    const exists = this.applications.has(applicationId);

    if (!exists) {
      throw new ApplicationError(
        `Application not found: ${applicationId}`,
        ApplicationErrorCodes.APPLICATION_NOT_FOUND,
        { applicationId }
      );
    }

    return this.applications.delete(applicationId);
  }

  /**
   * Update an application
   */
  updateApplication(
    applicationId: string,
    updates: PartialApplication
  ): Application {
    const application = this.applications.get(applicationId);

    if (!application) {
      throw new ApplicationError(
        `Application not found: ${applicationId}`,
        ApplicationErrorCodes.APPLICATION_NOT_FOUND,
        { applicationId }
      );
    }

    // Apply updates
    const updatedApplication: Application = {
      ...application,
      ...updates,
      lastUpdatedDate: new Date().toISOString(),
    };

    // Recalculate progress if requirements changed
    if (updates.requirements) {
      updatedApplication.progress = calculateProgress(updates.requirements);
    }

    // Update in map
    this.applications.set(applicationId, updatedApplication);

    return updatedApplication;
  }

  /**
   * Get a single application by ID
   */
  getApplication(applicationId: string): Application | null {
    return this.applications.get(applicationId) || null;
  }

  /**
   * Get all applications
   */
  getAllApplications(): Application[] {
    return Array.from(this.applications.values());
  }

  // ===== LIMIT MANAGEMENT =====

  /**
   * Check if can add another application
   */
  canAddApplication(): boolean {
    return this.applications.size < MAX_APPLICATIONS;
  }

  /**
   * Get current application count
   */
  getApplicationCount(): number {
    return this.applications.size;
  }

  /**
   * Get remaining application slots
   */
  getRemainingSlots(): number {
    return MAX_APPLICATIONS - this.applications.size;
  }

  // ===== FILTERING & QUERYING =====

  /**
   * Get applications by status
   */
  getApplicationsByStatus(status: ApplicationStatus): Application[] {
    return this.getAllApplications().filter((app) => app.status === status);
  }

  /**
   * Get applications by classification
   */
  getApplicationsByClassification(classification: string): Application[] {
    return this.getAllApplications().filter(
      (app) => app.classification.category === classification
    );
  }

  /**
   * Get applications by deadline range
   */
  getApplicationsByDeadlineRange(
    startDate: string,
    endDate: string
  ): Application[] {
    const start = new Date(startDate).getTime();
    const end = new Date(endDate).getTime();

    return this.getAllApplications().filter((app) => {
      const deadline = new Date(app.primaryDeadline).getTime();
      return deadline >= start && deadline <= end;
    });
  }

  /**
   * Query applications with filters
   */
  queryApplications(filters: ApplicationQueryFilters): Application[] {
    let results = this.getAllApplications();

    // Filter by status
    if (filters.status) {
      const statuses = Array.isArray(filters.status)
        ? filters.status
        : [filters.status];
      results = results.filter((app) => statuses.includes(app.status));
    }

    // Filter by classification
    if (filters.classification) {
      const classifications = Array.isArray(filters.classification)
        ? filters.classification
        : [filters.classification];
      results = results.filter((app) =>
        classifications.includes(app.classification.category)
      );
    }

    // Filter by match percentage range
    if (filters.minMatchPercentage !== undefined) {
      results = results.filter(
        (app) => app.matchPercentage >= filters.minMatchPercentage!
      );
    }

    if (filters.maxMatchPercentage !== undefined) {
      results = results.filter(
        (app) => app.matchPercentage <= filters.maxMatchPercentage!
      );
    }

    // Filter by deadline
    if (filters.deadlineBefore) {
      const before = new Date(filters.deadlineBefore).getTime();
      results = results.filter(
        (app) => new Date(app.primaryDeadline).getTime() <= before
      );
    }

    if (filters.deadlineAfter) {
      const after = new Date(filters.deadlineAfter).getTime();
      results = results.filter(
        (app) => new Date(app.primaryDeadline).getTime() >= after
      );
    }

    // Filter by overdue deadlines
    if (filters.hasOverdueDeadlines) {
      results = results.filter(
        (app) => calculateDaysUntil(app.primaryDeadline) < 0
      );
    }

    // Search by school name
    if (filters.search) {
      const search = filters.search.toLowerCase();
      results = results.filter((app) =>
        app.schoolName.toLowerCase().includes(search)
      );
    }

    return results;
  }

  /**
   * Sort applications
   */
  sortApplications(
    applications: Application[],
    options: ApplicationSortOptions
  ): Application[] {
    const sorted = [...applications];

    sorted.sort((a, b) => {
      let compareA: string | number;
      let compareB: string | number;

      switch (options.field) {
        case 'schoolName':
          compareA = a.schoolName;
          compareB = b.schoolName;
          break;
        case 'deadline':
          compareA = new Date(a.primaryDeadline).getTime();
          compareB = new Date(b.primaryDeadline).getTime();
          break;
        case 'status':
          compareA = a.status;
          compareB = b.status;
          break;
        case 'progress':
          compareA = a.progress;
          compareB = b.progress;
          break;
        case 'matchPercentage':
          compareA = a.matchPercentage;
          compareB = b.matchPercentage;
          break;
        case 'addedDate':
          compareA = new Date(a.addedDate).getTime();
          compareB = new Date(b.addedDate).getTime();
          break;
        case 'lastUpdatedDate':
          compareA = new Date(a.lastUpdatedDate).getTime();
          compareB = new Date(b.lastUpdatedDate).getTime();
          break;
        default:
          return 0;
      }

      if (compareA < compareB) {
        return options.direction === 'asc' ? -1 : 1;
      }
      if (compareA > compareB) {
        return options.direction === 'asc' ? 1 : -1;
      }
      return 0;
    });

    return sorted;
  }

  // ===== VALIDATION =====

  /**
   * Validate an application
   */
  validateApplication(application: Application): ValidationResult {
    const errors: ValidationResult['errors'] = [];
    const warnings: ValidationResult['warnings'] = [];

    // Check required fields
    if (!application.schoolName || application.schoolName.trim() === '') {
      errors.push({
        field: 'schoolName',
        message: 'School name is required',
        code: 'MISSING_SCHOOL_NAME',
      });
    }

    if (!application.primaryDeadline) {
      errors.push({
        field: 'primaryDeadline',
        message: 'Primary deadline is required',
        code: 'MISSING_DEADLINE',
      });
    } else if (!isValidDeadline(application.primaryDeadline)) {
      errors.push({
        field: 'primaryDeadline',
        message: 'Invalid deadline format (must be YYYY-MM-DD)',
        code: 'INVALID_DEADLINE_FORMAT',
      });
    } else if (calculateDaysUntil(application.primaryDeadline) < 0) {
      warnings.push({
        field: 'primaryDeadline',
        message: 'Deadline has passed',
        code: 'DEADLINE_PASSED',
      });
    }

    // Check requirements
    if (!application.requirements || application.requirements.length === 0) {
      warnings.push({
        field: 'requirements',
        message: 'No requirements defined',
        code: 'NO_REQUIREMENTS',
      });
    }

    // Check if complete but not submitted
    if (
      isApplicationComplete(application) &&
      application.status !== ApplicationStatus.SUBMITTED &&
      application.status !== ApplicationStatus.READY_TO_SUBMIT
    ) {
      warnings.push({
        field: 'status',
        message: 'Application is complete but not marked as ready to submit',
        code: 'COMPLETE_NOT_READY',
      });
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Check if school name is a duplicate
   */
  isDuplicate(schoolName: string): boolean {
    return this.getAllApplications().some((app) =>
      areSchoolNamesSimilar(app.schoolName, schoolName)
    );
  }

  // ===== STATISTICS =====

  /**
   * Get application statistics
   */
  getStatistics(): ApplicationStatistics {
    const applications = this.getAllApplications();
    const total = applications.length;

    if (total === 0) {
      return {
        total: 0,
        byStatus: {} as Record<ApplicationStatus, number>,
        byClassification: { safety: 0, match: 0, possible: 0, reach: 0 },
        averageMatchPercentage: 0,
        averageProgress: 0,
        submitted: 0,
        pending: 0,
        completionRate: 0,
        essaysCompleted: 0,
        essayCompletionRate: 0,
        upcomingDeadlines: 0,
        overdueDeadlines: 0,
      };
    }

    // Count by status
    const byStatus: Partial<Record<ApplicationStatus, number>> = {};
    applications.forEach((app) => {
      byStatus[app.status] = (byStatus[app.status] || 0) + 1;
    });

    // Count by classification
    const byClassification = {
      safety: applications.filter((app) => app.classification.category === 'safety').length,
      match: applications.filter((app) => app.classification.category === 'match').length,
      possible: applications.filter((app) => app.classification.category === 'possible').length,
      reach: applications.filter((app) => app.classification.category === 'reach').length,
    };

    // Calculate averages
    const averageMatchPercentage =
      applications.reduce((sum, app) => sum + app.matchPercentage, 0) / total;
    const averageProgress =
      applications.reduce((sum, app) => sum + app.progress, 0) / total;

    // Count submitted/pending
    const submitted = applications.filter(
      (app) => app.status === ApplicationStatus.SUBMITTED
    ).length;
    const pending = total - submitted;

    // Calculate completion rate
    const completed = applications.filter((app) => isApplicationComplete(app)).length;
    const completionRate = (completed / total) * 100;

    // Essay stats
    const essaysCompleted = applications.filter(
      (app) => app.essayStatus === EssayStatus.COMPLETED
    ).length;
    const essayCompletionRate = (essaysCompleted / total) * 100;

    // Deadline stats
    const upcomingDeadlines = applications.filter(
      (app) => calculateDaysUntil(app.primaryDeadline) <= 30 && calculateDaysUntil(app.primaryDeadline) >= 0
    ).length;
    const overdueDeadlines = applications.filter(
      (app) => calculateDaysUntil(app.primaryDeadline) < 0
    ).length;

    return {
      total,
      byStatus: byStatus as Record<ApplicationStatus, number>,
      byClassification,
      averageMatchPercentage: Math.round(averageMatchPercentage),
      averageProgress: Math.round(averageProgress),
      submitted,
      pending,
      completionRate: Math.round(completionRate),
      essaysCompleted,
      essayCompletionRate: Math.round(essayCompletionRate),
      upcomingDeadlines,
      overdueDeadlines,
    };
  }

  /**
   * Get application summaries
   */
  getApplicationSummaries(): ApplicationSummary[] {
    return this.getAllApplications().map((app) => ({
      id: app.id,
      schoolName: app.schoolName,
      status: app.status,
      progress: app.progress,
      deadline: app.primaryDeadline,
      daysUntilDeadline: calculateDaysUntil(app.primaryDeadline),
      matchPercentage: app.matchPercentage,
      classification: app.classification,
    }));
  }

  // ===== EXPORT/IMPORT =====

  /**
   * Export applications to JSON string
   */
  exportApplications(): string {
    const exportData: ApplicationExportData = {
      version: '1.0.0',
      exportDate: new Date().toISOString(),
      applicationCount: this.applications.size,
      applications: this.getAllApplications(),
    };

    return JSON.stringify(exportData, null, 2);
  }

  /**
   * Import applications from JSON string
   */
  importApplications(jsonData: string): ApplicationImportResult {
    const result: ApplicationImportResult = {
      success: false,
      imported: 0,
      failed: 0,
      errors: [],
      applications: [],
    };

    try {
      const data: ApplicationExportData = JSON.parse(jsonData);

      if (!data.applications || !Array.isArray(data.applications)) {
        throw new Error('Invalid export format: missing applications array');
      }

      // Clear existing applications
      this.applications.clear();

      // Import each application
      data.applications.forEach((app, index) => {
        try {
          // Validate required fields
          if (!app.id || !app.schoolName || !app.primaryDeadline) {
            throw new Error('Missing required fields');
          }

          this.applications.set(app.id, app);
          result.imported++;
          result.applications.push(app);
        } catch (error) {
          result.failed++;
          result.errors.push({
            index,
            error: error instanceof Error ? error.message : 'Unknown error',
          });
        }
      });

      result.success = result.imported > 0;
    } catch (error) {
      result.errors.push({
        index: -1,
        error: error instanceof Error ? error.message : 'Parse error',
      });
    }

    return result;
  }

  // ===== UTILITY METHODS =====

  /**
   * Clear all applications
   */
  clearAll(): void {
    this.applications.clear();
  }

  /**
   * Get application count by status
   */
  getCountByStatus(status: ApplicationStatus): number {
    return this.getApplicationsByStatus(status).length;
  }

  /**
   * Get completion rate (percentage)
   */
  getCompletionRate(): number {
    const total = this.applications.size;
    if (total === 0) return 0;

    const completed = this.getAllApplications().filter((app) =>
      isApplicationComplete(app)
    ).length;

    return Math.round((completed / total) * 100);
  }
}
