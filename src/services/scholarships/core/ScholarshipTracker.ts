import { ScholarshipApplication, ScholarshipStatistics } from '../types';
import { storageAdapter } from '../../../lib/storage';

/**
 * ScholarshipTracker - Track scholarship applications
 */
export class ScholarshipTracker {
  private applications: ScholarshipApplication[] = [];
  private storageKey = 'pathwise-scholarship-apps';

  constructor() {
    this.loadFromStorage();
  }

  addApplication(data: Omit<ScholarshipApplication, 'id'>): ScholarshipApplication {
    const app: ScholarshipApplication = {
      ...data,
      id: `sch-app-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    };
    this.applications.push(app);
    this.saveToStorage();
    return app;
  }

  updateApplication(id: string, updates: Partial<ScholarshipApplication>): ScholarshipApplication | null {
    const app = this.applications.find(a => a.id === id);
    if (!app) return null;

    Object.assign(app, updates);
    this.saveToStorage();
    return app;
  }

  removeApplication(id: string): boolean {
    const index = this.applications.findIndex(a => a.id === id);
    if (index === -1) return false;

    this.applications.splice(index, 1);
    this.saveToStorage();
    return true;
  }

  getApplication(id: string): ScholarshipApplication | null {
    return this.applications.find(a => a.id === id) || null;
  }

  getAllApplications(): ScholarshipApplication[] {
    return [...this.applications];
  }

  getApplicationsByStatus(status: ScholarshipApplication['status']): ScholarshipApplication[] {
    return this.applications.filter(a => a.status === status);
  }

  getStatistics(): ScholarshipStatistics {
    const applied = this.applications.filter(a =>
      ['applying', 'submitted'].includes(a.status)
    ).length;

    const awarded = this.applications.filter(a => a.status === 'awarded');
    const totalAwardAmount = awarded.reduce((sum, a) => sum + (a.awardAmount || 0), 0);

    return {
      totalScholarships: this.applications.length,
      eligibleScholarships: 0,
      appliedScholarships: applied,
      awardedScholarships: awarded.length,
      totalAwardAmount,
      deadlinesUpcoming: 0,
      deadlinesOverdue: 0
    };
  }

  private saveToStorage(): void {
    try {
      storageAdapter.setItem(this.storageKey, JSON.stringify(this.applications));
    } catch (error) {
      console.error('Failed to save scholarship applications:', error);
    }
  }

  private loadFromStorage(): void {
    try {
      const data = storageAdapter.getItem(this.storageKey);
      if (data) {
        this.applications = JSON.parse(data).map((a: any) => ({
          ...a,
          appliedDate: a.appliedDate ? new Date(a.appliedDate) : undefined,
          submittedDate: a.submittedDate ? new Date(a.submittedDate) : undefined,
          resultDate: a.resultDate ? new Date(a.resultDate) : undefined
        }));
      }
    } catch (error) {
      console.error('Failed to load scholarship applications:', error);
    }
  }
}
