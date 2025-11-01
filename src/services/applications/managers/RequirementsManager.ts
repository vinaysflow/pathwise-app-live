/**
 * RequirementsManager
 *
 * Manages application requirements/documents with completion tracking.
 * Handles requirement creation, updates, completion status, and progress calculations.
 */

import type {
  Application,
  ApplicationRequirement,
} from '../types';
import { ApplicationError, ApplicationErrorCodes } from '../types';
import { generateId } from '../utils';

/**
 * Requirement Statistics
 */
export interface RequirementStatistics {
  total: number;
  completed: number;
  required: number;
  optional: number;
  requiredCompleted: number;
  optionalCompleted: number;
  completionRate: number;
  requiredCompletionRate: number;
}

/**
 * Requirement Query Options
 */
export interface RequirementQueryOptions {
  completed?: boolean;
  required?: boolean;
  searchTerm?: string;
}

/**
 * RequirementsManager Class
 *
 * Provides centralized management of application requirements.
 */
export class RequirementsManager {
  private applications: Map<string, Application>;

  constructor(applications: Map<string, Application>) {
    this.applications = applications;
  }

  /**
   * Add a requirement to an application
   */
  addRequirement(
    applicationId: string,
    requirement: Omit<ApplicationRequirement, 'id' | 'completed' | 'completedDate'>
  ): ApplicationRequirement {
    const app = this.applications.get(applicationId);
    if (!app) {
      throw new ApplicationError(
        `Application ${applicationId} not found`,
        ApplicationErrorCodes.APPLICATION_NOT_FOUND
      );
    }

    const newRequirement: ApplicationRequirement = {
      id: generateId(),
      completed: false,
      ...requirement,
    };

    app.requirements.push(newRequirement);
    return newRequirement;
  }

  /**
   * Update a requirement
   */
  updateRequirement(
    applicationId: string,
    requirementId: string,
    updates: Partial<Omit<ApplicationRequirement, 'id'>>
  ): ApplicationRequirement {
    const app = this.applications.get(applicationId);
    if (!app) {
      throw new ApplicationError(
        `Application ${applicationId} not found`,
        ApplicationErrorCodes.APPLICATION_NOT_FOUND
      );
    }

    const requirement = app.requirements.find((r) => r.id === requirementId);
    if (!requirement) {
      throw new ApplicationError(
        `Requirement ${requirementId} not found`,
        ApplicationErrorCodes.APPLICATION_NOT_FOUND
      );
    }

    // Update fields
    Object.assign(requirement, updates);

    // If marking as completed, set completedDate
    if (updates.completed === true && !requirement.completedDate) {
      requirement.completedDate = new Date().toISOString();
    }

    // If marking as not completed, clear completedDate
    if (updates.completed === false) {
      delete requirement.completedDate;
    }

    return requirement;
  }

  /**
   * Remove a requirement
   */
  removeRequirement(applicationId: string, requirementId: string): boolean {
    const app = this.applications.get(applicationId);
    if (!app) {
      throw new ApplicationError(
        `Application ${applicationId} not found`,
        ApplicationErrorCodes.APPLICATION_NOT_FOUND
      );
    }

    const index = app.requirements.findIndex((r) => r.id === requirementId);
    if (index === -1) {
      return false;
    }

    app.requirements.splice(index, 1);
    return true;
  }

  /**
   * Mark a requirement as completed
   */
  completeRequirement(
    applicationId: string,
    requirementId: string,
    notes?: string
  ): ApplicationRequirement {
    return this.updateRequirement(applicationId, requirementId, {
      completed: true,
      completedDate: new Date().toISOString(),
      notes,
    });
  }

  /**
   * Mark a requirement as not completed
   */
  uncompleteRequirement(
    applicationId: string,
    requirementId: string
  ): ApplicationRequirement {
    return this.updateRequirement(applicationId, requirementId, {
      completed: false,
      completedDate: undefined,
    });
  }

