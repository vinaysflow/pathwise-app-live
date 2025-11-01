/**
 * EssayManager
 *
 * Manages application essays with status tracking and word count validation.
 * Handles essay creation, updates, draft tracking, and completion status.
 */

import type {
  Application,
  Essay,
  EssayStatus,
} from '../types';
import { ApplicationError, ApplicationErrorCodes } from '../types';
import { generateId } from '../utils';

/**
 * Essay Statistics
 */
export interface EssayStatistics {
  total: number;
  notStarted: number;
  inProgress: number;
  completed: number;
  completionRate: number;
  totalDrafts: number;
  averageDrafts: number;
  totalWordCount: number;
  averageWordCount: number;
  withinWordLimit: number;
  overWordLimit: number;
  underWordLimit: number;
}

/**
 * Essay Query Options
 */
export interface EssayQueryOptions {
  status?: EssayStatus;
  type?: 'personal' | 'supplemental';
  searchTerm?: string;
}

/**
 * Essay Validation Result
 */
export interface EssayValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  wordCountStatus: 'ok' | 'over' | 'under' | 'unknown';
}

/**
 * EssayManager Class
 *
 * Provides centralized management of application essays.
 */
export class EssayManager {
  private applications: Map<string, Application>;

  constructor(applications: Map<string, Application>) {
    this.applications = applications;
  }

  /**
   * Add an essay to an application
   */
  addEssay(
    applicationId: string,
    essay: Omit<Essay, 'id' | 'status' | 'draftCount' | 'lastUpdated'>
  ): Essay {
    const app = this.applications.get(applicationId);
    if (!app) {
      throw new ApplicationError(
        `Application ${applicationId} not found`,
        ApplicationErrorCodes.APPLICATION_NOT_FOUND
      );
    }

    const newEssay: Essay = {
      id: generateId(),
      status: EssayStatus.NOT_STARTED,
      draftCount: 0,
      lastUpdated: new Date().toISOString(),
      ...essay,
    };

    app.essays.push(newEssay);
    return newEssay;
  }

  /**
   * Update an essay
   */
  updateEssay(
    applicationId: string,
    essayId: string,
    updates: Partial<Omit<Essay, 'id'>>
  ): Essay {
    const app = this.applications.get(applicationId);
    if (!app) {
      throw new ApplicationError(
        `Application ${applicationId} not found`,
        ApplicationErrorCodes.APPLICATION_NOT_FOUND
      );
    }

    const essay = app.essays.find((e) => e.id === essayId);
    if (!essay) {
      throw new ApplicationError(
        `Essay ${essayId} not found`,
        ApplicationErrorCodes.APPLICATION_NOT_FOUND
      );
    }

    // Update fields
    Object.assign(essay, updates);
    essay.lastUpdated = new Date().toISOString();

    // If marking as completed, set submittedDate
    if (updates.status === EssayStatus.COMPLETED && !essay.submittedDate) {
      essay.submittedDate = new Date().toISOString();
    }

    return essay;
  }

  /**
   * Remove an essay
   */
  removeEssay(applicationId: string, essayId: string): boolean {
    const app = this.applications.get(applicationId);
    if (!app) {
      throw new ApplicationError(
        `Application ${applicationId} not found`,
        ApplicationErrorCodes.APPLICATION_NOT_FOUND
      );
    }

    const index = app.essays.findIndex((e) => e.id === essayId);
    if (index === -1) {
      return false;
    }

    app.essays.splice(index, 1);
    return true;
  }

  /**
   * Update essay status
   */
  updateEssayStatus(
    applicationId: string,
    essayId: string,
    status: EssayStatus
  ): Essay {
    return this.updateEssay(applicationId, essayId, { status });
  }

  /**
   * Update essay content and word count
   */
  updateEssayContent(
    applicationId: string,
    essayId: string,
    content: string
  ): Essay {
    const wordCount = this.calculateWordCount(content);
    return this.updateEssay(applicationId, essayId, {
      content,
      wordCount,
      status: EssayStatus.IN_PROGRESS,
    });
  }

  /**
   * Increment draft count
   */
  incrementDraftCount(applicationId: string, essayId: string): Essay {
    const essay = this.getEssay(applicationId, essayId);
    if (!essay) {
      throw new ApplicationError(
        `Essay ${essayId} not found`,
        ApplicationErrorCodes.APPLICATION_NOT_FOUND
      );
    }

    return this.updateEssay(applicationId, essayId, {
      draftCount: essay.draftCount + 1,
    });
  }

  /**
   * Mark essay as completed
   */
  completeEssay(applicationId: string, essayId: string): Essay {
    return this.updateEssay(applicationId, essayId, {
      status: EssayStatus.COMPLETED,
      submittedDate: new Date().toISOString(),
    });
  }

  /**
   * Get all essays for an application
   */
  getEssays(
    applicationId: string,
    options?: EssayQueryOptions
  ): Essay[] {
    const app = this.applications.get(applicationId);
    if (!app) {
      throw new ApplicationError(
        `Application ${applicationId} not found`,
        ApplicationErrorCodes.APPLICATION_NOT_FOUND
      );
    }

    let essays = app.essays;

    // Filter by status
    if (options?.status !== undefined) {
      essays = essays.filter((e) => e.status === options.status);
    }

    // Filter by type
    if (options?.type !== undefined) {
      essays = essays.filter((e) => e.type === options.type);
    }

    // Filter by search term
    if (options?.searchTerm) {
      const term = options.searchTerm.toLowerCase();
      essays = essays.filter((e) =>
        e.prompt.toLowerCase().includes(term) ||
        e.content?.toLowerCase().includes(term)
      );
    }

    return essays;
  }

