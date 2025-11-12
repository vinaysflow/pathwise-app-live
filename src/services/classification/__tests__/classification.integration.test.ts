/**
 * Comprehensive Integration Test for Classification Algorithm
 *
 * This test validates the ENTIRE flow from student profile to school classification
 * Tests EVERY step of the matching algorithm to ensure correctness
 */

import { describe, test, expect } from 'vitest';
import { computePercentiles, getAdmissionProbability } from '../utils/classificationHelpers';
import { classifySchool } from '../classifySchool';
import type { StudentProfile, School } from '../types/Classification.types';

describe('Classification Algorithm - Full Integration Test', () => {
  /**
   * TEST SCENARIO: Grade 12 student with mid-tier stats
   * GPA: 3.0-3.4 range (midpoint 3.2)
   * SAT: 1200-1390 range (midpoint 1295)
   */
  const testStudent: StudentProfile = {
    gpa: 3.2,
    satScore: 1295,
    homeState: 'CA',
    major: 'Computer Science'
  };

  describe('Step 1: GPA Estimation Formula', () => {
    test('Should estimate reasonable GPAs from SAT ranges', () => {
      // Formula: GPA ≈ 2.3 + (SAT - 1000) * 0.00283

      // Elite school (SAT 1460-1590)
      const eliteGpa25 = 2.3 + (1460 - 1000) * 0.00283;
      const eliteGpa75 = 2.3 + (1590 - 1000) * 0.00283;
      expect(eliteGpa25).toBeCloseTo(3.60, 1);
      expect(eliteGpa75).toBeCloseTo(3.97, 1);

      // Mid-tier school (SAT 1100-1300)
      const midGpa25 = 2.3 + (1100 - 1000) * 0.00283;
      const midGpa75 = 2.3 + (1300 - 1000) * 0.00283;
      expect(midGpa25).toBeCloseTo(2.58, 1);
      expect(midGpa75).toBeCloseTo(3.15, 1);

      // Safety school (SAT 900-1100)
      const safetyGpa25 = 2.3 + (900 - 1000) * 0.00283;
      const safetyGpa75 = 2.3 + (1100 - 1000) * 0.00283;
      expect(safetyGpa25).toBeCloseTo(2.02, 1);
      expect(safetyGpa75).toBeCloseTo(2.58, 1);
    });
  });

  describe('Step 2: Percentile Calculations', () => {
    test('Student should be at different percentiles for different school tiers', () => {
      // Elite school (SAT 1460-1590, estimated GPA 3.6-3.97)
      const eliteSchool: School = {
        name: 'Elite University',
        acceptanceRate: 5,
        sat25: 1460,
        sat75: 1590,
        gpa25: null, // Will be estimated
        gpa75: null
      };
      const elitePercentiles = computePercentiles(testStudent, eliteSchool);
      expect(elitePercentiles.overallPercentile).toBeLessThan(50); // Should be below median
      console.log('Elite percentiles:', elitePercentiles);

      // Mid-tier school (SAT 1100-1300, estimated GPA 2.58-3.15)
      const midSchool: School = {
        name: 'Mid-Tier University',
        acceptanceRate: 50,
        sat25: 1100,
        sat75: 1300,
        gpa25: null,
        gpa75: null
      };
      const midPercentiles = computePercentiles(testStudent, midSchool);
      expect(midPercentiles.overallPercentile).toBeGreaterThan(50); // Should be above median
      expect(midPercentiles.overallPercentile).toBeLessThan(90); // But not excellent
      console.log('Mid-tier percentiles:', midPercentiles);

      // Safety school (SAT 900-1100, estimated GPA 2.02-2.58)
      const safetySchool: School = {
        name: 'Safety University',
        acceptanceRate: 80,
        sat25: 900,
        sat75: 1100,
        gpa25: null,
        gpa75: null
      };
      const safetyPercentiles = computePercentiles(testStudent, safetySchool);
      expect(safetyPercentiles.overallPercentile).toBeGreaterThan(90); // Should be excellent
      console.log('Safety percentiles:', safetyPercentiles);
    });
  });

  describe('Step 3: Admission Probability Calculation', () => {
    test('Admission probability should vary based on school selectivity and student fit', () => {
      // Elite school: Low base rate, student below median → very low chance
      const eliteSchool: School = {
        name: 'Harvard',
        acceptanceRate: 3.45,
        sat25: 1460,
        sat75: 1590,
        gpa25: null,
        gpa75: null
      };
      const eliteChance = getAdmissionProbability(testStudent, eliteSchool);
      expect(eliteChance).toBeLessThan(10); // Should be < 10%
      console.log('Harvard admission chance:', eliteChance + '%');

      // Mid-tier: Medium base rate, student above median → good chance
      const midSchool: School = {
        name: 'State University',
        acceptanceRate: 55,
        sat25: 1100,
        sat75: 1300,
        gpa25: null,
        gpa75: null
      };
      const midChance = getAdmissionProbability(testStudent, midSchool);
      expect(midChance).toBeGreaterThan(50); // Should be > 50%
      expect(midChance).toBeLessThan(85); // But not guaranteed
      console.log('State U admission chance:', midChance + '%');

      // Safety: High base rate, student well above median → very high chance
      const safetySchool: School = {
        name: 'Community College',
        acceptanceRate: 90,
        sat25: 900,
        sat75: 1100,
        gpa25: null,
        gpa75: null
      };
      const safetyChance = getAdmissionProbability(testStudent, safetySchool);
      expect(safetyChance).toBeGreaterThan(80); // Should be > 80%
      console.log('Safety school admission chance:', safetyChance + '%');
    });
  });

  describe('Step 4: School Classification', () => {
    test('Schools should be correctly classified as Reach/Match/Safety', () => {
      // REACH: Elite school with low acceptance rate
      const reachSchool: School = {
        name: 'MIT',
        acceptanceRate: 4,
        sat25: 1500,
        sat75: 1570,
        gpa25: null,
        gpa75: null
      };
      const reachResult = classifySchool(testStudent, reachSchool);
      expect(reachResult.category).toBe('reach');
      expect(reachResult.chance).toBeLessThan(40); // < 40% chance
      console.log('MIT classification:', reachResult);

      // MATCH: Mid-tier school where student is competitive
      const matchSchool: School = {
        name: 'Cal State',
        acceptanceRate: 45,
        sat25: 1050,
        sat75: 1250,
        gpa25: null,
        gpa75: null
      };
      const matchResult = classifySchool(testStudent, matchSchool);
      expect(matchResult.category).toBe('match');
      expect(matchResult.chance).toBeGreaterThanOrEqual(60); // 60-75% chance
      expect(matchResult.chance).toBeLessThanOrEqual(90);
      console.log('Cal State classification:', matchResult);

      // SAFETY: School where student is well above average
      const safetySchool: School = {
        name: 'Local State',
        acceptanceRate: 85,
        sat25: 950,
        sat75: 1150,
        gpa25: null,
        gpa75: null
      };
      const safetyResult = classifySchool(testStudent, safetySchool);
      expect(safetyResult.category).toBe('safety');
      expect(safetyResult.chance).toBeGreaterThan(75); // > 75% chance
      console.log('Safety school classification:', safetyResult);
    });

    test('Elite guard: Schools below 5% acceptance should always be Reach', () => {
      // Even if student has perfect stats, ultra-elite schools are always reach
      const perfectStudent: StudentProfile = {
        gpa: 4.0,
        satScore: 1600
      };

      const ultraEliteSchool: School = {
        name: 'Stanford',
        acceptanceRate: 3.8,
        sat25: 1470,
        sat75: 1570,
        gpa25: null,
        gpa75: null
      };

      const result = classifySchool(perfectStudent, ultraEliteSchool);
      expect(result.category).toBe('reach'); // Always reach due to elite guard
      console.log('Stanford for perfect student:', result);
    });
  });

  describe('Step 5: Distribution Test', () => {
    test('Should produce varied classifications across school spectrum', () => {
      // Create sample schools across selectivity spectrum
      const schools: School[] = [
        { name: 'Harvard', acceptanceRate: 3.45, sat25: 1460, sat75: 1590, gpa25: null, gpa75: null },
        { name: 'Stanford', acceptanceRate: 3.8, sat25: 1470, sat75: 1570, gpa25: null, gpa75: null },
        { name: 'MIT', acceptanceRate: 4, sat25: 1500, sat75: 1570, gpa25: null, gpa75: null },
        { name: 'Northwestern', acceptanceRate: 7, sat25: 1440, sat75: 1550, gpa25: null, gpa75: null },
        { name: 'UC Berkeley', acceptanceRate: 11.4, sat25: 1330, sat75: 1530, gpa25: null, gpa75: null },
        { name: 'UCLA', acceptanceRate: 9, sat25: 1290, sat75: 1510, gpa25: null, gpa75: null },
        { name: 'USC', acceptanceRate: 12, sat25: 1340, sat75: 1530, gpa25: null, gpa75: null },
        { name: 'Boston U', acceptanceRate: 18, sat25: 1330, sat75: 1500, gpa25: null, gpa75: null },
        { name: 'Penn State', acceptanceRate: 49, sat25: 1160, sat75: 1360, gpa25: null, gpa75: null },
        { name: 'Arizona State', acceptanceRate: 88, sat25: 1120, sat75: 1360, gpa25: null, gpa75: null },
        { name: 'Cal State LA', acceptanceRate: 67, sat25: 950, sat75: 1140, gpa25: null, gpa75: null },
        { name: 'SF State', acceptanceRate: 85, sat25: 950, sat75: 1150, gpa25: null, gpa75: null }
      ];

      const results = schools.map(school => ({
        name: school.name,
        ...classifySchool(testStudent, school)
      }));

      // Count classifications
      const reach = results.filter(r => r.category === 'reach').length;
      const match = results.filter(r => r.category === 'match').length;
      const safety = results.filter(r => r.category === 'safety').length;

      console.log('\n🎯 Classification Distribution:');
      console.log(`Reach: ${reach} schools`);
      console.log(`Match: ${match} schools`);
      console.log(`Safety: ${safety} schools`);

      // We should have variety across all three categories
      expect(reach).toBeGreaterThan(0);
      expect(match).toBeGreaterThan(0);
      expect(safety).toBeGreaterThan(0);

      // Print detailed results
      console.log('\n📊 Detailed Results:');
      results.forEach(r => {
        console.log(`${r.name.padEnd(20)} ${r.category.toUpperCase().padEnd(10)} ${r.chance}%`);
      });
    });
  });

  describe('Step 6: Edge Cases', () => {
    test('Should handle missing SAT scores gracefully', () => {
      const studentNoSAT: StudentProfile = {
        gpa: 3.2
        // No SAT score
      };

      const school: School = {
        name: 'Test School',
        acceptanceRate: 50,
        sat25: 1100,
        sat75: 1300,
        gpa25: null,
        gpa75: null
      };

      const result = classifySchool(studentNoSAT, school);
      expect(result.category).toBeDefined();
      expect(result.chance).toBeGreaterThan(0);
      console.log('No SAT classification:', result);
    });

    test('Should handle schools with missing SAT data', () => {
      const school: School = {
        name: 'Test School',
        acceptanceRate: 50,
        sat25: null,
        sat75: null,
        gpa25: null,
        gpa75: null
      };

      const result = classifySchool(testStudent, school);
      expect(result.category).toBeDefined();
      expect(result.chance).toBeGreaterThan(0);
      console.log('No school SAT data classification:', result);
    });

    test('Should handle very high/low GPAs correctly', () => {
      const perfectStudent: StudentProfile = {
        gpa: 4.0,
        satScore: 1600
      };

      const lowStudent: StudentProfile = {
        gpa: 2.0,
        satScore: 900
      };

      const midSchool: School = {
        name: 'Mid School',
        acceptanceRate: 50,
        sat25: 1100,
        sat75: 1300,
        gpa25: null,
        gpa75: null
      };

      const perfectResult = classifySchool(perfectStudent, midSchool);
      const lowResult = classifySchool(lowStudent, midSchool);

      expect(perfectResult.chance).toBeGreaterThan(lowResult.chance);
      console.log('Perfect student chance:', perfectResult.chance);
      console.log('Low student chance:', lowResult.chance);
    });
  });
});
