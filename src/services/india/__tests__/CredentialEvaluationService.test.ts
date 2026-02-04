import { describe, it, expect } from 'vitest';
import { CredentialEvaluationService } from '../CredentialEvaluationService';

describe('CredentialEvaluationService', () => {
  describe('convertGradeToGPA', () => {
    describe('CBSE board', () => {
      it('should convert 95% to ~4.0 GPA', () => {
        const result = CredentialEvaluationService.convertGradeToGPA(95, 'CBSE');
        expect(result.usGpa).toBeCloseTo(4.0, 2);
      });

      it('should convert 85% to ~3.7 GPA', () => {
        const result = CredentialEvaluationService.convertGradeToGPA(85, 'CBSE');
        expect(result.usGpa).toBeCloseTo(3.7, 2);
      });

      it('should convert 75% to ~3.3 GPA', () => {
        const result = CredentialEvaluationService.convertGradeToGPA(75, 'CBSE');
        expect(result.usGpa).toBeCloseTo(3.3, 2);
      });

      it('should convert 60% to ~2.7 GPA', () => {
        const result = CredentialEvaluationService.convertGradeToGPA(60, 'CBSE');
        expect(result.usGpa).toBeCloseTo(2.7, 2);
      });

      it('should handle percentage below 35% as failing', () => {
        const result = CredentialEvaluationService.convertGradeToGPA(34, 'CBSE');
        expect(result.usGrade).toBe('F');
        expect(result.usGpa).toBe(0);
      });
    });

    describe('ICSE board', () => {
      it('should convert 95% to ~4.0 GPA', () => {
        const result = CredentialEvaluationService.convertGradeToGPA(95, 'ICSE');
        expect(result.usGpa).toBeCloseTo(4.0, 2);
      });

      it('should apply ICSE-specific scale', () => {
        const result = CredentialEvaluationService.convertGradeToGPA(85, 'ICSE');
        expect(result.usGpa).toBeCloseTo(3.8, 2);
      });
    });

    describe('State Board', () => {
      it('should convert with lower confidence due to variability', () => {
        const result = CredentialEvaluationService.convertGradeToGPA(75, 'State Board', 'Karnataka');
        expect(result.confidence).toBe('low');
      });

      it('should note which state for context', () => {
        const result = CredentialEvaluationService.convertGradeToGPA(75, 'State Board', 'Karnataka');
        expect(result.stateContext).toBe('Karnataka');
      });
    });

    describe('IB board', () => {
      it('should convert IB score (45 max) to US GPA', () => {
        const result = CredentialEvaluationService.convertGradeToGPA(45, 'IB');
        expect(result.usGpa).toBeCloseTo(4.0, 2);
      });

      it('should have high confidence for IB conversions', () => {
        const result = CredentialEvaluationService.convertGradeToGPA(40, 'IB');
        expect(result.confidence).toBe('high');
      });
    });
  });

  describe('getCredentialServiceRecommendation', () => {
    it('should recommend WES for most universities', () => {
      const recommendation = CredentialEvaluationService.getCredentialServiceRecommendation();
      expect(recommendation.primary).toBe('WES');
    });

    it('should recommend ECE as alternative', () => {
      const recommendation = CredentialEvaluationService.getCredentialServiceRecommendation();
      expect(recommendation.alternative).toBe('ECE');
    });

    it('should note processing time (4-6 weeks)', () => {
      const recommendation = CredentialEvaluationService.getCredentialServiceRecommendation();
      expect(recommendation.processingTime).toContain('4-6 weeks');
    });
  });

  describe('estimateEvaluationTimeline', () => {
    it('should account for document collection time', () => {
      const estimate = CredentialEvaluationService.estimateEvaluationTimeline();
      expect(estimate.documentCollectionDays).toBeGreaterThan(0);
    });

    it('should add buffer for potential issues', () => {
      const estimate = CredentialEvaluationService.estimateEvaluationTimeline();
      expect(estimate.bufferDays).toBeGreaterThan(0);
      expect(estimate.totalDays).toBe(
        estimate.documentCollectionDays + estimate.processingDays + estimate.bufferDays
      );
    });
  });
});
