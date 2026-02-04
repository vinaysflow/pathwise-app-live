import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { IndiaAlertsService } from '../IndiaAlertsService';
import { TimelineManager } from '../../timeline/core/TimelineManager';
import { NotificationsService } from '../../notifications/NotificationsService';

vi.mock('../../notifications/NotificationsService', () => ({
  NotificationsService: {
    createNotification: vi.fn().mockResolvedValue({}),
  },
}));

describe('IndiaAlertsService', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-15T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('should build alerts from test milestones and application deadlines', async () => {
    const manager = new TimelineManager();
    manager.clearAllMilestones();
    manager.addMilestone({
      type: 'test',
      title: 'TOEFL Test Date',
      description: 'TOEFL test day.',
      date: new Date('2026-01-18T12:00:00Z'),
      completed: false,
      notes: 'india:test:toefl:test',
    });

    const alerts = await IndiaAlertsService.buildAlerts({
      userId: 'test-user-123',
      applications: [
        { schoolName: 'Test School', deadline: '2026-01-18T00:00:00Z' },
      ],
    });

    expect(alerts.length).toBeGreaterThan(0);
    expect(alerts.some(alert => alert.priority === 'urgent')).toBe(true);
    expect(NotificationsService.createNotification).not.toHaveBeenCalled();
  });

  it('should emit notifications for authenticated users', async () => {
    const manager = new TimelineManager();
    manager.clearAllMilestones();
    manager.addMilestone({
      type: 'test',
      title: 'SAT Test Date',
      description: 'SAT test day.',
      date: new Date('2026-01-18T12:00:00Z'),
      completed: false,
      notes: 'india:test:sat:test',
    });

    await IndiaAlertsService.buildAlerts({
      userId: 'user-1',
      applications: [
        { schoolName: 'Test School', deadline: '2026-01-18T00:00:00Z' },
      ],
    });

    expect(NotificationsService.createNotification).toHaveBeenCalled();
  });
});
