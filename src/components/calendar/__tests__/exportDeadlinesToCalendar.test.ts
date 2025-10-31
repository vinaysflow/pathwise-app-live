/**
 * exportDeadlinesToCalendar Utility Tests
 *
 * Tests for the iCal export functionality
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { exportDeadlinesToCalendar } from '../exportDeadlinesToCalendar';
import type { Deadline } from '../CalendarIntegration.types';

// Mock DOM APIs
global.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
global.URL.revokeObjectURL = vi.fn();

describe('exportDeadlinesToCalendar', () => {
  let mockLink: HTMLAnchorElement;
  let appendChildSpy: any;
  let removeChildSpy: any;
  let clickSpy: any;

  beforeEach(() => {
    // Reset mocks
    vi.clearAllMocks();

    // Mock document methods
    mockLink = {
      href: '',
      download: '',
      click: vi.fn()
    } as any;

    clickSpy = mockLink.click;

    appendChildSpy = vi.spyOn(document.body, 'appendChild').mockImplementation(() => mockLink);
    removeChildSpy = vi.spyOn(document.body, 'removeChild').mockImplementation(() => mockLink);
    vi.spyOn(document, 'createElement').mockReturnValue(mockLink);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Basic Functionality', () => {
    it('returns true on successful export', async () => {
      const deadlines: Deadline[] = [{
        school: 'Test University',
        type: 'Early Decision',
        date: '2025-11-01',
        description: 'Test deadline',
        priority: 'high'
      }];

      const result = await exportDeadlinesToCalendar(deadlines);

      expect(result).toBe(true);
    });

    it('returns false on error', async () => {
      const deadlines: Deadline[] = [{
        school: 'Test University',
        type: 'Early Decision',
        date: '2025-11-01',
        description: 'Test deadline',
        priority: 'high'
      }];

      // Force an error by making createElement throw
      vi.spyOn(document, 'createElement').mockImplementation(() => {
        throw new Error('Mock error');
      });

      const result = await exportDeadlinesToCalendar(deadlines);

      expect(result).toBe(false);
    });

    it('creates a blob with correct MIME type', async () => {
      const deadlines: Deadline[] = [{
        school: 'Test University',
        type: 'Early Decision',
        date: '2025-11-01',
        description: 'Test deadline',
        priority: 'high'
      }];

      const blobSpy = vi.spyOn(global, 'Blob');

      await exportDeadlinesToCalendar(deadlines);

      expect(blobSpy).toHaveBeenCalledWith(
        expect.any(Array),
        { type: 'text/calendar;charset=utf-8' }
      );
    });

    it('creates download link and triggers click', async () => {
      const deadlines: Deadline[] = [{
        school: 'Test University',
        type: 'Early Decision',
        date: '2025-11-01',
        description: 'Test deadline',
        priority: 'high'
      }];

      await exportDeadlinesToCalendar(deadlines);

      expect(appendChildSpy).toHaveBeenCalledWith(mockLink);
      expect(clickSpy).toHaveBeenCalled();
      expect(removeChildSpy).toHaveBeenCalledWith(mockLink);
    });

    it('sets correct filename', async () => {
      const deadlines: Deadline[] = [{
        school: 'Test University',
        type: 'Early Decision',
        date: '2025-11-01',
        description: 'Test deadline',
        priority: 'high'
      }];

      await exportDeadlinesToCalendar(deadlines);

      expect(mockLink.download).toBe('mypathwiz-college-deadlines.ics');
    });
  });

  describe('iCal Format', () => {
    it('includes VCALENDAR header', async () => {
      const deadlines: Deadline[] = [{
        school: 'Test University',
        type: 'Early Decision',
        date: '2025-11-01',
        description: 'Test deadline',
        priority: 'high'
      }];

      const blobSpy = vi.spyOn(global, 'Blob');

      await exportDeadlinesToCalendar(deadlines);

      const icalContent = blobSpy.mock.calls[0][0][0];
      expect(icalContent).toContain('BEGIN:VCALENDAR');
      expect(icalContent).toContain('END:VCALENDAR');
    });

    it('includes VERSION 2.0', async () => {
      const deadlines: Deadline[] = [{
        school: 'Test University',
        type: 'Early Decision',
        date: '2025-11-01',
        description: 'Test deadline',
        priority: 'high'
      }];

      const blobSpy = vi.spyOn(global, 'Blob');

      await exportDeadlinesToCalendar(deadlines);

      const icalContent = blobSpy.mock.calls[0][0][0];
      expect(icalContent).toContain('VERSION:2.0');
    });

    it('includes PRODID', async () => {
      const deadlines: Deadline[] = [{
        school: 'Test University',
        type: 'Early Decision',
        date: '2025-11-01',
        description: 'Test deadline',
        priority: 'high'
      }];

      const blobSpy = vi.spyOn(global, 'Blob');

      await exportDeadlinesToCalendar(deadlines);

      const icalContent = blobSpy.mock.calls[0][0][0];
      expect(icalContent).toContain('PRODID:-//MyPathWiz//College Planning//EN');
    });

    it('includes calendar name', async () => {
      const deadlines: Deadline[] = [{
        school: 'Test University',
        type: 'Early Decision',
        date: '2025-11-01',
        description: 'Test deadline',
        priority: 'high'
      }];

      const blobSpy = vi.spyOn(global, 'Blob');

      await exportDeadlinesToCalendar(deadlines);

      const icalContent = blobSpy.mock.calls[0][0][0];
      expect(icalContent).toContain('X-WR-CALNAME:MyPathWiz College Deadlines');
    });
  });

  describe('VEVENT Generation', () => {
    it('creates VEVENT for each deadline', async () => {
      const deadlines: Deadline[] = [
        {
          school: 'University A',
          type: 'Early Decision',
          date: '2025-11-01',
          description: 'Test deadline 1',
          priority: 'high'
        },
        {
          school: 'University B',
          type: 'Regular Decision',
          date: '2026-01-01',
          description: 'Test deadline 2',
          priority: 'medium'
        }
      ];

      const blobSpy = vi.spyOn(global, 'Blob');

      await exportDeadlinesToCalendar(deadlines);

      const icalContent = blobSpy.mock.calls[0][0][0];
      const eventCount = (icalContent.match(/BEGIN:VEVENT/g) || []).length;
      expect(eventCount).toBe(2);
    });

    it('includes event summary with school and type', async () => {
      const deadlines: Deadline[] = [{
        school: 'Harvard University',
        type: 'Early Action',
        date: '2025-11-15',
        description: 'Application deadline',
        priority: 'high'
      }];

      const blobSpy = vi.spyOn(global, 'Blob');

      await exportDeadlinesToCalendar(deadlines);

      const icalContent = blobSpy.mock.calls[0][0][0];
      expect(icalContent).toContain('SUMMARY:Harvard University - Early Action');
    });

    it('includes event description', async () => {
      const deadlines: Deadline[] = [{
        school: 'MIT',
        type: 'Regular Decision',
        date: '2026-01-01',
        description: 'Regular application deadline',
        priority: 'medium'
      }];

      const blobSpy = vi.spyOn(global, 'Blob');

      await exportDeadlinesToCalendar(deadlines);

      const icalContent = blobSpy.mock.calls[0][0][0];
      expect(icalContent).toContain('DESCRIPTION:Regular application deadline');
    });

    it('includes formatted date', async () => {
      const deadlines: Deadline[] = [{
        school: 'Stanford',
        type: 'Early Decision',
        date: '2025-11-01',
        description: 'Test deadline',
        priority: 'high'
      }];

      const blobSpy = vi.spyOn(global, 'Blob');

      await exportDeadlinesToCalendar(deadlines);

      const icalContent = blobSpy.mock.calls[0][0][0];
      // Date should be in format: YYYYMMDDTHHMMSSZ
      expect(icalContent).toMatch(/DTSTART:\d{8}T\d{6}Z/);
    });

    it('includes UID for each event', async () => {
      const deadlines: Deadline[] = [{
        school: 'Yale',
        type: 'Early Action',
        date: '2025-11-15',
        description: 'Test deadline',
        priority: 'high'
      }];

      const blobSpy = vi.spyOn(global, 'Blob');

      await exportDeadlinesToCalendar(deadlines);

      const icalContent = blobSpy.mock.calls[0][0][0];
      expect(icalContent).toMatch(/UID:.+@aurviaglobal\.com/);
    });

    it('uses custom ID if provided', async () => {
      const deadlines: Deadline[] = [{
        school: 'Princeton',
        type: 'Regular Decision',
        date: '2026-01-01',
        description: 'Test deadline',
        priority: 'medium',
        id: 'custom-deadline-123'
      }];

      const blobSpy = vi.spyOn(global, 'Blob');

      await exportDeadlinesToCalendar(deadlines);

      const icalContent = blobSpy.mock.calls[0][0][0];
      expect(icalContent).toContain('UID:custom-deadline-123@aurviaglobal.com');
    });

    it('includes location if provided', async () => {
      const deadlines: Deadline[] = [{
        school: 'Columbia',
        type: 'Early Decision',
        date: '2025-11-01',
        description: 'Test deadline',
        priority: 'high',
        location: 'New York, NY'
      }];

      const blobSpy = vi.spyOn(global, 'Blob');

      await exportDeadlinesToCalendar(deadlines);

      const icalContent = blobSpy.mock.calls[0][0][0];
      expect(icalContent).toContain('LOCATION:New York, NY');
    });

    it('defaults to Online location if not provided', async () => {
      const deadlines: Deadline[] = [{
        school: 'Brown',
        type: 'Regular Decision',
        date: '2026-01-01',
        description: 'Test deadline',
        priority: 'medium'
      }];

      const blobSpy = vi.spyOn(global, 'Blob');

      await exportDeadlinesToCalendar(deadlines);

      const icalContent = blobSpy.mock.calls[0][0][0];
      expect(icalContent).toContain('LOCATION:Online');
    });
  });

  describe('Edge Cases', () => {
    it('handles empty deadline array', async () => {
      const result = await exportDeadlinesToCalendar([]);

      expect(result).toBe(true);
      expect(clickSpy).toHaveBeenCalled();
    });

    it('handles single deadline', async () => {
      const deadlines: Deadline[] = [{
        school: 'Single School',
        type: 'Early Decision',
        date: '2025-11-01',
        description: 'Test deadline',
        priority: 'high'
      }];

      const result = await exportDeadlinesToCalendar(deadlines);

      expect(result).toBe(true);
    });

    it('handles many deadlines', async () => {
      const deadlines: Deadline[] = Array.from({ length: 50 }, (_, i) => ({
        school: `School ${i + 1}`,
        type: 'Early Decision',
        date: '2025-11-01',
        description: `Deadline ${i + 1}`,
        priority: 'high' as const
      }));

      const result = await exportDeadlinesToCalendar(deadlines);

      expect(result).toBe(true);

      const blobSpy = vi.spyOn(global, 'Blob');
      await exportDeadlinesToCalendar(deadlines);

      const icalContent = blobSpy.mock.calls[0][0][0];
      const eventCount = (icalContent.match(/BEGIN:VEVENT/g) || []).length;
      expect(eventCount).toBe(50);
    });

    it('handles special characters in school names', async () => {
      const deadlines: Deadline[] = [{
        school: "St. Mary's College & University",
        type: 'Early Decision',
        date: '2025-11-01',
        description: 'Test deadline',
        priority: 'high'
      }];

      const result = await exportDeadlinesToCalendar(deadlines);

      expect(result).toBe(true);
    });

    it('handles special characters in descriptions', async () => {
      const deadlines: Deadline[] = [{
        school: 'Test University',
        type: 'Early Decision',
        date: '2025-11-01',
        description: 'Test with special chars: @#$%^&*()',
        priority: 'high'
      }];

      const result = await exportDeadlinesToCalendar(deadlines);

      expect(result).toBe(true);
    });

    it('cleans up DOM elements after export', async () => {
      const deadlines: Deadline[] = [{
        school: 'Test University',
        type: 'Early Decision',
        date: '2025-11-01',
        description: 'Test deadline',
        priority: 'high'
      }];

      await exportDeadlinesToCalendar(deadlines);

      expect(appendChildSpy).toHaveBeenCalledTimes(1);
      expect(removeChildSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('Error Handling', () => {
    it('catches and logs errors', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const deadlines: Deadline[] = [{
        school: 'Test University',
        type: 'Early Decision',
        date: '2025-11-01',
        description: 'Test deadline',
        priority: 'high'
      }];

      vi.spyOn(document, 'createElement').mockImplementation(() => {
        throw new Error('Test error');
      });

      const result = await exportDeadlinesToCalendar(deadlines);

      expect(result).toBe(false);
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Error exporting calendar'),
        expect.any(Error)
      );

      consoleSpy.mockRestore();
    });

    it('returns false when blob creation fails', async () => {
      const deadlines: Deadline[] = [{
        school: 'Test University',
        type: 'Early Decision',
        date: '2025-11-01',
        description: 'Test deadline',
        priority: 'high'
      }];

      vi.spyOn(global, 'Blob').mockImplementation(() => {
        throw new Error('Blob creation failed');
      });

      const result = await exportDeadlinesToCalendar(deadlines);

      expect(result).toBe(false);
    });
  });
});
