/**
 * Seminary Filter Tests
 *
 * Verify that specialized schools are correctly filtered based on student major
 */

import { filterIrrelevantSchools, isSchoolRelevant } from '../seminaryFilter';

describe('seminaryFilter', () => {
  describe('filterIrrelevantSchools', () => {
    const mockSchools = [
      { id: 1, name: 'MIT', acceptance_rate: 3.9 },
      { id: 2, name: 'Fuller Theological Seminary', acceptance_rate: 45.0 },
      { id: 3, name: 'Harvard University', acceptance_rate: 3.2 },
      { id: 4, name: 'Moody Bible Institute', acceptance_rate: 62.0 },
      { id: 5, name: 'Stanford University', acceptance_rate: 3.7 },
      { id: 6, name: 'Dallas Theological Seminary', acceptance_rate: 50.0 },
      { id: 7, name: 'Rhode Island School of Design', acceptance_rate: 19.0 },
      { id: 8, name: 'Juilliard School', acceptance_rate: 7.6 },
      { id: 9, name: 'Culinary Institute of America', acceptance_rate: 97.0 },
      { id: 10, name: 'California Baptist University', acceptance_rate: 82.0 },
      { id: 11, name: 'Biola University', acceptance_rate: 66.0 },
      { id: 12, name: 'Azusa Pacific University', acceptance_rate: 68.0 },
    ];

    it('should filter seminary schools for STEM majors', () => {
      const profile = { major: 'Computer Science' };
      const filtered = filterIrrelevantSchools(mockSchools, profile);

      // Should include MIT, Harvard, Stanford
      expect(filtered.some(s => s.name === 'MIT')).toBe(true);
      expect(filtered.some(s => s.name === 'Harvard University')).toBe(true);
      expect(filtered.some(s => s.name === 'Stanford University')).toBe(true);

      // Should exclude seminaries
      expect(filtered.some(s => s.name === 'Fuller Theological Seminary')).toBe(false);
      expect(filtered.some(s => s.name === 'Moody Bible Institute')).toBe(false);
      expect(filtered.some(s => s.name === 'Dallas Theological Seminary')).toBe(false);

      // Should exclude Baptist and other Christian universities for non-religious majors
      expect(filtered.some(s => s.name === 'California Baptist University')).toBe(false);
      expect(filtered.some(s => s.name === 'Biola University')).toBe(false);
      expect(filtered.some(s => s.name === 'Azusa Pacific University')).toBe(false);
    });

    it('should INCLUDE seminary schools for theology majors', () => {
      const profile = { major: 'Theology' };
      const filtered = filterIrrelevantSchools(mockSchools, profile);

      // Should include seminaries
      expect(filtered.some(s => s.name === 'Fuller Theological Seminary')).toBe(true);
      expect(filtered.some(s => s.name === 'Moody Bible Institute')).toBe(true);
      expect(filtered.some(s => s.name === 'Dallas Theological Seminary')).toBe(true);

      // Should also include general universities
      expect(filtered.some(s => s.name === 'Harvard University')).toBe(true);
    });

    it('should filter art schools for non-art majors', () => {
      const profile = { major: 'Biology' };
      const filtered = filterIrrelevantSchools(mockSchools, profile);

      // Should exclude RISD
      expect(filtered.some(s => s.name === 'Rhode Island School of Design')).toBe(false);

      // Should include general universities
      expect(filtered.some(s => s.name === 'MIT')).toBe(true);
    });

    it('should INCLUDE art schools for art majors', () => {
      const profile = { major: 'Graphic Design' };
      const filtered = filterIrrelevantSchools(mockSchools, profile);

      // Should include RISD
      expect(filtered.some(s => s.name === 'Rhode Island School of Design')).toBe(true);
    });

    it('should filter music schools for non-music majors', () => {
      const profile = { major: 'Engineering' };
      const filtered = filterIrrelevantSchools(mockSchools, profile);

      // Should exclude Juilliard
      expect(filtered.some(s => s.name === 'Juilliard School')).toBe(false);
    });

    it('should INCLUDE music schools for music majors', () => {
      const profile = { major: 'Music Performance' };
      const filtered = filterIrrelevantSchools(mockSchools, profile);

      // Should include Juilliard
      expect(filtered.some(s => s.name === 'Juilliard School')).toBe(true);
    });

    it('should filter culinary schools for non-culinary majors', () => {
      const profile = { major: 'Mathematics' };
      const filtered = filterIrrelevantSchools(mockSchools, profile);

      // Should exclude CIA
      expect(filtered.some(s => s.name === 'Culinary Institute of America')).toBe(false);
    });

    it('should handle multiple majors (array)', () => {
      const profile = { major: ['Computer Science', 'Mathematics'] };
      const filtered = filterIrrelevantSchools(mockSchools, profile);

      // Should include STEM schools
      expect(filtered.some(s => s.name === 'MIT')).toBe(true);

      // Should exclude seminaries
      expect(filtered.some(s => s.name === 'Fuller Theological Seminary')).toBe(false);
    });

    it('should handle interests field (legacy support)', () => {
      const profile = { interests: 'Biology' };
      const filtered = filterIrrelevantSchools(mockSchools, profile);

      // Should exclude seminaries
      expect(filtered.some(s => s.name === 'Fuller Theological Seminary')).toBe(false);

      // Should include general universities
      expect(filtered.some(s => s.name === 'MIT')).toBe(true);
    });

    it('should be permissive when no major is specified', () => {
      const profile = {};
      const filtered = filterIrrelevantSchools(mockSchools, profile);

      // Should include most schools (only graduate-only excluded)
      expect(filtered.some(s => s.name === 'MIT')).toBe(true);
      expect(filtered.some(s => s.name === 'Fuller Theological Seminary')).toBe(true);
      expect(filtered.some(s => s.name === 'Rhode Island School of Design')).toBe(true);
    });

    it('should always include general universities', () => {
      const profiles = [
        { major: 'Computer Science' },
        { major: 'Art History' },
        { major: 'Music' },
        { major: 'Theology' },
      ];

      profiles.forEach(profile => {
        const filtered = filterIrrelevantSchools(mockSchools, profile);

        // General universities should always be included
        expect(filtered.some(s => s.name === 'MIT')).toBe(true);
        expect(filtered.some(s => s.name === 'Harvard University')).toBe(true);
        expect(filtered.some(s => s.name === 'Stanford University')).toBe(true);
      });
    });

    it('should handle empty school list', () => {
      const filtered = filterIrrelevantSchools([], { major: 'Computer Science' });
      expect(filtered).toEqual([]);
    });

    it('should handle null/undefined schools', () => {
      const filtered = filterIrrelevantSchools(null as any, { major: 'Computer Science' });
      expect(filtered).toEqual([]);
    });
  });

  describe('isSchoolRelevant', () => {
    it('should detect seminary schools correctly', () => {
      const result = isSchoolRelevant('Fuller Theological Seminary', 'Computer Science');
      expect(result.relevant).toBe(false);
      expect(result.category).toBe('seminary');
    });

    it('should mark seminary relevant for theology majors', () => {
      const result = isSchoolRelevant('Dallas Theological Seminary', 'Theology');
      expect(result.relevant).toBe(true);
      expect(result.category).toBe('seminary');
    });

    it('should detect art schools correctly', () => {
      const result = isSchoolRelevant('Rhode Island School of Design', 'Biology');
      expect(result.relevant).toBe(false);
      expect(result.category).toBe('art_design');
    });

    it('should detect music schools correctly', () => {
      const result = isSchoolRelevant('Juilliard School', 'Engineering');
      expect(result.relevant).toBe(false);
      expect(result.category).toBe('music');
    });

    it('should mark general universities as always relevant', () => {
      const result = isSchoolRelevant('MIT', 'Computer Science');
      expect(result.relevant).toBe(true);
      expect(result.category).toBe('default');
    });
  });
});
