import {
  Milestone,
  TimelineEvent,
  UrgencyLevel,
  TimelineStatistics,
  MilestoneType
} from '../types';
import { storageAdapter } from '../../../lib/storage';

/**
 * TimelineManager - Manages application timeline and milestones
 */
export class TimelineManager {
  private milestones: Milestone[] = [];
  private storageKey = 'pathwise-timeline';

  constructor() {
    this.loadFromStorage();
  }

  /**
   * Add a new milestone
   */
  addMilestone(data: Omit<Milestone, 'id'>): Milestone {
    const milestone: Milestone = {
      ...data,
      id: `milestone-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    };

    this.milestones.push(milestone);
    this.saveToStorage();
    return milestone;
  }

  /**
   * Update a milestone
   */
  updateMilestone(id: string, updates: Partial<Milestone>): Milestone | null {
    const index = this.milestones.findIndex(m => m.id === id);
    if (index === -1) return null;

    this.milestones[index] = { ...this.milestones[index], ...updates };
    this.saveToStorage();
    return this.milestones[index];
  }

  /**
   * Remove a milestone
   */
  removeMilestone(id: string): boolean {
    const index = this.milestones.findIndex(m => m.id === id);
    if (index === -1) return false;

    this.milestones.splice(index, 1);
    this.saveToStorage();
    return true;
  }

  /**
   * Mark milestone as completed
   */
  completeMilestone(id: string): Milestone | null {
    const milestone = this.milestones.find(m => m.id === id);
    if (!milestone) return null;

    milestone.completed = true;
    milestone.completedDate = new Date();
    this.saveToStorage();
    return milestone;
  }

  /**
   * Get upcoming milestones within specified days
   */
  getUpcomingMilestones(days: number = 30): TimelineEvent[] {
    const now = new Date();
    const futureDate = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

    return this.milestones
      .filter(m => !m.completed)
      .map(m => this.createTimelineEvent(m, now))
      .filter(e => {
        if (e.isOverdue) return true; // Always show overdue
        return e.milestone.date <= futureDate;
      })
      .sort((a, b) => {
        // Overdue first, then by date
        if (a.isOverdue && !b.isOverdue) return -1;
        if (!a.isOverdue && b.isOverdue) return 1;
        return a.daysUntil - b.daysUntil;
      });
  }

  /**
   * Get overdue milestones
   */
  getOverdueMilestones(): TimelineEvent[] {
    const now = new Date();
    return this.milestones
      .filter(m => !m.completed)
      .map(m => this.createTimelineEvent(m, now))
      .filter(e => e.isOverdue)
      .sort((a, b) => (b.daysOverdue || 0) - (a.daysOverdue || 0));
  }

  /**
   * Get milestones by type
   */
  getMilestonesByType(type: MilestoneType): Milestone[] {
    return this.milestones.filter(m => m.type === type);
  }

  /**
   * Get milestones for specific school
   */
  getMilestonesForSchool(schoolId: string): Milestone[] {
    return this.milestones.filter(m => m.schoolId === schoolId);
  }

  /**
   * Get all milestones
   */
  getAllMilestones(): Milestone[] {
    return [...this.milestones];
  }

  /**
   * Get timeline statistics
   */
  getStatistics(): TimelineStatistics {
    const now = new Date();
    const events = this.milestones.map(m => this.createTimelineEvent(m, now));

    const completed = this.milestones.filter(m => m.completed).length;
    const overdue = events.filter(e => e.isOverdue && !e.milestone.completed).length;
    const critical = events.filter(e => e.urgencyLevel === 'critical' && !e.isOverdue && !e.milestone.completed).length;
    const upcoming = events.filter(e => !e.isOverdue && !e.milestone.completed).length;

    const nextDeadline = events
      .filter(e => !e.isOverdue && !e.milestone.completed)
      .sort((a, b) => a.daysUntil - b.daysUntil)[0];

    return {
      totalMilestones: this.milestones.length,
      completedMilestones: completed,
      upcomingMilestones: upcoming,
      overdueMilestones: overdue,
      criticalMilestones: critical,
      nextDeadline,
      completionRate: this.milestones.length > 0 ? completed / this.milestones.length : 0
    };
  }

  /**
   * Clear all milestones
   */
  clearAllMilestones(): void {
    this.milestones = [];
    this.saveToStorage();
  }

  /**
   * Create timeline event from milestone
   */
  private createTimelineEvent(milestone: Milestone, now: Date): TimelineEvent {
    const deadline = milestone.deadline || milestone.date;
    const msUntil = deadline.getTime() - now.getTime();
    const daysUntil = Math.ceil(msUntil / (1000 * 60 * 60 * 24));
    const isOverdue = daysUntil < 0;
    const isToday = daysUntil === 0;

    return {
      id: milestone.id,
      milestone,
      daysUntil: Math.abs(daysUntil),
      daysOverdue: isOverdue ? Math.abs(daysUntil) : undefined,
      isOverdue,
      isToday,
      urgencyLevel: this.calculateUrgency(daysUntil, isOverdue),
      urgencyMessage: this.getUrgencyMessage(daysUntil, isOverdue, milestone.type)
    };
  }

  /**
   * Calculate urgency level based on days until deadline
   */
  private calculateUrgency(daysUntil: number, isOverdue: boolean): UrgencyLevel {
    if (isOverdue) return 'critical';
    if (daysUntil === 0) return 'critical';
    if (daysUntil <= 3) return 'critical';
    if (daysUntil <= 7) return 'high';
    if (daysUntil <= 14) return 'medium';
    return 'low';
  }

  /**
   * Get urgency message
   */
  private getUrgencyMessage(daysUntil: number, isOverdue: boolean, type: MilestoneType): string {
    if (isOverdue) {
      const days = Math.abs(daysUntil);
      return `Overdue by ${days} ${days === 1 ? 'day' : 'days'}!`;
    }

    if (daysUntil === 0) return 'Due today!';
    if (daysUntil === 1) return 'Due tomorrow!';
    if (daysUntil <= 3) return `Due in ${daysUntil} days - urgent!`;
    if (daysUntil <= 7) return `Due in ${daysUntil} days`;
    if (daysUntil <= 14) return `Due in ${daysUntil} days`;
    if (daysUntil <= 30) return `Due in ${daysUntil} days`;

    // For far future, show date instead
    return `Coming up`;
  }

  /**
   * Save to localStorage
   */
  private saveToStorage(): void {
    try {
      storageAdapter.setItem(this.storageKey, JSON.stringify(this.milestones));
    } catch (error) {
      console.error('Failed to save timeline to storage:', error);
    }
  }

  /**
   * Load from localStorage
   */
  private loadFromStorage(): void {
    try {
      const data = storageAdapter.getItem(this.storageKey);
      if (data) {
        const parsed = JSON.parse(data);
        // Convert date strings back to Date objects
        this.milestones = parsed.map((m: any) => ({
          ...m,
          date: new Date(m.date),
          deadline: m.deadline ? new Date(m.deadline) : undefined,
          completedDate: m.completedDate ? new Date(m.completedDate) : undefined,
          reminders: m.reminders?.map((r: string) => new Date(r))
        }));
      }
    } catch (error) {
      console.error('Failed to load timeline from storage:', error);
      this.milestones = [];
    }
  }
}
