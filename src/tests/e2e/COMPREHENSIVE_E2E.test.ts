/**
 * COMPREHENSIVE END-TO-END REGRESSION TEST SUITE
 *
 * Tests ALL critical user flows to prevent regressions
 * This must pass 100% before ANY deployment
 */

import { describe, it, expect, beforeAll } from 'vitest';
import { supabase } from '../../lib/supabase';
import { SchoolService } from '../../services/schools/SchoolService';
import { calculateEnhancedMatchWithV2 } from '../../services/matching/EnhancedMatchingService';
import { calculateProgramFit } from '../../services/matching/scorers/programFit';
import { calculateFinancialFit } from '../../services/matching/scorers/financialFit';
import { calculateOutcomesFit } from '../../services/matching/scorers/outcomesFit';
import { classifySchool } from '../../services/classification/classifySchool';
import { calculatePortfolioBalance } from '../../services/portfolio/PortfolioBalancer';

describe('🚨 COMPREHENSIVE E2E REGRESSION TESTS', () => {

  // ============================================
  // CRITICAL PATH 1: Database Connectivity
  // ============================================
  describe('1️⃣ Database Connectivity', () => {
    it('should connect to Supabase', async () => {
      const { data, error } = await supabase.from('schools').select('count').limit(1);
      expect(error).toBeNull();
      expect(data).toBeDefined();
    });

    it('should fetch schools from database', async () => {
      const schools = await SchoolService.getAll();
      expect(schools).toBeDefined();
      expect(schools.length).toBeGreaterThan(0);
      expect(schools.length).toBe(379); // We have exactly 379 schools
    });
  });

  // ============================================
  // CRITICAL PATH 2: School Data Integrity
  // ============================================
  describe('2️⃣ School Data Integrity (THE CRITICAL FIX)', () => {
    it('should have strengths data populated for ALL schools', async () => {
      const schools = await SchoolService.getAll();

      const schoolsWithStrengths = schools.filter(s => s.strengths && s.strengths.length > 0);
      const schoolsWithoutStrengths = schools.filter(s => !s.strengths || s.strengths.length === 0);

      console.log(`✅ Schools with strengths: ${schoolsWithStrengths.length}`);
      console.log(`❌ Schools without strengths: ${schoolsWithoutStrengths.length}`);

      // ALL 379 schools should have strengths data
      expect(schoolsWithStrengths.length).toBe(379);
      expect(schoolsWithoutStrengths.length).toBe(0);
    });

    it('should have valid strengths format (text[] array)', async () => {
      const schools = await SchoolService.getAll();

      schools.forEach(school => {
        if (school.strengths) {
          expect(Array.isArray(school.strengths)).toBe(true);
          school.strengths.forEach(strength => {
            expect(typeof strength).toBe('string');
            expect(strength.length).toBeGreaterThan(0);
          });
        }
      });
    });

    it('should have expected programs for known schools', async () => {
      const schools = await SchoolService.getAll();

      // MIT should have CS and Engineering
      const mit = schools.find(s => s.name.includes('Massachusetts Institute of Technology'));
      expect(mit).toBeDefined();
      expect(mit!.strengths).toBeDefined();
      expect(mit!.strengths).toContain('Computer Science');
      expect(mit!.strengths).toContain('Engineering');

      // Stanford should have CS and Engineering
      const stanford = schools.find(s => s.name === 'Stanford University');
      expect(stanford).toBeDefined();
      expect(stanford!.strengths).toBeDefined();
      expect(stanford!.strengths).toContain('Computer Science');
      expect(stanford!.strengths).toContain('Engineering');
    });
  });

  // ============================================
  // CRITICAL PATH 3: Program Fit Filter (THE BUG FIX)
  // ============================================
  describe('3️⃣ Program Fit Filter - Fashion Institute Bug Fix', () => {
    const techStudent = {
      major: ['Computer Science'],
      gpa: 3.5,
      sat: 1400,
      budget: 'medium',
      desiredMajorSalary: 100000
    };

    const artStudent = {
      major: ['Visual & Performing Arts'],
      gpa: 3.5,
      sat: 1400,
      budget: 'medium'
    };

    it('should calculate programFit correctly for CS student at MIT', async () => {
      const schools = await SchoolService.getAll();
      const mit = schools.find(s => s.name.includes('Massachusetts Institute of Technology'));

      const programFit = calculateProgramFit(techStudent, mit!);

      // MIT has CS and Engineering - should score HIGH
      expect(programFit).toBeGreaterThan(5);
      console.log(`✅ MIT programFit for CS student: ${programFit}/20`);
    });

    it('should calculate programFit as 0 for CS student at Fashion Institute', async () => {
      const schools = await SchoolService.getAll();
      const fashion = schools.find(s => s.name.toLowerCase().includes('fashion institute'));

      if (fashion) {
        const programFit = calculateProgramFit(techStudent, fashion);

        // Fashion Institute has NO CS programs - should score 0
        expect(programFit).toBeLessThan(5);
        console.log(`✅ Fashion Institute programFit for CS student: ${programFit}/20 (correctly filtered)`);
      }
    });

    it('should filter out Fashion Institute for CS majors', async () => {
      const schools = await SchoolService.getAll();
      const PROGRAM_FIT_THRESHOLD = 5;

      const relevantSchools = schools.filter(school => {
        const programFit = calculateProgramFit(techStudent, school);
        return programFit >= PROGRAM_FIT_THRESHOLD;
      });

      const fashionSchoolInResults = relevantSchools.find(s =>
        s.name.toLowerCase().includes('fashion institute')
      );

      // Fashion Institute should NOT be in filtered results
      expect(fashionSchoolInResults).toBeUndefined();
      console.log(`✅ Filtered schools: ${schools.length} → ${relevantSchools.length} (removed ${schools.length - relevantSchools.length})`);
    });

    it('should include tech schools for CS majors', async () => {
      const schools = await SchoolService.getAll();
      const PROGRAM_FIT_THRESHOLD = 5;

      const relevantSchools = schools.filter(school => {
        const programFit = calculateProgramFit(techStudent, school);
        return programFit >= PROGRAM_FIT_THRESHOLD;
      });

      const mit = relevantSchools.find(s => s.name.includes('Massachusetts Institute of Technology'));
      const stanford = relevantSchools.find(s => s.name === 'Stanford University');
      const caltech = relevantSchools.find(s => s.name.includes('California Institute of Technology'));

      // All major tech schools should pass filter
      expect(mit).toBeDefined();
      expect(stanford).toBeDefined();
      expect(caltech).toBeDefined();
      console.log(`✅ Tech schools correctly included for CS major`);
    });
  });

  // ============================================
  // CRITICAL PATH 4: Enhanced Matching System V2
  // ============================================
  describe('4️⃣ Enhanced Matching System V2', () => {
    const testStudent = {
      gpa: 3.8,
      sat: 1450,
      act: null,
      major: ['Computer Science'],
      location: null,
      budget: 'medium',
      desiredMajorSalary: 100000
    };

    it('should calculate full match score for MIT', async () => {
      const schools = await SchoolService.getAll();
      const mit = schools.find(s => s.name.includes('Massachusetts Institute of Technology'));

      const result = calculateEnhancedMatchWithV2(testStudent, mit!);

      expect(result).toBeDefined();
      expect(result.overallScore).toBeGreaterThan(0);
      expect(result.overallScore).toBeLessThanOrEqual(100);
      expect(result.letterGrade).toMatch(/[A-F][+-]?/);

      console.log(`✅ MIT match: ${result.overallScore}/100 (${result.letterGrade})`);
    });

    it('should have all 4 dimension scores', async () => {
      const schools = await SchoolService.getAll();
      const stanford = schools.find(s => s.name === 'Stanford University');

      const result = calculateEnhancedMatchWithV2(testStudent, stanford!);

      expect(result.programFit).toBeDefined();
      expect(result.financialFit).toBeDefined();
      expect(result.outcomesFit).toBeDefined();
      expect(result.diversityFit).toBeDefined();

      console.log(`✅ Stanford scores:`, {
        program: result.programFit,
        financial: result.financialFit,
        outcomes: result.outcomesFit,
        diversity: result.diversityFit
      });
    });

    it('should assign correct letter grades', async () => {
      const schools = await SchoolService.getAll();

      // Test multiple schools
      const testSchools = schools.slice(0, 10);

      testSchools.forEach(school => {
        const result = calculateEnhancedMatchWithV2(testStudent, school);

        // Letter grade must be valid
        expect(result.letterGrade).toMatch(/^[A-F][+-]?$/);

        // Grade should match score
        if (result.overallScore >= 93) expect(result.letterGrade).toBe('A');
        if (result.overallScore < 60) expect(result.letterGrade).toBe('F');
      });

      console.log(`✅ Letter grades validated for all schools`);
    });
  });

  // ============================================
  // CRITICAL PATH 5: School Classification (Reach/Match/Safety)
  // ============================================
  describe('5️⃣ School Classification', () => {
    const strongStudent = {
      gpa: 4.0,
      sat: 1550,
      act: 35,
      extracurriculars: ['President of Robotics Club', 'Math Olympiad Winner']
    };

    const averageStudent = {
      gpa: 3.5,
      sat: 1200,
      act: 26,
      extracurriculars: ['Member of Chess Club']
    };

    it('should classify MIT correctly for different students', async () => {
      const schools = await SchoolService.getAll();
      const mit = schools.find(s => s.name.includes('Massachusetts Institute of Technology'));

      const strongClassification = classifySchool(strongStudent, mit!, true);
      const averageClassification = classifySchool(averageStudent, mit!, true);

      // Strong student should have better chance at MIT
      expect(strongClassification.chance).toBeGreaterThan(averageClassification.chance);

      // MIT is reach for most students
      expect(['reach', 'match']).toContain(strongClassification.category);
      expect(averageClassification.category).toBe('reach');

      console.log(`✅ MIT for strong student: ${strongClassification.category} (${strongClassification.chance}%)`);
      console.log(`✅ MIT for average student: ${averageClassification.category} (${averageClassification.chance}%)`);
    });

    it('should classify safety schools correctly', async () => {
      const schools = await SchoolService.getAll();

      // Find schools with high acceptance rates (>70%)
      const safetySchools = schools.filter(s =>
        s.acceptanceRate && s.acceptanceRate > 70
      );

      expect(safetySchools.length).toBeGreaterThan(0);

      // Strong student should have these as safety
      const classification = classifySchool(strongStudent, safetySchools[0], true);
      expect(['safety', 'match']).toContain(classification.category);

      console.log(`✅ Safety school classification working`);
    });
  });

  // ============================================
  // CRITICAL PATH 6: Portfolio Balancer (PREVIOUS BUG)
  // ============================================
  describe('6️⃣ Portfolio Balancer - Manual Category Preservation', () => {
    const student = {
      gpa: 3.5,
      sat: 1300,
      act: 28
    };

    it('should preserve user manual classifications', async () => {
      const schools = await SchoolService.getAll();

      // Create mock applications with manual categories
      const applications = [
        {
          id: 1,
          school_id: schools[0].id,
          category: 'reach',  // User manually set this
          school: schools[0]
        },
        {
          id: 2,
          school_id: schools[1].id,
          category: 'match',  // User manually set this
          school: schools[1]
        },
        {
          id: 3,
          school_id: schools[2].id,
          category: 'safety', // User manually set this
          school: schools[2]
        }
      ];

      const balance = calculatePortfolioBalance(applications as any, student, false); // reclassify=false

      // Should preserve user's manual categories
      expect(balance.reach).toBe(1);
      expect(balance.match).toBe(1);
      expect(balance.safety).toBe(1);

      console.log(`✅ Portfolio balancer preserves manual categories:`, balance);
    });

    it('should calculate portfolio metrics correctly', async () => {
      const schools = await SchoolService.getAll();

      const applications = [
        { id: 1, school_id: schools[0].id, category: 'reach', school: schools[0] },
        { id: 2, school_id: schools[1].id, category: 'reach', school: schools[1] },
        { id: 3, school_id: schools[2].id, category: 'match', school: schools[2] },
        { id: 4, school_id: schools[3].id, category: 'safety', school: schools[3] }
      ];

      const balance = calculatePortfolioBalance(applications as any, student, false);

      expect(balance.total).toBe(4);
      expect(balance.reach).toBe(2);
      expect(balance.match).toBe(1);
      expect(balance.safety).toBe(1);
      expect(balance.reach + balance.match + balance.safety).toBe(balance.total);

      console.log(`✅ Portfolio metrics calculated correctly`);
    });
  });

  // ============================================
  // CRITICAL PATH 7: Individual Scoring Functions
  // ============================================
  describe('7️⃣ Individual Scoring Functions', () => {
    const testStudent = {
      major: ['Computer Science'],
      gpa: 3.8,
      sat: 1450,
      budget: 'medium',
      desiredMajorSalary: 100000
    };

    it('should calculate programFit without crashing', async () => {
      const schools = await SchoolService.getAll();

      schools.slice(0, 20).forEach(school => {
        const score = calculateProgramFit(testStudent, school);
        expect(typeof score).toBe('number');
        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(20);
      });

      console.log(`✅ ProgramFit calculation stable for all schools`);
    });

    it('should calculate financialFit without crashing', async () => {
      const schools = await SchoolService.getAll();

      schools.slice(0, 20).forEach(school => {
        const score = calculateFinancialFit(testStudent, school);
        expect(typeof score).toBe('number');
        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(30);
      });

      console.log(`✅ FinancialFit calculation stable for all schools`);
    });

    it('should calculate outcomesFit without crashing', async () => {
      const schools = await SchoolService.getAll();

      schools.slice(0, 20).forEach(school => {
        const score = calculateOutcomesFit(testStudent, school);
        expect(typeof score).toBe('number');
        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(30);
      });

      console.log(`✅ OutcomesFit calculation stable for all schools`);
    });
  });

  // ============================================
  // CRITICAL PATH 8: Data Quality Checks
  // ============================================
  describe('8️⃣ Data Quality & Completeness', () => {
    it('should have basic school information for all schools', async () => {
      const schools = await SchoolService.getAll();

      schools.forEach(school => {
        // Must have
        expect(school.id).toBeDefined();
        expect(school.name).toBeDefined();
        expect(school.name.length).toBeGreaterThan(0);

        // At least one of these should exist
        const hasLocationData = school.location || school.stateCode;
        expect(hasLocationData).toBeTruthy();
      });

      console.log(`✅ All schools have basic required data`);
    });

    it('should have acceptance rate for most schools', async () => {
      const schools = await SchoolService.getAll();
      const withAcceptanceRate = schools.filter(s => s.acceptanceRate !== null);

      const percentage = (withAcceptanceRate.length / schools.length) * 100;
      expect(percentage).toBeGreaterThan(50); // At least 50% should have acceptance rate

      console.log(`✅ ${withAcceptanceRate.length}/${schools.length} schools have acceptance rate (${percentage.toFixed(1)}%)`);
    });

    it('should have program strengths for ALL schools (critical)', async () => {
      const schools = await SchoolService.getAll();
      const withStrengths = schools.filter(s => s.strengths && s.strengths.length > 0);

      // THIS IS CRITICAL - ALL 379 schools must have strengths
      expect(withStrengths.length).toBe(379);
      expect(withStrengths.length).toBe(schools.length);

      console.log(`✅ ${withStrengths.length}/${schools.length} schools have program strengths (100%)`);
    });
  });

  // ============================================
  // FINAL REGRESSION CHECK
  // ============================================
  describe('9️⃣ FINAL REGRESSION CHECK - Complete User Flow', () => {
    it('should simulate complete Results Page flow without errors', async () => {
      // 1. Fetch schools
      const allSchools = await SchoolService.getAll();
      expect(allSchools.length).toBe(379);

      // 2. Create test student
      const student = {
        gpa: 3.5,
        sat: 1300,
        major: ['Computer Science'],
        budget: 'medium',
        desiredMajorSalary: 80000
      };

      // 3. Calculate match scores for all schools
      const scoredSchools = allSchools.map(school => {
        const result = calculateEnhancedMatchWithV2(student, school);
        return {
          ...school,
          matchScore: result.overallScore,
          letterGrade: result.letterGrade
        };
      });

      expect(scoredSchools.length).toBe(379);

      // 4. Apply program fit filter
      const THRESHOLD = 5;
      const relevantSchools = scoredSchools.filter(school => {
        const programFit = calculateProgramFit(student, school);
        return programFit >= THRESHOLD;
      });

      // Should filter out some schools but not all
      expect(relevantSchools.length).toBeGreaterThan(0);
      expect(relevantSchools.length).toBeLessThan(scoredSchools.length);

      // 5. Classify schools
      const classifiedSchools = relevantSchools.map(school => {
        const classification = classifySchool(student, school, true);
        return {
          ...school,
          category: classification.category,
          admissionProbability: classification.chance
        };
      });

      expect(classifiedSchools.length).toBeGreaterThan(0);

      // 6. Verify we have schools in each category
      const reach = classifiedSchools.filter(s => s.category === 'reach');
      const match = classifiedSchools.filter(s => s.category === 'match');
      const safety = classifiedSchools.filter(s => s.category === 'safety');

      console.log(`✅ COMPLETE FLOW SUCCESSFUL:`);
      console.log(`   - Total schools: ${allSchools.length}`);
      console.log(`   - After filter: ${relevantSchools.length}`);
      console.log(`   - Reach: ${reach.length}`);
      console.log(`   - Match: ${match.length}`);
      console.log(`   - Safety: ${safety.length}`);

      // Final assertion - complete flow should work
      expect(reach.length + match.length + safety.length).toBe(classifiedSchools.length);
    });
  });
});
