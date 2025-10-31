/**
 * Financial Calculations Tests
 *
 * Tests for EFC, merit aid, and net price calculations
 */

import { describe, it, expect } from 'vitest';
import {
  calculateEFC,
  calculateMeritAid,
  calculateNetPrice
} from '../utils/financialCalculations';
import type { SchoolCost, FamilyProfile, StudentProfile } from '../types/Financial.types';

describe('financialCalculations', () => {
  describe('calculateEFC', () => {
    it('calculates EFC for typical middle-income family', () => {
      const efc = calculateEFC(80000, 4, 50000, 1);

      // Income: $80k - $42k (protection) = $38k available
      // Income contribution: $38k * 22% = $8,360
      // Assets: $50k - $50k (protection) = $0 available
      // Asset contribution: $0
      // Total: $8,360
      expect(efc).toBe(8360);
    });

    it('calculates EFC for low-income family', () => {
      const efc = calculateEFC(30000, 4, 5000, 1);

      // Income: $30k - $42k (protection) = $0 available (capped at 0)
      // EFC should be 0
      expect(efc).toBe(0);
    });

    it('calculates EFC for high-income family', () => {
      const efc = calculateEFC(200000, 4, 100000, 1);

      // Income: $200k - $42k (protection) = $158k available
      // Income contribution: $158k * 22% = $34,760
      // Assets: $100k - $50k (protection) = $50k available
      // Asset contribution: $50k * 12% = $6,000
      // Total: $40,760
      expect(efc).toBe(40760);
    });

    it('divides EFC by number in college', () => {
      const efcOne = calculateEFC(100000, 4, 50000, 1);
      const efcTwo = calculateEFC(100000, 4, 50000, 2);

      expect(efcTwo).toBe(Math.round(efcOne / 2));
    });

    it('caps EFC at 50% of family income', () => {
      const efc = calculateEFC(50000, 2, 500000, 1);

      // Without cap, asset contribution alone would be huge
      // Cap ensures EFC ≤ $25,000 (50% of $50k income)
      expect(efc).toBeLessThanOrEqual(25000);
    });

    it('handles no assets (default value)', () => {
      const efc = calculateEFC(60000, 3);

      expect(efc).toBeGreaterThanOrEqual(0);
      expect(Number.isInteger(efc)).toBe(true);
    });

    it('handles single person in college (default value)', () => {
      const efc = calculateEFC(60000, 3, 20000);

      expect(efc).toBeGreaterThanOrEqual(0);
      expect(Number.isInteger(efc)).toBe(true);
    });

    it('returns integer values', () => {
      const efc = calculateEFC(75432, 3, 123456, 1);

      expect(Number.isInteger(efc)).toBe(true);
    });

    it('never returns negative EFC', () => {
      const efc = calculateEFC(15000, 6, 0, 1);

      expect(efc).toBeGreaterThanOrEqual(0);
    });

    it('increases income protection with family size', () => {
      const efc2 = calculateEFC(60000, 2, 0, 1);
      const efc4 = calculateEFC(60000, 4, 0, 1);

      // Family of 4 has $14k more income protection than family of 2
      // So EFC should be lower for family of 4
      expect(efc4).toBeLessThan(efc2);
    });
  });

  describe('calculateMeritAid', () => {
    const school: SchoolCost = {
      name: 'Test University',
      tuition: 50000
    };

    it('awards 30% for high achievers (GPA 3.8+, SAT 1400+)', () => {
      const student: StudentProfile = {
        gpa: 3.9,
        sat: 1450
      };

      const meritAid = calculateMeritAid(school, student);

      expect(meritAid).toBe(15000); // 30% of $50k
    });

    it('awards 20% for above-average students (GPA 3.5+, SAT 1300+)', () => {
      const student: StudentProfile = {
        gpa: 3.6,
        sat: 1350
      };

      const meritAid = calculateMeritAid(school, student);

      expect(meritAid).toBe(10000); // 20% of $50k
    });

    it('awards 10% for average students (GPA 3.3+, SAT 1200+)', () => {
      const student: StudentProfile = {
        gpa: 3.4,
        sat: 1250
      };

      const meritAid = calculateMeritAid(school, student);

      expect(meritAid).toBe(5000); // 10% of $50k
    });

    it('awards no merit aid for below-threshold students', () => {
      const student: StudentProfile = {
        gpa: 3.0,
        sat: 1100
      };

      const meritAid = calculateMeritAid(school, student);

      expect(meritAid).toBe(0);
    });

    it('adds 5% bonus for first-generation students', () => {
      const student: StudentProfile = {
        gpa: 3.9,
        sat: 1450,
        firstGeneration: true
      };

      const meritAid = calculateMeritAid(school, student);

      // 30% base + 5% first-gen = 35% total
      expect(meritAid).toBe(17500); // 35% of $50k
    });

    it('adds 5% bonus even with no other merit aid', () => {
      const student: StudentProfile = {
        gpa: 3.0,
        sat: 1100,
        firstGeneration: true
      };

      const meritAid = calculateMeritAid(school, student);

      expect(meritAid).toBe(2500); // 5% of $50k
    });

    it('handles string GPA values', () => {
      const student: StudentProfile = {
        gpa: '3.8',
        sat: 1400
      };

      const meritAid = calculateMeritAid(school, student);

      expect(meritAid).toBe(15000);
    });

    it('handles string SAT values', () => {
      const student: StudentProfile = {
        gpa: 3.8,
        sat: '1400'
      };

      const meritAid = calculateMeritAid(school, student);

      expect(meritAid).toBe(15000);
    });

    it('converts ACT to SAT when SAT not provided', () => {
      const student: StudentProfile = {
        gpa: 3.8,
        act: 32 // Should convert to ~1880 SAT (above 1400 threshold)
      };

      const meritAid = calculateMeritAid(school, student);

      expect(meritAid).toBe(15000); // 30% of $50k
    });

    it('uses default SAT 1000 when no test scores provided', () => {
      const student: StudentProfile = {
        gpa: 3.8
      };

      const meritAid = calculateMeritAid(school, student);

      // GPA qualifies but test score doesn't
      expect(meritAid).toBe(0);
    });

    it('returns integer values', () => {
      const student: StudentProfile = {
        gpa: 3.9,
        sat: 1450
      };

      const meritAid = calculateMeritAid(school, student);

      expect(Number.isInteger(meritAid)).toBe(true);
    });

    it('requires both GPA and test score thresholds', () => {
      // High GPA, low test score
      const student1: StudentProfile = {
        gpa: 3.9,
        sat: 1100
      };

      // Low GPA, high test score
      const student2: StudentProfile = {
        gpa: 3.0,
        sat: 1500
      };

      expect(calculateMeritAid(school, student1)).toBe(0);
      expect(calculateMeritAid(school, student2)).toBe(0);
    });
  });

  describe('calculateNetPrice', () => {
    const school: SchoolCost = {
      name: 'Test University',
      tuition: 40000
    };

    const familyProfile: FamilyProfile = {
      income: 80000,
      size: 4,
      assets: 50000,
      numInCollege: 1
    };

    const studentProfile: StudentProfile = {
      gpa: 3.7,
      sat: 1350
    };

    it('calculates complete financial breakdown', () => {
      const result = calculateNetPrice(school, familyProfile, studentProfile);

      expect(result).toHaveProperty('totalCost');
      expect(result).toHaveProperty('efc');
      expect(result).toHaveProperty('needBasedAid');
      expect(result).toHaveProperty('meritAid');
      expect(result).toHaveProperty('workStudy');
      expect(result).toHaveProperty('netPrice');
      expect(result).toHaveProperty('breakdown');
    });

    it('includes room and board in total cost', () => {
      const result = calculateNetPrice(school, familyProfile, studentProfile);

      // Total cost = tuition ($40k) + estimated expenses ($15k)
      expect(result.totalCost).toBe(55000);
    });

    it('calculates need-based aid as 70% of demonstrated need', () => {
      const lowIncomeFamily: FamilyProfile = {
        income: 30000,
        size: 4,
        assets: 5000,
        numInCollege: 1
      };

      const result = calculateNetPrice(school, lowIncomeFamily, studentProfile);

      // EFC should be ~0 for low-income family
      // Demonstrated need = $55k - $0 = $55k
      // Need-based aid = 70% of $55k = $38,500
      expect(result.efc).toBe(0);
      expect(result.needBasedAid).toBe(38500);
    });

    it('includes merit aid in calculation', () => {
      const highAchiever: StudentProfile = {
        gpa: 3.9,
        sat: 1450
      };

      const result = calculateNetPrice(school, familyProfile, highAchiever);

      // Should receive 30% merit aid = $12,000
      expect(result.meritAid).toBe(12000);
    });

    it('calculates work-study as 5% of cost, capped at $3k', () => {
      const result = calculateNetPrice(school, familyProfile, studentProfile);

      // 5% of $55k = $2,750
      expect(result.workStudy).toBe(2750);
    });

    it('caps work-study at $3,000', () => {
      const expensiveSchool: SchoolCost = {
        name: 'Expensive University',
        tuition: 70000 // Total cost = $85k, 5% = $4,250
      };

      const result = calculateNetPrice(expensiveSchool, familyProfile, studentProfile);

      expect(result.workStudy).toBe(3000);
    });

    it('calculates net price correctly', () => {
      const result = calculateNetPrice(school, familyProfile, studentProfile);

      // Net price = total - need-based - merit - work-study
      const expectedNetPrice = result.totalCost - result.needBasedAid - result.meritAid - result.workStudy;

      expect(result.netPrice).toBe(Math.round(expectedNetPrice));
    });

    it('never returns negative net price', () => {
      const highAidFamily: FamilyProfile = {
        income: 20000,
        size: 5,
        assets: 0,
        numInCollege: 1
      };

      const highAchiever: StudentProfile = {
        gpa: 4.0,
        sat: 1600,
        firstGeneration: true
      };

      const result = calculateNetPrice(school, highAidFamily, highAchiever);

      expect(result.netPrice).toBeGreaterThanOrEqual(0);
    });

    it('includes detailed breakdown', () => {
      const result = calculateNetPrice(school, familyProfile, studentProfile);

      expect(result.breakdown).toHaveProperty('grants');
      expect(result.breakdown).toHaveProperty('scholarships');
      expect(result.breakdown).toHaveProperty('workStudy');
      expect(result.breakdown).toHaveProperty('loans');
    });

    it('breakdown grants equals need-based aid', () => {
      const result = calculateNetPrice(school, familyProfile, studentProfile);

      expect(result.breakdown.grants).toBe(result.needBasedAid);
    });

    it('breakdown scholarships equals merit aid', () => {
      const result = calculateNetPrice(school, familyProfile, studentProfile);

      expect(result.breakdown.scholarships).toBe(result.meritAid);
    });

    it('breakdown work-study matches work-study amount', () => {
      const result = calculateNetPrice(school, familyProfile, studentProfile);

      expect(result.breakdown.workStudy).toBe(result.workStudy);
    });

    it('calculates loans as gap between net price and EFC', () => {
      const result = calculateNetPrice(school, familyProfile, studentProfile);

      const expectedLoans = Math.max(0, result.netPrice - result.efc);

      expect(result.breakdown.loans).toBe(Math.round(expectedLoans));
    });

    it('returns integer values for all amounts', () => {
      const result = calculateNetPrice(school, familyProfile, studentProfile);

      expect(Number.isInteger(result.totalCost)).toBe(true);
      expect(Number.isInteger(result.efc)).toBe(true);
      expect(Number.isInteger(result.needBasedAid)).toBe(true);
      expect(Number.isInteger(result.meritAid)).toBe(true);
      expect(Number.isInteger(result.workStudy)).toBe(true);
      expect(Number.isInteger(result.netPrice)).toBe(true);
      expect(Number.isInteger(result.breakdown.grants)).toBe(true);
      expect(Number.isInteger(result.breakdown.scholarships)).toBe(true);
      expect(Number.isInteger(result.breakdown.workStudy)).toBe(true);
      expect(Number.isInteger(result.breakdown.loans)).toBe(true);
    });

    it('works with optional family profile properties', () => {
      const minimalFamily: FamilyProfile = {
        income: 60000,
        size: 3
      };

      const result = calculateNetPrice(school, minimalFamily, studentProfile);

      expect(result.netPrice).toBeGreaterThanOrEqual(0);
      expect(Number.isInteger(result.netPrice)).toBe(true);
    });

    it('works with optional student profile properties', () => {
      const minimalStudent: StudentProfile = {
        gpa: 3.5
      };

      const result = calculateNetPrice(school, familyProfile, minimalStudent);

      expect(result.netPrice).toBeGreaterThanOrEqual(0);
      expect(Number.isInteger(result.netPrice)).toBe(true);
    });
  });
});
