/**
 * Major Mapping Utilities Test Suite
 *
 * Tests for career path to major mapping functions.
 */

import { describe, it, expect } from 'vitest';
import { getMajorsForCareerPath, getCareerPathFromMajor, US_STATES, MAJOR_MAP } from '../majorMapping';

describe('Major Mapping Utilities', () => {
  describe('getMajorsForCareerPath', () => {
    it('returns correct majors for pre-med', () => {
      const majors = getMajorsForCareerPath('pre-med');
      expect(majors).toContain('Biology');
      expect(majors).toContain('Chemistry');
      expect(majors).toContain('Biochemistry');
      expect(majors).toContain('Neuroscience');
      expect(majors).toContain('Psychology');
      expect(majors).toContain('Public Health');
    });

    it('returns correct majors for pre-law', () => {
      const majors = getMajorsForCareerPath('pre-law');
      expect(majors).toContain('Political Science');
      expect(majors).toContain('History');
      expect(majors).toContain('English');
      expect(majors).toContain('Philosophy');
      expect(majors).toContain('Economics');
      expect(majors).toContain('Criminal Justice');
    });

    it('returns correct majors for engineering', () => {
      const majors = getMajorsForCareerPath('engineering');
      expect(majors).toContain('Computer Science');
      expect(majors).toContain('Mechanical Engineering');
      expect(majors).toContain('Electrical Engineering');
      expect(majors).toContain('Civil Engineering');
      expect(majors).toContain('Biomedical Engineering');
    });

    it('returns correct majors for business', () => {
      const majors = getMajorsForCareerPath('business');
      expect(majors).toContain('Business Administration');
      expect(majors).toContain('Finance');
      expect(majors).toContain('Marketing');
      expect(majors).toContain('Accounting');
      expect(majors).toContain('Economics');
      expect(majors).toContain('Entrepreneurship');
    });

    it('returns correct majors for liberal-arts', () => {
      const majors = getMajorsForCareerPath('liberal-arts');
      expect(majors).toContain('English');
      expect(majors).toContain('History');
      expect(majors).toContain('Psychology');
      expect(majors).toContain('Sociology');
      expect(majors).toContain('Philosophy');
      expect(majors).toContain('Art History');
    });

    it('returns correct majors for undecided', () => {
      const majors = getMajorsForCareerPath('undecided');
      expect(majors).toContain('Undecided');
      expect(majors).toContain('Exploratory');
      expect(majors).toContain('General Studies');
    });

    it('returns empty array for empty string', () => {
      const majors = getMajorsForCareerPath('');
      expect(majors).toEqual([]);
    });

    it('returns all career paths have majors', () => {
      Object.keys(MAJOR_MAP).forEach((careerPath) => {
        const majors = getMajorsForCareerPath(careerPath as any);
        expect(majors.length).toBeGreaterThan(0);
      });
    });
  });

  describe('getCareerPathFromMajor', () => {
    it('returns pre-med for Biology', () => {
      const careerPath = getCareerPathFromMajor('Biology');
      expect(careerPath).toBe('pre-med');
    });

    it('returns pre-law for Political Science', () => {
      const careerPath = getCareerPathFromMajor('Political Science');
      expect(careerPath).toBe('pre-law');
    });

    it('returns engineering for Computer Science', () => {
      const careerPath = getCareerPathFromMajor('Computer Science');
      expect(careerPath).toBe('engineering');
    });

    it('returns business for Finance', () => {
      const careerPath = getCareerPathFromMajor('Finance');
      expect(careerPath).toBe('business');
    });

    it('returns pre-law for English (appears first)', () => {
      // Note: English appears in both pre-law and liberal-arts, function returns first match
      const careerPath = getCareerPathFromMajor('English');
      expect(careerPath).toBe('pre-law');
    });

    it('returns undecided for unknown major', () => {
      const careerPath = getCareerPathFromMajor('Unknown Major');
      expect(careerPath).toBe('undecided');
    });
  });

  describe('US_STATES', () => {
    it('contains all 50 states', () => {
      expect(US_STATES).toHaveLength(50);
    });

    it('contains California', () => {
      const california = US_STATES.find((state) => state.code === 'CA');
      expect(california).toBeDefined();
      expect(california?.name).toBe('California');
    });

    it('contains Texas', () => {
      const texas = US_STATES.find((state) => state.code === 'TX');
      expect(texas).toBeDefined();
      expect(texas?.name).toBe('Texas');
    });

    it('contains New York', () => {
      const newYork = US_STATES.find((state) => state.code === 'NY');
      expect(newYork).toBeDefined();
      expect(newYork?.name).toBe('New York');
    });

    it('all states have code and name', () => {
      US_STATES.forEach((state) => {
        expect(state.code).toBeDefined();
        expect(state.code.length).toBe(2);
        expect(state.name).toBeDefined();
        expect(state.name.length).toBeGreaterThan(0);
      });
    });

    it('all state codes are uppercase', () => {
      US_STATES.forEach((state) => {
        expect(state.code).toBe(state.code.toUpperCase());
      });
    });

    it('has no duplicate state codes', () => {
      const codes = US_STATES.map((state) => state.code);
      const uniqueCodes = new Set(codes);
      expect(uniqueCodes.size).toBe(codes.length);
    });

    it('has no duplicate state names', () => {
      const names = US_STATES.map((state) => state.name);
      const uniqueNames = new Set(names);
      expect(uniqueNames.size).toBe(names.length);
    });
  });

  describe('MAJOR_MAP', () => {
    it('contains all career paths', () => {
      const careerPaths = ['pre-med', 'pre-law', 'engineering', 'business', 'liberal-arts', 'undecided'];
      careerPaths.forEach((path) => {
        expect(MAJOR_MAP[path as keyof typeof MAJOR_MAP]).toBeDefined();
      });
    });

    it('all career paths have at least 3 majors', () => {
      Object.values(MAJOR_MAP).forEach((majors) => {
        expect(majors.length).toBeGreaterThanOrEqual(3);
      });
    });

    it('no duplicate majors within a career path', () => {
      Object.values(MAJOR_MAP).forEach((majors) => {
        const uniqueMajors = new Set(majors);
        expect(uniqueMajors.size).toBe(majors.length);
      });
    });
  });
});