  /**
   * Get a single essay
   */
  getEssay(applicationId: string, essayId: string): Essay | null {
    const app = this.applications.get(applicationId);
    if (!app) {
      return null;
    }

    return app.essays.find((e) => e.id === essayId) || null;
  }

  /**
   * Calculate word count from text
   */
  calculateWordCount(text: string): number {
    if (!text || text.trim().length === 0) {
      return 0;
    }

    // Split by whitespace and filter out empty strings
    const words = text.trim().split(/\s+/).filter((word) => word.length > 0);
    return words.length;
  }

  /**
   * Validate essay word count
   */
  validateEssay(applicationId: string, essayId: string): EssayValidationResult {
    const essay = this.getEssay(applicationId, essayId);
    if (!essay) {
      return {
        valid: false,
        errors: ['Essay not found'],
        warnings: [],
        wordCountStatus: 'unknown',
      };
    }

    const errors: string[] = [];
    const warnings: string[] = [];
    let wordCountStatus: 'ok' | 'over' | 'under' | 'unknown' = 'unknown';

    // Check if essay has content
    if (!essay.content || essay.content.trim().length === 0) {
      warnings.push('Essay has no content');
      wordCountStatus = 'unknown';
    } else if (essay.wordCount !== undefined) {
      // Check word count limits
      if (essay.wordCountMin !== undefined && essay.wordCount < essay.wordCountMin) {
        errors.push(
          `Essay is under minimum word count (${essay.wordCount}/${essay.wordCountMin})`
        );
        wordCountStatus = 'under';
      } else if (essay.wordCountMax !== undefined && essay.wordCount > essay.wordCountMax) {
        errors.push(
          `Essay exceeds maximum word count (${essay.wordCount}/${essay.wordCountMax})`
        );
        wordCountStatus = 'over';
      } else {
        wordCountStatus = 'ok';
      }

      // Warning for getting close to limits
      if (essay.wordCountMax !== undefined) {
        const percentOfMax = (essay.wordCount / essay.wordCountMax) * 100;
        if (percentOfMax > 95 && percentOfMax <= 100) {
          warnings.push('Essay is close to maximum word count');
        }
      }
    }

    // Check if completed essays have content
    if (essay.status === EssayStatus.COMPLETED && (!essay.content || essay.content.trim().length === 0)) {
      errors.push('Completed essay must have content');
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      wordCountStatus,
    };
  }

  /**
   * Get essay statistics for an application
   */
  getStatistics(applicationId: string): EssayStatistics {
    const app = this.applications.get(applicationId);
    if (!app) {
      throw new ApplicationError(
        `Application ${applicationId} not found`,
        ApplicationErrorCodes.APPLICATION_NOT_FOUND
      );
    }

    const essays = app.essays;
    const total = essays.length;
    const notStarted = essays.filter((e) => e.status === EssayStatus.NOT_STARTED).length;
    const inProgress = essays.filter((e) => e.status === EssayStatus.IN_PROGRESS).length;
    const completed = essays.filter((e) => e.status === EssayStatus.COMPLETED).length;
    const totalDrafts = essays.reduce((sum, e) => sum + e.draftCount, 0);
    const essaysWithWordCount = essays.filter((e) => e.wordCount !== undefined);
    const totalWordCount = essaysWithWordCount.reduce((sum, e) => sum + (e.wordCount || 0), 0);

    let withinWordLimit = 0;
    let overWordLimit = 0;
    let underWordLimit = 0;

    essays.forEach((essay) => {
      const validation = this.validateEssay(applicationId, essay.id);
      if (validation.wordCountStatus === 'ok') {
        withinWordLimit++;
      } else if (validation.wordCountStatus === 'over') {
        overWordLimit++;
      } else if (validation.wordCountStatus === 'under') {
        underWordLimit++;
      }
    });

    return {
      total,
      notStarted,
      inProgress,
      completed,
      completionRate: total > 0 ? (completed / total) * 100 : 0,
      totalDrafts,
      averageDrafts: total > 0 ? totalDrafts / total : 0,
      totalWordCount,
      averageWordCount: essaysWithWordCount.length > 0 ? totalWordCount / essaysWithWordCount.length : 0,
      withinWordLimit,
      overWordLimit,
      underWordLimit,
    };
  }

  /**
   * Get incomplete essays
   */
  getIncompleteEssays(applicationId: string): Essay[] {
    return this.getEssays(applicationId).filter(
      (e) => e.status !== EssayStatus.COMPLETED
    );
  }

  /**
   * Get recently updated essays (last N days)
   */
  getRecentlyUpdatedEssays(
    applicationId: string,
    days: number = 7
  ): Essay[] {
    const essays = this.getEssays(applicationId);
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    return essays.filter((e) => {
      if (!e.lastUpdated) {
        return false;
      }
      return new Date(e.lastUpdated) >= cutoffDate;
    });
  }

  /**
   * Check if all essays are completed
   */
  areAllEssaysComplete(applicationId: string): boolean {
    const stats = this.getStatistics(applicationId);
    return stats.total === stats.completed;
  }
}
