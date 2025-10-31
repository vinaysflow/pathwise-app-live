/**
 * generateCollegeDeadlines Utility Tests
 *
 * Tests for the college deadline generation algorithm
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { generateCollegeDeadlines } from '../generateCollegeDeadlines';
import type { School } from '../CalendarIntegration.types';

describe('generateCollegeDeadlines', () => {
  beforeEach(() => {
    // Mock current date to have consistent test results
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2025-09-01'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('Basic Functionality', () => {
    it('returns an array of deadlines', () => {
      const schools: School[] = [{ name: 'Harvard University' }];
      const result = generateCollegeDeadlines(schools);

      expect(Array.isArray(result)).toBe(true);
    });

    it('returns empty array for empty schools array', () => {
      const result = generateCollegeDeadlines([]);

      expect(result).toEqual([]);
    });

    it('generates 4 deadlines per school', () => {
      const schools: School[] = [
        { name: 'Stanford University' },
        { name: 'MIT' }
      ];
      const result = generateCollegeDeadlines(schools);

      expect(result).toHaveLength(8); // 4 deadlines × 2 schools
    });

    it('includes all required deadline fields', () => {
      const schools: School[] = [{ name: 'Yale University' }];
      const result = generateCollegeDeadlines(schools);

      result.forEach(deadline => {
        expect(deadline).toHaveProperty('school');
        expect(deadline).toHaveProperty('type');
        expect(deadline).toHaveProperty('date');
        expect(deadline).toHaveProperty('description');
        expect(deadline).toHaveProperty('priority');
      });
    });
  });

  describe('Deadline Types', () => {
    it('generates Early Decision deadline for November 1st', () => {
      const schools: School[] = [{ name: 'Princeton University' }];
      const result = generateCollegeDeadlines(schools);

      const earlyDecision = result.find(d => d.type === 'Early Decision');
      expect(earlyDecision).toBeDefined();
      expect(earlyDecision?.date).toBe('2025-11-01');
      expect(earlyDecision?.priority).toBe('high');
    });

    it('generates Early Action deadline for November 15th', () => {
      const schools: School[] = [{ name: 'Columbia University' }];
      const result = generateCollegeDeadlines(schools);

      const earlyAction = result.find(d => d.type === 'Early Action');
      expect(earlyAction).toBeDefined();
      expect(earlyAction?.date).toBe('2025-11-15');
      expect(earlyAction?.priority).toBe('high');
    });

    it('generates Regular Decision deadline for January 1st next year', () => {
      const schools: School[] = [{ name: 'Brown University' }];
      const result = generateCollegeDeadlines(schools);

      const regularDecision = result.find(d => d.type === 'Regular Decision');
      expect(regularDecision).toBeDefined();
      expect(regularDecision?.date).toBe('2026-01-01');
      expect(regularDecision?.priority).toBe('medium');
    });

    it('generates FAFSA deadline for March 1st next year', () => {
      const schools: School[] = [{ name: 'Cornell University' }];
      const result = generateCollegeDeadlines(schools);

      const fafsa = result.find(d => d.type === 'FAFSA Deadline');
      expect(fafsa).toBeDefined();
      expect(fafsa?.date).toBe('2026-03-01');
      expect(fafsa?.priority).toBe('high');
    });
  });

  describe('School Name Assignment', () => {
    it('assigns correct school name to each deadline', () => {
      const schools: School[] = [
        { name: 'University of Pennsylvania' },
        { name: 'Dartmouth College' }
      ];
      const result = generateCollegeDeadlines(schools);

      const pennDeadlines = result.filter(d => d.school === 'University of Pennsylvania');
      const dartmouthDeadlines = result.filter(d => d.school === 'Dartmouth College');

      expect(pennDeadlines).toHaveLength(4);
      expect(dartmouthDeadlines).toHaveLength(4);
    });

    it('handles school names with special characters', () => {
      const schools: School[] = [{ name: "St. John's University" }];
      const result = generateCollegeDeadlines(schools);

      result.forEach(deadline => {
        expect(deadline.school).toBe("St. John's University");
      });
    });

    it('handles long school names', () => {
      const schools: School[] = [{ name: 'California Institute of Technology' }];
      const result = generateCollegeDeadlines(schools);

      expect(result).toHaveLength(4);
      result.forEach(deadline => {
        expect(deadline.school).toBe('California Institute of Technology');
      });
    });
  });

  describe('Sorting', () => {
    it('sorts deadlines chronologically', () => {
      const schools: School[] = [{ name: 'Duke University' }];
      const result = generateCollegeDeadlines(schools);

      for (let i = 1; i < result.length; i++) {
        const prevDate = new Date(result[i - 1].date);
        const currDate = new Date(result[i].date);
        expect(prevDate.getTime()).toBeLessThanOrEqual(currDate.getTime());
      }
    });

    it('sorts multiple schools deadlines correctly', () => {
      const schools: School[] = [
        { name: 'School A' },
        { name: 'School B' },
        { name: 'School C' }
      ];
      const result = generateCollegeDeadlines(schools);

      // Should be sorted: all Nov 1, all Nov 15, all Jan 1, all Mar 1
      expect(result[0].date).toBe('2025-11-01');
      expect(result[1].date).toBe('2025-11-01');
      expect(result[2].date).toBe('2025-11-01');
      expect(result[3].date).toBe('2025-11-15');
      expect(result[11].date).toBe('2026-03-01');
    });
  });

  describe('Descriptions', () => {
    it('includes appropriate description for each deadline type', () => {
      const schools: School[] = [{ name: 'Northwestern University' }];
      const result = generateCollegeDeadlines(schools);

      const earlyDecision = result.find(d => d.type === 'Early Decision');
      expect(earlyDecision?.description).toContain('Early Decision');

      const earlyAction = result.find(d => d.type === 'Early Action');
      expect(earlyAction?.description).toContain('Early Action');

      const regularDecision = result.find(d => d.type === 'Regular Decision');
      expect(regularDecision?.description).toContain('Regular Decision');

      const fafsa = result.find(d => d.type === 'FAFSA Deadline');
      expect(fafsa?.description).toContain('FAFSA');
    });
  });

  describe('Priority Levels', () => {
    it('assigns high priority to Early Decision', () => {
      const schools: School[] = [{ name: 'Test School' }];
      const result = generateCollegeDeadlines(schools);

      const earlyDecision = result.find(d => d.type === 'Early Decision');
      expect(earlyDecision?.priority).toBe('high');
    });

    it('assigns high priority to Early Action', () => {
      const schools: School[] = [{ name: 'Test School' }];
      const result = generateCollegeDeadlines(schools);

      const earlyAction = result.find(d => d.type === 'Early Action');
      expect(earlyAction?.priority).toBe('high');
    });

    it('assigns medium priority to Regular Decision', () => {
      const schools: School[] = [{ name: 'Test School' }];
      const result = generateCollegeDeadlines(schools);

      const regularDecision = result.find(d => d.type === 'Regular Decision');
      expect(regularDecision?.priority).toBe('medium');
    });

    it('assigns high priority to FAFSA', () => {
      const schools: School[] = [{ name: 'Test School' }];
      const result = generateCollegeDeadlines(schools);

      const fafsa = result.find(d => d.type === 'FAFSA Deadline');
      expect(fafsa?.priority).toBe('high');
    });
  });

  describe('Edge Cases', () => {
    it('handles single school', () => {
      const schools: School[] = [{ name: 'Single University' }];
      const result = generateCollegeDeadlines(schools);

      expect(result).toHaveLength(4);
    });

    it('handles many schools', () => {
      const schools: School[] = Array.from({ length: 20 }, (_, i) => ({
        name: `School ${i + 1}`
      }));
      const result = generateCollegeDeadlines(schools);

      expect(result).toHaveLength(80); // 4 deadlines × 20 schools
    });

    it('handles school object with extra properties', () => {
      const schools: School[] = [{
        name: 'Test University',
        location: 'Boston',
        type: 'Private',
        ranking: 10
      }];
      const result = generateCollegeDeadlines(schools);

      expect(result).toHaveLength(4);
      result.forEach(deadline => {
        expect(deadline.school).toBe('Test University');
      });
    });

    it('returns valid date strings', () => {
      const schools: School[] = [{ name: 'Test School' }];
      const result = generateCollegeDeadlines(schools);

      result.forEach(deadline => {
        const date = new Date(deadline.date);
        expect(date.toString()).not.toBe('Invalid Date');
      });
    });

    it('handles school with empty name gracefully', () => {
      const schools: School[] = [{ name: '' }];
      const result = generateCollegeDeadlines(schools);

      expect(result).toHaveLength(4);
      result.forEach(deadline => {
        expect(deadline.school).toBe('');
      });
    });
  });

  describe('Date Consistency', () => {
    it('uses current year for fall deadlines', () => {
      const schools: School[] = [{ name: 'Test School' }];
      const result = generateCollegeDeadlines(schools);

      const fallDeadlines = result.filter(d =>
        d.type === 'Early Decision' || d.type === 'Early Action'
      );

      fallDeadlines.forEach(deadline => {
        expect(deadline.date.startsWith('2025-')).toBe(true);
      });
    });

    it('uses next year for spring deadlines', () => {
      const schools: School[] = [{ name: 'Test School' }];
      const result = generateCollegeDeadlines(schools);

      const springDeadlines = result.filter(d =>
        d.type === 'Regular Decision' || d.type === 'FAFSA Deadline'
      );

      springDeadlines.forEach(deadline => {
        expect(deadline.date.startsWith('2026-')).toBe(true);
      });
    });
  });
});
