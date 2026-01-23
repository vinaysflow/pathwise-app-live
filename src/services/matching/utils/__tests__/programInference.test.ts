/**
 * Tests for Program Inference Engine
 * 
 * Verifies that program inference works correctly for:
 * - Exact name matches
 * - Pattern matching
 * - Location signals
 * - School type defaults
 */

import { describe, it, expect } from 'vitest';
import {
  inferFromName,
  inferFromLocation,
  inferFromCharacteristics,
  inferPrograms,
  normalizePrograms,
  getInferenceConfidence,
} from '../programInference';
import type { School } from '../../../../components/school/types/School.types';

describe('Program Inference Engine', () => {
  describe('inferFromName', () => {
    it('should match exact school names', () => {
      const result = inferFromName('Massachusetts Institute of Technology');
      expect(result.programs).toContain('Engineering');
      expect(result.programs).toContain('Computer Science');
      expect(result.confidence).toBe(95); // Exact match still 95%
      expect(result.method).toBe('exact');
    });

    it('should match abbreviated names', () => {
      const result = inferFromName('MIT');
      expect(result.programs).toContain('Engineering');
      expect(result.confidence).toBe(95);
    });

    it('should match arts schools', () => {
      const result = inferFromName('Juilliard School');
      expect(result.programs).toContain('Music');
      expect(result.programs).toContain('Dance');
      expect(result.confidence).toBe(95);
    });

    it('should match business schools', () => {
      const result = inferFromName('Babson College');
      expect(result.programs).toContain('Business');
      expect(result.programs).toContain('Entrepreneurship');
    });

    it('should use pattern matching for technology schools', () => {
      const result = inferFromName('Some Institute of Technology');
      expect(result.programs).toContain('Engineering');
      expect(result.programs).toContain('Computer Science');
      expect(result.confidence).toBe(33); // CALIBRATED: 33% actual accuracy
      expect(result.method).toBe('pattern');
    });

    it('should use pattern matching for art schools', () => {
      const result = inferFromName('Some School of Art');
      expect(result.programs).toContain('Art');
      expect(result.programs).toContain('Design');
      expect(result.method).toBe('pattern');
    });

    it('should return empty for unknown schools', () => {
      const result = inferFromName('Unknown University');
      expect(result.programs).toEqual([]);
      expect(result.confidence).toBe(0);
      expect(result.method).toBe('none');
    });
  });

  describe('inferFromLocation', () => {
    it('should detect Silicon Valley schools', () => {
      const result = inferFromLocation('Palo Alto, California');
      expect(result.programs).toContain('Computer Science');
      expect(result.programs).toContain('Engineering');
      expect(result.confidence).toBe(75); // CALIBRATED: 75% actual accuracy
      expect(result.method).toBe('location');
    });

    it('should detect NYC schools', () => {
      const result = inferFromLocation('New York, NY');
      expect(result.programs).toContain('Business');
      expect(result.programs).toContain('Finance');
      expect(result.method).toBe('location');
    });

    it('should detect LA schools', () => {
      const result = inferFromLocation('Los Angeles, CA');
      expect(result.programs).toContain('Film');
      expect(result.programs).toContain('Entertainment');
    });

    it('should detect Boston schools', () => {
      const result = inferFromLocation('Boston, Massachusetts');
      expect(result.programs).toContain('Medicine');
      expect(result.programs).toContain('Health Sciences');
    });

    it('should return empty for unknown locations', () => {
      const result = inferFromLocation('Unknown City, State');
      expect(result.programs).toEqual([]);
      expect(result.confidence).toBe(0);
    });
  });

  describe('inferFromCharacteristics', () => {
    it('should use location if available', () => {
      const school: School = {
        name: 'Test University',
        location: 'San Francisco, CA',
        type: 'Private',
      };

      const result = inferFromCharacteristics(school);
      expect(result.programs).toContain('Computer Science');
      expect(result.method).toBe('location');
    });

    it('should use school type if location not found', () => {
      const school: School = {
        name: 'Test University',
        location: 'Unknown City, State',
        type: 'Public',
      };

      const result = inferFromCharacteristics(school);
      expect(result.programs).toContain('Business');
      expect(result.programs).toContain('Engineering');
      expect(result.method).toBe('type');
      expect(result.confidence).toBe(32); // CALIBRATED: 31.5% actual accuracy
    });

    it('should provide generic fallback', () => {
      const school: School = {
        name: 'Test University',
        location: 'Unknown',
        type: undefined,
      };

      const result = inferFromCharacteristics(school);
      expect(result.programs.length).toBeGreaterThan(0);
      expect(result.confidence).toBe(50);
    });
  });

  describe('inferPrograms (comprehensive)', () => {
    it('should prioritize exact name matches', () => {
      const school: School = {
        name: 'MIT',
        location: 'Cambridge, MA',
        type: 'Private',
      };

      const result = inferPrograms(school);
      expect(result.programs).toContain('Engineering');
      expect(result.confidence).toBe(95); // Highest confidence
      expect(result.method).toBe('exact');
    });

    it('should use location if name doesn\'t match', () => {
      const school: School = {
        name: 'Some University',
        location: 'Palo Alto, CA',
        type: 'Private',
      };

      const result = inferPrograms(school);
      expect(result.programs).toContain('Computer Science');
      expect(result.method).toBe('location');
    });

    it('should use type if name and location don\'t match', () => {
      const school: School = {
        name: 'Unknown University',
        location: 'Unknown City',
        type: 'Public',
      };

      const result = inferPrograms(school);
      expect(result.programs.length).toBeGreaterThan(0);
      expect(result.method).toBe('type');
    });
  });

  describe('normalizePrograms', () => {
    it('should normalize program name variations', () => {
      const programs = ['CS', 'comp sci', 'Computer Science'];
      const normalized = normalizePrograms(programs);
      expect(normalized).toContain('Computer Science');
      expect(normalized.length).toBe(1); // Deduplicated
    });

    it('should handle abbreviations', () => {
      const programs = ['EE', 'ME', 'CE'];
      const normalized = normalizePrograms(programs);
      expect(normalized).toContain('Electrical Engineering');
      expect(normalized).toContain('Mechanical Engineering');
      expect(normalized).toContain('Civil Engineering');
    });

    it('should remove duplicates', () => {
      const programs = ['Business', 'business', 'BUS'];
      const normalized = normalizePrograms(programs);
      expect(normalized.length).toBe(1);
    });
  });

  describe('getInferenceConfidence', () => {
    it('should return confidence from inference result', () => {
      const inference = inferFromName('MIT');
      const confidence = getInferenceConfidence(inference);
      expect(confidence).toBe(95);
    });
  });
});
