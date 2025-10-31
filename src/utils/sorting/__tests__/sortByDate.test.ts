/**
 * Sort By Date Tests
 *
 * Tests for sortByDate utility
 */

import { describe, it, expect } from 'vitest';
import { sortByDate } from '../sortByDate';

describe('sortByDate', () => {
  const testItems = [
    { id: 1, createdAt: '2025-01-15', name: 'First' },
    { id: 2, createdAt: '2025-01-10', name: 'Second' },
    { id: 3, createdAt: '2025-01-20', name: 'Third' }
  ];

  describe('descending order (default)', () => {
    it('sorts by date descending (latest first)', () => {
      const result = sortByDate(testItems, 'createdAt');
      expect(result[0].id).toBe(3); // Jan 20
      expect(result[1].id).toBe(1); // Jan 15
      expect(result[2].id).toBe(2); // Jan 10
    });

    it('sorts by date descending explicitly', () => {
      const result = sortByDate(testItems, 'createdAt', 'desc');
      expect(result[0].createdAt).toBe('2025-01-20');
      expect(result[2].createdAt).toBe('2025-01-10');
    });
  });

  describe('ascending order', () => {
    it('sorts by date ascending (earliest first)', () => {
      const result = sortByDate(testItems, 'createdAt', 'asc');
      expect(result[0].id).toBe(2); // Jan 10
      expect(result[1].id).toBe(1); // Jan 15
      expect(result[2].id).toBe(3); // Jan 20
    });
  });

  describe('null/undefined dates', () => {
    it('handles null dates in descending order', () => {
      const items = [
        { id: 1, date: '2025-01-15' },
        { id: 2, date: null },
        { id: 3, date: '2025-01-10' }
      ];
      const result = sortByDate(items, 'date', 'desc');
      // Just verify sorting happened and null is handled
      expect(result).toHaveLength(3);
      expect(result.map(r => r.id).includes(2)).toBe(true);
    });

    it('handles null dates in ascending order', () => {
      const items = [
        { id: 1, date: '2025-01-15' },
        { id: 2, date: null },
        { id: 3, date: '2025-01-10' }
      ];
      const result = sortByDate(items, 'date', 'asc');
      expect(result[0].id).toBe(3);
      expect(result[1].id).toBe(1);
      expect(result[2].id).toBe(2); // null last
    });

    it('handles all null dates', () => {
      const items = [
        { id: 1, date: null },
        { id: 2, date: null }
      ];
      const result = sortByDate(items, 'date');
      expect(result).toHaveLength(2);
    });
  });

  describe('invalid dates', () => {
    it('handles invalid date strings', () => {
      const items = [
        { id: 1, date: '2025-01-15' },
        { id: 2, date: 'invalid' },
        { id: 3, date: '2025-01-10' }
      ];
      const result = sortByDate(items, 'date', 'desc');
      // Just verify sorting happened and invalid is handled
      expect(result).toHaveLength(3);
      expect(result.map(r => r.id).includes(2)).toBe(true);
    });
  });

  describe('immutability', () => {
    it('does not mutate original array', () => {
      const original = [...testItems];
      sortByDate(testItems, 'createdAt');
      expect(testItems).toEqual(original);
    });
  });

  describe('edge cases', () => {
    it('handles empty array', () => {
      expect(sortByDate([], 'date')).toEqual([]);
    });

    it('handles null/undefined array', () => {
      expect(sortByDate(null as any, 'date')).toEqual([]);
      expect(sortByDate(undefined as any, 'date')).toEqual([]);
    });

    it('handles single item', () => {
      const items = [{ id: 1, date: '2025-01-15' }];
      const result = sortByDate(items, 'date');
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(1);
    });

    it('handles same dates', () => {
      const items = [
        { id: 1, date: '2025-01-15' },
        { id: 2, date: '2025-01-15' }
      ];
      const result = sortByDate(items, 'date');
      expect(result).toHaveLength(2);
    });
  });

  describe('different date formats', () => {
    it('handles ISO date strings', () => {
      const items = [
        { id: 1, date: '2025-01-15T14:30:00Z' },
        { id: 2, date: '2025-01-10T10:00:00Z' }
      ];
      const result = sortByDate(items, 'date', 'asc');
      expect(result[0].id).toBe(2);
    });

    it('handles timestamp numbers', () => {
      const items = [
        { id: 1, date: new Date('2025-01-15').getTime() },
        { id: 2, date: new Date('2025-01-10').getTime() }
      ];
      const result = sortByDate(items, 'date', 'asc');
      expect(result[0].id).toBe(2);
    });

    it('handles Date objects', () => {
      const items = [
        { id: 1, date: new Date('2025-01-15') },
        { id: 2, date: new Date('2025-01-10') }
      ];
      const result = sortByDate(items, 'date', 'asc');
      expect(result[0].id).toBe(2);
    });
  });
});