  /**
   * Get all requirements for an application
   */
  getRequirements(
    applicationId: string,
    options?: RequirementQueryOptions
  ): ApplicationRequirement[] {
    const app = this.applications.get(applicationId);
    if (!app) {
      throw new ApplicationError(
        `Application ${applicationId} not found`,
        ApplicationErrorCodes.APPLICATION_NOT_FOUND
      );
    }

    let requirements = app.requirements;

    // Filter by completed status
    if (options?.completed !== undefined) {
      requirements = requirements.filter((r) => r.completed === options.completed);
    }

    // Filter by required status
    if (options?.required !== undefined) {
      requirements = requirements.filter((r) => r.required === options.required);
    }

    // Filter by search term
    if (options?.searchTerm) {
      const term = options.searchTerm.toLowerCase();
      requirements = requirements.filter((r) =>
        r.name.toLowerCase().includes(term) ||
        r.notes?.toLowerCase().includes(term)
      );
    }

    return requirements;
  }

  /**
   * Get a single requirement
   */
  getRequirement(applicationId: string, requirementId: string): ApplicationRequirement | null {
    const app = this.applications.get(applicationId);
    if (!app) {
      return null;
    }

    return app.requirements.find((r) => r.id === requirementId) || null;
  }

  /**
   * Get requirement statistics for an application
   */
  getStatistics(applicationId: string): RequirementStatistics {
    const app = this.applications.get(applicationId);
    if (!app) {
      throw new ApplicationError(
        `Application ${applicationId} not found`,
        ApplicationErrorCodes.APPLICATION_NOT_FOUND
      );
    }

    const requirements = app.requirements;
    const total = requirements.length;
    const completed = requirements.filter((r) => r.completed).length;
    const required = requirements.filter((r) => r.required).length;
    const optional = requirements.filter((r) => !r.required).length;
    const requiredCompleted = requirements.filter((r) => r.required && r.completed).length;
    const optionalCompleted = requirements.filter((r) => !r.required && r.completed).length;

    return {
      total,
      completed,
      required,
      optional,
      requiredCompleted,
      optionalCompleted,
      completionRate: total > 0 ? (completed / total) * 100 : 0,
      requiredCompletionRate: required > 0 ? (requiredCompleted / required) * 100 : 0,
    };
  }

  /**
   * Check if all required requirements are completed
   */
  areRequiredRequirementsComplete(applicationId: string): boolean {
    const stats = this.getStatistics(applicationId);
    return stats.required === stats.requiredCompleted;
  }

  /**
   * Check if all requirements (required + optional) are completed
   */
  areAllRequirementsComplete(applicationId: string): boolean {
    const stats = this.getStatistics(applicationId);
    return stats.total === stats.completed;
  }

  /**
   * Get incomplete required requirements
   */
  getIncompleteRequiredRequirements(applicationId: string): ApplicationRequirement[] {
    return this.getRequirements(applicationId, { completed: false, required: true });
  }

  /**
   * Get recently completed requirements (last N days)
   */
  getRecentlyCompletedRequirements(
    applicationId: string,
    days: number = 7
  ): ApplicationRequirement[] {
    const app = this.applications.get(applicationId);
    if (!app) {
      return [];
    }

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    return app.requirements.filter((r) => {
      if (!r.completed || !r.completedDate) {
        return false;
      }
      return new Date(r.completedDate) >= cutoffDate;
    });
  }

  /**
   * Bulk update requirements
   */
  bulkUpdateRequirements(
    applicationId: string,
    requirementIds: string[],
    updates: Partial<Omit<ApplicationRequirement, 'id'>>
  ): ApplicationRequirement[] {
    const updatedRequirements: ApplicationRequirement[] = [];

    for (const requirementId of requirementIds) {
      try {
        const updated = this.updateRequirement(applicationId, requirementId, updates);
        updatedRequirements.push(updated);
      } catch (error) {
        // Skip failed updates
        console.error(`Failed to update requirement ${requirementId}:`, error);
      }
    }

    return updatedRequirements;
  }

  /**
   * Bulk complete requirements
   */
  bulkCompleteRequirements(
    applicationId: string,
    requirementIds: string[]
  ): ApplicationRequirement[] {
    return this.bulkUpdateRequirements(applicationId, requirementIds, {
      completed: true,
      completedDate: new Date().toISOString(),
    });
  }
}
