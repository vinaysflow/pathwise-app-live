/**
 * BRUTAL EDGE CASE TESTING
 *
 * These are the REAL tests that will break things.
 * If these all pass, THEN we can say it's production-ready.
 */

import { describe, test, expect } from 'vitest';
import { generateCrossReferencedRecommendations } from '../crossReferencedRecommendationEngine';
import type { StudentProfile } from '../../../../types/StudentProfile.types';
import type { School } from '../../../../types/School.types';
import type { Scholarship } from '../../scholarships/types';

describe('🔥 BRUTAL EDGE CASE TESTING', () => {

  describe('Financial Calculation Edge Cases', () => {
    test('School with missing tuition (should default to something sensible)', async () => {
      const student: StudentProfile = { gpa: 3.8, satScore: 1400 };
      const school: School = {
        name: 'Mystery University',
        acceptanceRate: 50,
        // NO TUITION FIELD!
      };
      const scholarships: Scholarship[] = [];

      const result = await generateCrossReferencedRecommendations(student, [school], scholarships);

      expect(result.length).toBe(1);
      // Should default to $50k (see implementation)
      expect(result[0].aidBreakdown.tuition).toBe(50000);
    });

    test('Negative net cost (over-aid scenario)', async () => {
      const student: StudentProfile = {
        gpa: 4.0,
        satScore: 1600,
        major: ['Engineering'],
        state: 'CA'
      };
      const school: School = {
        name: 'Cheap State U',
        tuition: 10000,
        averageAid: 8000,
        acceptanceRate: 80,
        gpa25: 3.0,
        gpa75: 3.5,
        sat25: 1000,
        sat75: 1200,
      };
      const scholarships: Scholarship[] = [
        {
          id: '1',
          name: 'Massive Scholarship',
          amount: 15000, // More than tuition - averageAid!
          eligibility: { minGPA: 3.5 },
          provider: 'Rich Foundation',
          description: 'Big money',
          deadline: '2025-12-31',
          applicationUrl: 'http://test.com',
          isRenewable: true
        }
      ];

      const result = await generateCrossReferencedRecommendations(student, [school], scholarships);

      // Total aid: $8k (school) + $15k (scholarship) = $23k
      // Tuition: $10k + Room & Board: $15k (default) = $25k total COA
      // Net cost: $25k - $23k = $2k

      // Implementation uses Math.max(0, totalCOA - totalAid)
      expect(result[0].netCost).toBe(2000); // $25k COA - $23k aid
      expect(result[0].totalAid).toBeGreaterThan(result[0].aidBreakdown.tuition);
    });

    test('School with $0 averageAid', async () => {
      const student: StudentProfile = { gpa: 3.5, satScore: 1300 };
      const school: School = {
        name: 'No Aid University',
        tuition: 60000,
        averageAid: 0, // Explicitly 0
        acceptanceRate: 40,
      };
      const scholarships: Scholarship[] = [];

      const result = await generateCrossReferencedRecommendations(student, [school], scholarships);

      expect(result[0].schoolAid).toBe(0);
      expect(result[0].totalAid).toBe(0);
      expect(result[0].netCost).toBe(75000); // Full tuition ($60k) + room & board ($15k)
    });

    test('School with undefined averageAid', async () => {
      const student: StudentProfile = { gpa: 3.5, satScore: 1300 };
      const school: School = {
        name: 'Unknown Aid University',
        tuition: 50000,
        // averageAid: undefined (missing)
        acceptanceRate: 40,
      };
      const scholarships: Scholarship[] = [];

      const result = await generateCrossReferencedRecommendations(student, [school], scholarships);

      // Implementation: school.averageAid || 0
      expect(result[0].schoolAid).toBe(0);
      expect(result[0].netCost).toBe(65000); // $50k tuition + $15k room & board
    });
  });

  describe('Scholarship Matching Edge Cases', () => {
    test('Student matches ZERO scholarships (low stats)', async () => {
      const student: StudentProfile = {
        gpa: 2.0,
        satScore: 800
      };
      const school: School = {
        name: 'Test University',
        tuition: 50000,
        averageAid: 5000,
        acceptanceRate: 50,
      };
      const scholarships: Scholarship[] = [
        {
          id: '1',
          name: 'High Achievers Only',
          amount: 10000,
          eligibility: { minGPA: 3.8, minSAT: 1400 },
          provider: 'Elite Foundation',
          description: 'For top students',
          deadline: '2025-12-31',
          applicationUrl: 'http://test.com',
          isRenewable: false
        }
      ];

      const result = await generateCrossReferencedRecommendations(student, [school], scholarships);

      expect(result.length).toBe(1);
      expect(result[0].applicableScholarships.length).toBe(0); // No scholarships match!
      expect(result[0].totalAid).toBe(5000); // Only school aid
      expect(result[0].netCost).toBe(60000); // $50k tuition + $15k room & board - $5k aid
    });

    test('Student with missing profile fields vs scholarship requirements', async () => {
      const student: StudentProfile = {
        gpa: 3.8,
        // NO satScore, NO major, NO state
      };
      const school: School = {
        name: 'Test U',
        tuition: 40000,
        acceptanceRate: 50,
      };
      const scholarships: Scholarship[] = [
        {
          id: '1',
          name: 'State-Specific Scholarship',
          amount: 5000,
          eligibility: {
            states: ['CA', 'NY'] // Student has no state!
          },
          provider: 'State Fund',
          description: 'For CA/NY residents',
          deadline: '2025-12-31',
          applicationUrl: 'http://test.com',
          isRenewable: false
        }
      ];

      const result = await generateCrossReferencedRecommendations(student, [school], scholarships);

      // Scholarship matcher should mark this as ineligible (state required but not provided)
      expect(result[0].applicableScholarships.length).toBe(0);
    });
  });

  describe('Data Quality Edge Cases', () => {
    test('School with ALL fields undefined (ghost school)', async () => {
      const student: StudentProfile = { gpa: 3.8, satScore: 1400 };
      const school: School = {
        name: 'Ghost University',
        // Everything else undefined
      };
      const scholarships: Scholarship[] = [];

      const result = await generateCrossReferencedRecommendations(student, [school], scholarships);

      expect(result.length).toBe(1);
      // Should not crash, should return SOMETHING
      expect(result[0].school.name).toBe('Ghost University');
      expect(result[0].matchScore).toBeGreaterThanOrEqual(0);
    });

    test('School with acceptanceRate = 0% (data error?)', async () => {
      const student: StudentProfile = { gpa: 4.0, satScore: 1600 };
      const school: School = {
        name: 'Impossible University',
        acceptanceRate: 0, // Nobody gets in?
        tuition: 50000,
      };
      const scholarships: Scholarship[] = [];

      const result = await generateCrossReferencedRecommendations(student, [school], scholarships);

      expect(result.length).toBe(1);
      // Admission probability should be very low
      expect(result[0].admissionProbability).toBeDefined();
    });

    test('School with acceptanceRate = 100% (auto-admit)', async () => {
      const student: StudentProfile = { gpa: 2.5, satScore: 900 };
      const school: School = {
        name: 'Open Admission College',
        acceptanceRate: 100, // Everyone gets in
        tuition: 20000,
      };
      const scholarships: Scholarship[] = [];

      const result = await generateCrossReferencedRecommendations(student, [school], scholarships);

      expect(result.length).toBe(1);
      // Should classify as safety
      expect(result[0].category).toBe('safety');
    });
  });

  describe('Empty Input Edge Cases', () => {
    test('Zero schools, zero scholarships', async () => {
      const student: StudentProfile = { gpa: 3.8, satScore: 1400 };

      const result = await generateCrossReferencedRecommendations(student, [], []);

      expect(result).toBeDefined();
      expect(result.length).toBe(0); // No recommendations
    });

    test('Empty student profile', async () => {
      const student: StudentProfile = {}; // NO DATA!
      const school: School = {
        name: 'Test University',
        tuition: 50000,
        acceptanceRate: 50,
      };
      const scholarships: Scholarship[] = [];

      const result = await generateCrossReferencedRecommendations(student, [school], scholarships);

      // Should not crash
      expect(result.length).toBe(1);
      expect(result[0].matchScore).toBeGreaterThanOrEqual(0);
    });

    test('Student with only GPA, no test scores', async () => {
      const student: StudentProfile = {
        gpa: 3.8
        // NO satScore, NO actScore
      };
      const school: School = {
        name: 'Test Optional University',
        tuition: 45000,
        acceptanceRate: 60,
        gpa25: 3.5,
        gpa75: 3.9,
      };
      const scholarships: Scholarship[] = [];

      const result = await generateCrossReferencedRecommendations(student, [school], scholarships);

      expect(result.length).toBe(1);
      // Should still calculate match score based on GPA only
      expect(result[0].matchScore).toBeGreaterThan(0);
    });
  });

  describe('Extreme Value Edge Cases', () => {
    test('Student budget = $0 (full scholarship hunting)', async () => {
      const student: StudentProfile = { gpa: 3.8, satScore: 1400 };
      const school: School = {
        name: 'Expensive University',
        tuition: 70000,
        averageAid: 10000,
        acceptanceRate: 50,
      };
      const scholarships: Scholarship[] = [];
      const config = { studentBudget: 0 }; // NO MONEY!

      const result = await generateCrossReferencedRecommendations(student, [school], scholarships, undefined, config);

      expect(result.length).toBe(1);
      // Net cost $60k on $0 budget → affordability score should be 0
      expect(result[0].affordabilityScore).toBe(0);
    });

    test('Student budget = $1,000,000 (money is no object)', async () => {
      const student: StudentProfile = { gpa: 3.0, satScore: 1000 };
      const school: School = {
        name: 'Expensive University',
        tuition: 80000,
        acceptanceRate: 50,
      };
      const scholarships: Scholarship[] = [];
      const config = { studentBudget: 1000000 }; // Rich!

      const result = await generateCrossReferencedRecommendations(student, [school], scholarships, undefined, config);

      expect(result.length).toBe(1);
      // Net cost $80k on $1M budget → affordability score should be 100
      expect(result[0].affordabilityScore).toBe(100);
    });

    test('Impossible student stats (GPA = 5.0, SAT = 2000)', async () => {
      const student: StudentProfile = {
        gpa: 5.0,  // Max is 4.0 (or 5.0 weighted?)
        satScore: 2000 // Max is 1600!
      };
      const school: School = {
        name: 'Test University',
        tuition: 50000,
        acceptanceRate: 50,
        gpa25: 3.5,
        gpa75: 4.0,
        sat25: 1200,
        sat75: 1400,
      };
      const scholarships: Scholarship[] = [];

      const result = await generateCrossReferencedRecommendations(student, [school], scholarships);

      // Should not crash (matching service should handle this)
      expect(result.length).toBe(1);
      expect(result[0].matchScore).toBeDefined();
    });
  });

  describe('Sorting & Ranking Edge Cases', () => {
    test('Multiple schools with identical value scores (tiebreaker)', async () => {
      const student: StudentProfile = { gpa: 3.5, satScore: 1300 };

      // Create 3 nearly identical schools
      const schools: School[] = [
        {
          name: 'School A',
          tuition: 50000,
          averageAid: 15000,
          acceptanceRate: 50,
          gpa25: 3.4,
          gpa75: 3.6,
          sat25: 1250,
          sat75: 1350,
        },
        {
          name: 'School B',
          tuition: 50000,
          averageAid: 15000,
          acceptanceRate: 50,
          gpa25: 3.4,
          gpa75: 3.6,
          sat25: 1250,
          sat75: 1350,
        },
        {
          name: 'School C',
          tuition: 50000,
          averageAid: 15000,
          acceptanceRate: 50,
          gpa25: 3.4,
          gpa75: 3.6,
          sat25: 1250,
          sat75: 1350,
        },
      ];
      const scholarships: Scholarship[] = [];

      const result = await generateCrossReferencedRecommendations(student, schools, scholarships);

      expect(result.length).toBe(3);
      // All should have same or very similar value scores
      expect(Math.abs(result[0].valueScore - result[1].valueScore)).toBeLessThan(5);
      expect(Math.abs(result[1].valueScore - result[2].valueScore)).toBeLessThan(5);
    });
  });

  describe('Performance Edge Cases', () => {
    test('100 schools (reasonable real-world scenario)', async () => {
      const student: StudentProfile = { gpa: 3.7, satScore: 1350 };

      // Generate 100 schools
      const schools: School[] = Array.from({ length: 100 }, (_, i) => ({
        name: `School ${i}`,
        tuition: 40000 + (i * 100),
        averageAid: 10000 + (i * 50),
        acceptanceRate: 20 + (i % 60),
        gpa25: 3.0 + (i % 10) * 0.1,
        gpa75: 3.5 + (i % 10) * 0.1,
        sat25: 1200 + (i % 10) * 20,
        sat75: 1400 + (i % 10) * 20,
      }));

      const scholarships: Scholarship[] = []; // No scholarships for speed

      const startTime = Date.now();
      const result = await generateCrossReferencedRecommendations(student, schools, scholarships);
      const duration = Date.now() - startTime;

      expect(result.length).toBeGreaterThan(0);
      expect(result.length).toBeLessThanOrEqual(10); // Should limit to maxRecommendations

      // Should complete in < 1 second
      console.log(`   ⏱️  100 schools processed in ${duration}ms`);
      expect(duration).toBeLessThan(1000);
    });
  });
});
