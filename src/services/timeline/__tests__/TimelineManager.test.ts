import { TimelineManager } from '../core/TimelineManager';

describe('TimelineManager', () => {
  let manager: TimelineManager;

  beforeEach(() => {
    manager = new TimelineManager();
    manager.clearAllMilestones();
  });

  describe('Milestone Management', () => {
    it('should add milestone', () => {
      const milestone = manager.addMilestone({
        type: 'test',
        title: 'SAT Test',
        date: new Date('2025-12-01'),
        completed: false
      });

      expect(milestone.id).toBeDefined();
      expect(milestone.title).toBe('SAT Test');
    });

    it('should update milestone', () => {
      const milestone = manager.addMilestone({
        type: 'application',
        title: 'Stanford Application',
        date: new Date('2025-11-01'),
        completed: false
      });

      const updated = manager.updateMilestone(milestone.id, { title: 'Stanford Early Decision' });
      expect(updated?.title).toBe('Stanford Early Decision');
    });

    it('should remove milestone', () => {
      const milestone = manager.addMilestone({
        type: 'test',
        title: 'ACT Test',
        date: new Date('2025-12-15'),
        completed: false
      });

      const result = manager.removeMilestone(milestone.id);
      expect(result).toBe(true);
      expect(manager.getAllMilestones()).toHaveLength(0);
    });

    it('should complete milestone', () => {
      const milestone = manager.addMilestone({
        type: 'test',
        title: 'SAT Test',
        date: new Date('2025-12-01'),
        completed: false
      });

      const completed = manager.completeMilestone(milestone.id);
      expect(completed?.completed).toBe(true);
      expect(completed?.completedDate).toBeDefined();
    });

    it('should return null when updating non-existent milestone', () => {
      const updated = manager.updateMilestone('non-existent', { title: 'New Title' });
      expect(updated).toBeNull();
    });

    it('should return false when removing non-existent milestone', () => {
      const result = manager.removeMilestone('non-existent');
      expect(result).toBe(false);
    });

    it('should return null when completing non-existent milestone', () => {
      const completed = manager.completeMilestone('non-existent');
      expect(completed).toBeNull();
    });
  });

  describe('Upcoming Milestones', () => {
    it('should get upcoming milestones within 30 days', () => {
      const future = new Date();
      future.setDate(future.getDate() + 15);

      manager.addMilestone({
        type: 'application',
        title: 'App 1',
        date: future,
        completed: false
      });

      const upcoming = manager.getUpcomingMilestones(30);
      expect(upcoming.length).toBe(1);
      expect(upcoming[0].milestone.title).toBe('App 1');
    });

    it('should not include completed milestones', () => {
      const future = new Date();
      future.setDate(future.getDate() + 10);

      const milestone = manager.addMilestone({
        type: 'test',
        title: 'Completed Test',
        date: future,
        completed: false
      });

      manager.completeMilestone(milestone.id);

      const upcoming = manager.getUpcomingMilestones(30);
      expect(upcoming.length).toBe(0);
    });

    it('should sort by urgency (overdue first)', () => {
      const past = new Date();
      past.setDate(past.getDate() - 5);

      const future = new Date();
      future.setDate(future.getDate() + 10);

      manager.addMilestone({ type: 'test', title: 'Future', date: future, completed: false });
      manager.addMilestone({ type: 'test', title: 'Overdue', date: past, completed: false });

      const upcoming = manager.getUpcomingMilestones(30);
      expect(upcoming[0].milestone.title).toBe('Overdue');
      expect(upcoming[0].isOverdue).toBe(true);
    });

    it('should not include milestones beyond the specified days', () => {
      const farFuture = new Date();
      farFuture.setDate(farFuture.getDate() + 60);

      manager.addMilestone({
        type: 'test',
        title: 'Far Future',
        date: farFuture,
        completed: false
      });

      const upcoming = manager.getUpcomingMilestones(30);
      expect(upcoming.length).toBe(0);
    });
  });

  describe('Overdue Milestones', () => {
    it('should identify overdue milestones', () => {
      const past = new Date();
      past.setDate(past.getDate() - 3);

      manager.addMilestone({
        type: 'application',
        title: 'Overdue App',
        date: past,
        completed: false
      });

      const overdue = manager.getOverdueMilestones();
      expect(overdue.length).toBe(1);
      expect(overdue[0].isOverdue).toBe(true);
      expect(overdue[0].daysOverdue).toBe(3);
    });

    it('should not include completed milestones in overdue', () => {
      const past = new Date();
      past.setDate(past.getDate() - 5);

      const milestone = manager.addMilestone({
        type: 'test',
        title: 'Completed Overdue',
        date: past,
        completed: false
      });

      manager.completeMilestone(milestone.id);

      const overdue = manager.getOverdueMilestones();
      expect(overdue.length).toBe(0);
    });

    it('should sort overdue by most overdue first', () => {
      const past1 = new Date();
      past1.setDate(past1.getDate() - 10);

      const past2 = new Date();
      past2.setDate(past2.getDate() - 3);

      manager.addMilestone({ type: 'test', title: 'Overdue 1', date: past1, completed: false });
      manager.addMilestone({ type: 'test', title: 'Overdue 2', date: past2, completed: false });

      const overdue = manager.getOverdueMilestones();
      expect(overdue[0].milestone.title).toBe('Overdue 1');
      expect(overdue[0].daysOverdue).toBe(10);
    });
  });

  describe('Milestone Filtering', () => {
    it('should get milestones by type', () => {
      manager.addMilestone({ type: 'test', title: 'Test 1', date: new Date(), completed: false });
      manager.addMilestone({ type: 'application', title: 'App 1', date: new Date(), completed: false });
      manager.addMilestone({ type: 'test', title: 'Test 2', date: new Date(), completed: false });

      const tests = manager.getMilestonesByType('test');
      expect(tests.length).toBe(2);
      expect(tests.every(m => m.type === 'test')).toBe(true);
    });

    it('should get milestones for specific school', () => {
      manager.addMilestone({
        type: 'application',
        title: 'Stanford App',
        date: new Date(),
        completed: false,
        schoolId: 'stanford-001'
      });

      manager.addMilestone({
        type: 'application',
        title: 'MIT App',
        date: new Date(),
        completed: false,
        schoolId: 'mit-001'
      });

      const stanfordMilestones = manager.getMilestonesForSchool('stanford-001');
      expect(stanfordMilestones.length).toBe(1);
      expect(stanfordMilestones[0].title).toBe('Stanford App');
    });
  });

  describe('Statistics', () => {
    it('should calculate statistics correctly', () => {
      const future = new Date();
      future.setDate(future.getDate() + 10);

      manager.addMilestone({ type: 'test', title: 'M1', date: future, completed: false });
      manager.addMilestone({ type: 'test', title: 'M2', date: future, completed: false });

      const m3 = manager.addMilestone({ type: 'test', title: 'M3', date: future, completed: false });
      manager.completeMilestone(m3.id);

      const stats = manager.getStatistics();
      expect(stats.totalMilestones).toBe(3);
      expect(stats.completedMilestones).toBe(1);
      expect(stats.upcomingMilestones).toBe(2);
      expect(stats.completionRate).toBeCloseTo(0.333, 2);
    });

    it('should count overdue milestones in statistics', () => {
      const past = new Date();
      past.setDate(past.getDate() - 5);

      manager.addMilestone({ type: 'test', title: 'Overdue', date: past, completed: false });

      const stats = manager.getStatistics();
      expect(stats.overdueMilestones).toBe(1);
    });

    it('should identify next deadline', () => {
      const near = new Date();
      near.setDate(near.getDate() + 5);

      const far = new Date();
      far.setDate(far.getDate() + 20);

      manager.addMilestone({ type: 'test', title: 'Near', date: near, completed: false });
      manager.addMilestone({ type: 'test', title: 'Far', date: far, completed: false });

      const stats = manager.getStatistics();
      expect(stats.nextDeadline?.milestone.title).toBe('Near');
    });

    it('should handle empty milestones list', () => {
      const stats = manager.getStatistics();
      expect(stats.totalMilestones).toBe(0);
      expect(stats.completionRate).toBe(0);
      expect(stats.nextDeadline).toBeUndefined();
    });
  });

  describe('Urgency Levels', () => {
    it('should mark overdue as critical', () => {
      const past = new Date();
      past.setDate(past.getDate() - 1);

      manager.addMilestone({ type: 'test', title: 'Overdue', date: past, completed: false });

      const events = manager.getUpcomingMilestones(30);
      expect(events[0].urgencyLevel).toBe('critical');
    });

    it('should mark today as critical', () => {
      const today = new Date();

      manager.addMilestone({ type: 'test', title: 'Today', date: today, completed: false });

      const events = manager.getUpcomingMilestones(30);
      expect(events[0].urgencyLevel).toBe('critical');
      expect(events[0].isToday).toBe(true);
    });

    it('should mark within 3 days as critical', () => {
      const soon = new Date();
      soon.setDate(soon.getDate() + 2);

      manager.addMilestone({ type: 'test', title: 'Soon', date: soon, completed: false });

      const events = manager.getUpcomingMilestones(30);
      expect(events[0].urgencyLevel).toBe('critical');
    });

    it('should mark within 7 days as high', () => {
      const soon = new Date();
      soon.setDate(soon.getDate() + 5);

      manager.addMilestone({ type: 'test', title: 'Soon', date: soon, completed: false });

      const events = manager.getUpcomingMilestones(30);
      expect(events[0].urgencyLevel).toBe('high');
    });

    it('should mark within 14 days as medium', () => {
      const soon = new Date();
      soon.setDate(soon.getDate() + 10);

      manager.addMilestone({ type: 'test', title: 'Soon', date: soon, completed: false });

      const events = manager.getUpcomingMilestones(30);
      expect(events[0].urgencyLevel).toBe('medium');
    });

    it('should mark beyond 14 days as low', () => {
      const later = new Date();
      later.setDate(later.getDate() + 20);

      manager.addMilestone({ type: 'test', title: 'Later', date: later, completed: false });

      const events = manager.getUpcomingMilestones(30);
      expect(events[0].urgencyLevel).toBe('low');
    });
  });
});
