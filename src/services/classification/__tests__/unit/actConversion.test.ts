import { describe, it, expect } from 'vitest';
import { convertActToSat } from '../../utils/classificationHelpers';
import { classifySchool } from '../../classifySchool';

describe('ACT to SAT Conversion', () => {
  describe('Official CollegeBoard Conversion Table', () => {
    it('should convert ACT 36 to SAT 1600', () => {
      expect(convertActToSat(36)).toBe(1600);
    });

    it('should convert ACT 35 to SAT 1560', () => {
      expect(convertActToSat(35)).toBe(1560);
    });

    it('should convert ACT 34 to SAT 1520', () => {
      expect(convertActToSat(34)).toBe(1520);
    });

    it('should convert ACT 33 to SAT 1490', () => {
      expect(convertActToSat(33)).toBe(1490);
    });

    it('should convert ACT 32 to SAT 1450', () => {
      expect(convertActToSat(32)).toBe(1450);
    });

    it('should convert ACT 30 to SAT 1390', () => {
      expect(convertActToSat(30)).toBe(1390);
    });

    it('should convert ACT 28 to SAT 1310', () => {
      expect(convertActToSat(28)).toBe(1310);
    });

    it('should convert ACT 25 to SAT 1210', () => {
      expect(convertActToSat(25)).toBe(1210);
    });

    it('should convert ACT 20 to SAT 1040', () => {
      expect(convertActToSat(20)).toBe(1040);
    });

    it('should convert ACT 15 to SAT 890', () => {
      expect(convertActToSat(15)).toBe(890);
    });

    it('should convert ACT 12 to SAT 800', () => {
      expect(convertActToSat(12)).toBe(800);
    });
  });

  describe('Edge Cases', () => {
    it('should handle ACT scores below 12 (return minimum SAT 800)', () => {
      expect(convertActToSat(10)).toBe(800);
      expect(convertActToSat(5)).toBe(800);
    });

    it('should handle ACT scores above 36 (return maximum SAT 1600)', () => {
      expect(convertActToSat(37)).toBe(1600);
      expect(convertActToSat(40)).toBe(1600);
    });

    it('should handle invalid ACT scores (return default)', () => {
      expect(convertActToSat(0)).toBe(800);
      expect(convertActToSat(-5)).toBe(800);
    });

    it('should handle decimal ACT scores (round to nearest)', () => {
      expect(convertActToSat(29.5)).toBe(1390); // Rounds to 30
      expect(convertActToSat(29.4)).toBe(1350); // Rounds to 29
    });
  });

  describe('Integration with Classification', () => {
    it('should correctly classify ACT-only student', () => {
      const student = { gpa: 3.7, actScore: 30, satScore: undefined };
      const school = {
        name: 'Test U',
        acceptanceRate: 40,
        gpa25: 3.5,
        gpa75: 3.9,
        sat25: 1200,
        sat75: 1400,
      };

      // ACT 30 = SAT 1390 (above 75th percentile)
      const classification = classifySchool(student, school);

      expect(classification.category).toBe('match'); // Should be match (40%+ base)
      expect(classification.chance).toBeGreaterThan(40); // Strong chance
    });

    it('should give same classification for equivalent ACT and SAT', () => {
      const schoolData = {
        name: 'Test U',
        acceptanceRate: 40,
        gpa25: 3.5,
        gpa75: 3.9,
        sat25: 1200,
        sat75: 1400,
      };

      const studentWithSAT = { gpa: 3.7, satScore: 1390 };
      const studentWithACT = { gpa: 3.7, actScore: 30 }; // ACT 30 = SAT 1390

      const classificationSAT = classifySchool(studentWithSAT, schoolData);
      const classificationACT = classifySchool(studentWithACT, schoolData);

      expect(classificationACT.category).toBe(classificationSAT.category);
      expect(classificationACT.chance).toBeCloseTo(classificationSAT.chance, 0);
    });
  });
});
