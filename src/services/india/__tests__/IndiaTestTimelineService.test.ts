import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { IndiaTestTimelineService } from '../IndiaTestTimelineService';

describe('IndiaTestTimelineService', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-15T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('getRecommendedTestDates', () => {
    it('should recommend TOEFL by end of Class 11', () => {
      const result = IndiaTestTimelineService.getRecommendedTestDates({
        grade: '11th',
      });
      expect(new Date(result.toeflBy).toISOString()).toContain('2026-05-31');
    });

    it('should recommend SAT summer between 11 and 12', () => {
      const result = IndiaTestTimelineService.getRecommendedTestDates({
        grade: '11th',
      });
      expect(new Date(result.satWindow.start).toISOString()).toContain('2026-06-01');
      expect(new Date(result.satWindow.end).toISOString()).toContain('2026-08-31');
    });

    it('should factor in retake opportunity', () => {
      const result = IndiaTestTimelineService.getRecommendedTestDates({
        grade: '11th',
      });
      expect(new Date(result.retakeWindow.start).getTime()).toBeGreaterThan(
        new Date(result.satWindow.end).getTime()
      );
    });

    it('should align with application deadlines', () => {
      const result = IndiaTestTimelineService.getRecommendedTestDates({
        grade: '11th',
        applicationDeadline: '2026-07-01T00:00:00Z',
      });
      expect(result.notes.join(' ')).toMatch(/deadline is earlier/i);
    });
  });

  describe('calculateTOEFLGap', () => {
    it('should calculate gap from target score of 100', () => {
      expect(IndiaTestTimelineService.calculateTOEFLGap(90)).toBe(10);
    });

    it('should return 0 if score meets target', () => {
      expect(IndiaTestTimelineService.calculateTOEFLGap(105)).toBe(0);
    });

    it('should handle null current score', () => {
      expect(IndiaTestTimelineService.calculateTOEFLGap(null)).toBe(100);
    });
  });

  describe('getSATTestCentersIndia', () => {
    it('should return centers by city', () => {
      const centers = IndiaTestTimelineService.getSATTestCentersIndia('Delhi');
      expect(centers).toHaveLength(1);
      expect(centers[0].city).toBe('Delhi');
    });

    it('should include capacity and registration deadlines', () => {
      const centers = IndiaTestTimelineService.getSATTestCentersIndia();
      expect(centers[0]).toHaveProperty('capacity');
      expect(centers[0]).toHaveProperty('registrationDeadline');
    });
  });
});
