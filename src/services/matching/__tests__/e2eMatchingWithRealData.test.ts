/**
 * E2E Matching Tests with Real School Data - Level 6
 *
 * Tests enhanced matching engine with actual College Scorecard data
 * Goal: Verify algorithms work correctly with 379 real schools
 */

import { calculateEnhancedProgramFit } from '../scorers/enhancedProgramFit';
import { calculateEnhancedFinancialFit } from '../scorers/enhancedFinancialFit';
import { calculateEnhancedOutcomesFit } from '../scorers/enhancedOutcomesFit';
import { calculateDiversityFit } from '../scorers/diversityFit';
import type { StudentProfile, School } from '../types/MatchingAlgorithm.types';
import * as fs from 'fs';
import * as path from 'path';

// Load real enriched school data
let realSchools: School[] = [];

beforeAll(() => {
  try {
    const dataPath = path.join(process.cwd(), 'enriched_school_data.json');
    const rawData = fs.readFileSync(dataPath, 'utf-8');
    realSchools = JSON.parse(rawData);
    console.log(`✅ Loaded ${realSchools.length} real schools for E2E testing`);
  } catch (error) {
    console.error('❌ Failed to load enriched school data:', error);
    throw error;
  }
});

describe('E2E Matching with Real School Data', () => {
  describe('Data Quality Validation', () => {
    it('should have loaded real school data', () => {
      expect(realSchools.length).toBeGreaterThan(0);
      expect(realSchools.length).toBe(378); // Current enriched data set
    });

    it('should have schools with enriched data fields', () => {
      const schoolsWithPrograms = realSchools.filter(s => s.programs).length;
      const schoolsWithDemographics = realSchools.filter(s => s.demographics).length;
      const schoolsWithEarnings = realSchools.filter(s => s.median_earnings_10_yrs).length;

      expect(schoolsWithPrograms).toBeGreaterThan(370); // 100%
      expect(schoolsWithDemographics).toBeGreaterThan(370); // 100%
      expect(schoolsWithEarnings).toBeGreaterThan(360); // 97%+
    });
  });

  describe('CS Student at Top Tech Schools', () => {
    const csStudent: StudentProfile = {
      major: 'Computer Science',
      gpa: 3.9,
      satScore: 1500,
      familyIncome: '75k-110k',
      budget: 35000,
    } as StudentProfile;

    it('should identify MIT as excellent program fit', () => {
      const mit = realSchools.find(s => s.name?.includes('Massachusetts Institute of Technology'));

      if (!mit) {
        console.warn('MIT not found in dataset');
        return;
      }

      const programScore = calculateEnhancedProgramFit(csStudent, mit);

      // MIT has strong CS program
      expect(programScore).toBeGreaterThan(15);
    });

    it('should score top CS schools highly on program fit', () => {
      // Find schools with strong CS programs (>20% computer majors)
      const strongCSSchools = realSchools
        .filter(s => s.programs?.computer && s.programs.computer > 0.20)
        .slice(0, 10); // Test top 10

      expect(strongCSSchools.length).toBeGreaterThan(5); // Should find at least 5 strong CS programs

      const scores = strongCSSchools.map(school => ({
        id: school.college_scorecard_id,
        programScore: calculateEnhancedProgramFit(csStudent, school)
      }));

      // At least half of strong CS programs should score highly
      const highScorers = scores.filter(s => s.programScore > 15);
      expect(highScorers.length).toBeGreaterThan(scores.length / 2);
    });

    it('should calculate realistic outcomes for tech schools', () => {
      const techSchools = realSchools.filter(s =>
        s.programs?.computer && s.programs.computer > 0.15
      );

      expect(techSchools.length).toBeGreaterThan(20); // Should find multiple tech schools

      const scores = techSchools.slice(0, 10).map(school => ({
        name: school.name,
        outcomesScore: calculateEnhancedOutcomesFit(csStudent, school)
      }));

      // Average outcomes score should be reasonable (not all 0s or all 10s)
      const avgScore = scores.reduce((sum, s) => sum + s.outcomesScore, 0) / scores.length;
      expect(avgScore).toBeGreaterThan(3);
      expect(avgScore).toBeLessThan(9);
    });
  });

  describe('Low-Income Student Seeking Affordable Options', () => {
    const lowIncomeStudent: StudentProfile = {
      major: 'Business',
      gpa: 3.3,
      satScore: 1150,
      familyIncome: '0-30000',
      budget: 10000,
      firstGeneration: true,
    } as StudentProfile;

    it('should find schools with good financial aid for low-income students', () => {
      // Use average_net_price as fallback (income-based data not enriched yet)
      const affordableSchools = realSchools
        .filter(s => {
          const netPrice = s.average_net_price;
          return netPrice && netPrice < 15000; // Affordable threshold
        })
        .slice(0, 50); // Test first 50

      expect(affordableSchools.length).toBeGreaterThan(20); // Should find many affordable options

      const scores = affordableSchools.map(school => ({
        id: school.college_scorecard_id,
        financialScore: calculateEnhancedFinancialFit(lowIncomeStudent, school),
        netPrice: school.average_net_price
      }));

      // Financial fit scorer should handle fallback pricing correctly
      // At least some affordable schools should score reasonably
      const highAffordability = scores.filter(s => s.financialScore > 10);
      expect(highAffordability.length).toBeGreaterThan(5);
    });

    it('should identify schools with strong first-gen support', () => {
      const firstGenFriendly = realSchools.filter(s =>
        s.first_generation_share && s.first_generation_share >= 0.25
      );

      expect(firstGenFriendly.length).toBeGreaterThan(30); // Should find multiple

      const scores = firstGenFriendly.slice(0, 20).map(school => ({
        name: school.name,
        diversityScore: calculateDiversityFit(lowIncomeStudent, school),
        firstGenShare: school.first_generation_share
      }));

      // Should score highly on diversity fit
      const avgDiversityScore = scores.reduce((sum, s) => sum + s.diversityScore, 0) / scores.length;
      expect(avgDiversityScore).toBeGreaterThan(6);
    });
  });

  describe('Hispanic Student Seeking Representation', () => {
    const hispanicStudent: StudentProfile = {
      major: 'Engineering',
      gpa: 3.6,
      satScore: 1300,
      familyIncome: '48k-75k',
      budget: 25000,
      demographics: 'Hispanic',
    } as StudentProfile;

    it('should identify Hispanic-Serving Institutions', () => {
      const hsis = realSchools.filter(s =>
        s.demographics?.race_ethnicity?.hispanic &&
        s.demographics.race_ethnicity.hispanic >= 0.25 // 25%+ = HSI
      );

      expect(hsis.length).toBeGreaterThan(20); // Should find multiple HSIs

      const scores = hsis.slice(0, 15).map(school => ({
        name: school.name,
        diversityScore: calculateDiversityFit(hispanicStudent, school),
        hispanicPercentage: school.demographics?.race_ethnicity?.hispanic
      }));

      // HSIs should score highly on diversity
      const avgScore = scores.reduce((sum, s) => sum + s.diversityScore, 0) / scores.length;
      expect(avgScore).toBeGreaterThan(7);
    });
  });

  describe('Score Distribution Analysis', () => {
    const testStudent: StudentProfile = {
      major: 'Computer Science',
      gpa: 3.5,
      satScore: 1250,
      familyIncome: '48k-75k',
      budget: 25000,
    } as StudentProfile;

    it('should produce varied program fit scores (not all same)', () => {
      const sampleSize = Math.min(100, realSchools.length);
      const scores = realSchools.slice(0, sampleSize).map(school =>
        calculateEnhancedProgramFit(testStudent, school)
      );

      // Calculate standard deviation
      const avg = scores.reduce((sum, s) => sum + s, 0) / scores.length;
      const variance = scores.reduce((sum, s) => sum + Math.pow(s - avg, 2), 0) / scores.length;
      const stdDev = Math.sqrt(variance);

      // Should have reasonable variance (not all the same)
      expect(stdDev).toBeGreaterThan(1);

      // Should have schools at different score levels
      const lowScores = scores.filter(s => s < 5);
      const midScores = scores.filter(s => s >= 5 && s < 15);
      const highScores = scores.filter(s => s >= 15);

      expect(lowScores.length).toBeGreaterThan(0);
      expect(midScores.length).toBeGreaterThan(0);
      expect(highScores.length).toBeGreaterThan(0);
    });

    it('should produce varied financial fit scores', () => {
      const sampleSize = Math.min(100, realSchools.length);
      const scores = realSchools.slice(0, sampleSize).map(school =>
        calculateEnhancedFinancialFit(testStudent, school)
      );

      const avg = scores.reduce((sum, s) => sum + s, 0) / scores.length;
      const variance = scores.reduce((sum, s) => sum + Math.pow(s - avg, 2), 0) / scores.length;
      const stdDev = Math.sqrt(variance);

      expect(stdDev).toBeGreaterThan(1);
    });

    it('should produce varied outcomes scores', () => {
      const sampleSize = Math.min(100, realSchools.length);
      const scores = realSchools.slice(0, sampleSize).map(school =>
        calculateEnhancedOutcomesFit(testStudent, school)
      );

      const avg = scores.reduce((sum, s) => sum + s, 0) / scores.length;

      // Average should be in middle range (not all max or min)
      expect(avg).toBeGreaterThan(3);
      expect(avg).toBeLessThan(8);
    });
  });

  describe('Performance Testing', () => {
    const testStudent: StudentProfile = {
      major: 'Business',
      gpa: 3.5,
      satScore: 1250,
      familyIncome: '48k-75k',
      budget: 25000,
    } as StudentProfile;

    it('should calculate program fit for 100 schools in <100ms', () => {
      const sampleSize = Math.min(100, realSchools.length);
      const schools = realSchools.slice(0, sampleSize);

      const startTime = performance.now();

      schools.forEach(school => {
        calculateEnhancedProgramFit(testStudent, school);
      });

      const endTime = performance.now();
      const duration = endTime - startTime;

      console.log(`   ⚡ Calculated program fit for ${sampleSize} schools in ${duration.toFixed(2)}ms`);
      expect(duration).toBeLessThan(100);
    });

    it('should calculate all 4 scorers for 100 schools in <500ms', () => {
      const sampleSize = Math.min(100, realSchools.length);
      const schools = realSchools.slice(0, sampleSize);

      const startTime = performance.now();

      schools.forEach(school => {
        calculateEnhancedProgramFit(testStudent, school);
        calculateEnhancedFinancialFit(testStudent, school);
        calculateEnhancedOutcomesFit(testStudent, school);
        calculateDiversityFit(testStudent, school);
      });

      const endTime = performance.now();
      const duration = endTime - startTime;

      console.log(`   ⚡ Calculated all scores for ${sampleSize} schools in ${duration.toFixed(2)}ms`);
      expect(duration).toBeLessThan(500);
    });
  });

  describe('Edge Cases with Real Data', () => {
    const testStudent: StudentProfile = {
      major: 'Computer Science',
      gpa: 3.5,
      satScore: 1250,
      familyIncome: '48k-75k',
      budget: 25000,
    } as StudentProfile;

    it('should handle schools with missing earnings data', () => {
      const schoolsWithoutEarnings = realSchools.filter(s => !s.median_earnings_10_yrs);

      if (schoolsWithoutEarnings.length > 0) {
        schoolsWithoutEarnings.forEach(school => {
          const score = calculateEnhancedOutcomesFit(testStudent, school);

          // Should not crash, should return valid score
          expect(Number.isFinite(score)).toBe(true);
          expect(score).toBeGreaterThanOrEqual(0);
          expect(score).toBeLessThanOrEqual(10);
        });
      }
    });

    it('should handle schools with missing program data', () => {
      const schoolsWithoutPrograms = realSchools.filter(s => !s.programs || Object.keys(s.programs).length === 0);

      if (schoolsWithoutPrograms.length > 0) {
        schoolsWithoutPrograms.forEach(school => {
          const score = calculateEnhancedProgramFit(testStudent, school);

          // Should return 0 for no program match
          expect(score).toBe(0);
        });
      }
    });

    it('should never return NaN or Infinity for any real school', () => {
      realSchools.forEach(school => {
        const programScore = calculateEnhancedProgramFit(testStudent, school);
        const financialScore = calculateEnhancedFinancialFit(testStudent, school);
        const outcomesScore = calculateEnhancedOutcomesFit(testStudent, school);
        const diversityScore = calculateDiversityFit(testStudent, school);

        expect(Number.isFinite(programScore)).toBe(true);
        expect(Number.isFinite(financialScore)).toBe(true);
        expect(Number.isFinite(outcomesScore)).toBe(true);
        expect(Number.isFinite(diversityScore)).toBe(true);

        expect(programScore).not.toBeNaN();
        expect(financialScore).not.toBeNaN();
        expect(outcomesScore).not.toBeNaN();
        expect(diversityScore).not.toBeNaN();
      });
    });

    it('should respect score boundaries for all real schools', () => {
      realSchools.forEach(school => {
        const programScore = calculateEnhancedProgramFit(testStudent, school);
        const financialScore = calculateEnhancedFinancialFit(testStudent, school);
        const outcomesScore = calculateEnhancedOutcomesFit(testStudent, school);
        const diversityScore = calculateDiversityFit(testStudent, school);

        // Program: 0-20, Financial: 0-25
        expect(programScore).toBeGreaterThanOrEqual(0);
        expect(programScore).toBeLessThanOrEqual(20);
        expect(financialScore).toBeGreaterThanOrEqual(0);
        expect(financialScore).toBeLessThanOrEqual(25);

        // Outcomes & Diversity: 0-10
        expect(outcomesScore).toBeGreaterThanOrEqual(0);
        expect(outcomesScore).toBeLessThanOrEqual(10);
        expect(diversityScore).toBeGreaterThanOrEqual(0);
        expect(diversityScore).toBeLessThanOrEqual(10);
      });
    });
  });

  describe('Real-World Scenarios', () => {
    it('should identify best overall matches from all 379 schools', () => {
      const idealStudent: StudentProfile = {
        major: 'Computer Science',
        gpa: 3.9,
        satScore: 1500,
        familyIncome: '48k-75k',
        budget: 25000,
        demographics: 'Asian',
        firstGeneration: true,
      } as StudentProfile;

      const allScores = realSchools.map(school => ({
        school: school.name,
        programScore: calculateEnhancedProgramFit(idealStudent, school),
        financialScore: calculateEnhancedFinancialFit(idealStudent, school),
        outcomesScore: calculateEnhancedOutcomesFit(idealStudent, school),
        diversityScore: calculateDiversityFit(idealStudent, school),
      })).map(s => ({
        ...s,
        totalScore: s.programScore + s.financialScore + s.outcomesScore + s.diversityScore
      }));

      // Sort by total score
      allScores.sort((a, b) => b.totalScore - a.totalScore);

      const top10 = allScores.slice(0, 10);

      console.log('\n🏆 Top 10 Matches for Ideal CS Student:');
      top10.forEach((match, idx) => {
        console.log(`   ${idx + 1}. ${match.school}: ${match.totalScore.toFixed(1)} pts`);
      });

      // Top matches should have strong total scores
      expect(top10[0].totalScore).toBeGreaterThan(40); // Out of 60 max

      // Should be variety in top matches (not all same score)
      const topScores = top10.map(m => m.totalScore);
      const uniqueScores = new Set(topScores);
      expect(uniqueScores.size).toBeGreaterThan(5);
    });

    it('should find safety schools for struggling student', () => {
      const strugglingStudent: StudentProfile = {
        major: 'Undecided',
        gpa: 2.8,
        satScore: 950,
        familyIncome: '0-30000',
        budget: 10000,
        firstGeneration: true,
      } as StudentProfile;

      const allScores = realSchools.map(school => ({
        school: school.name,
        financialScore: calculateEnhancedFinancialFit(strugglingStudent, school),
        diversityScore: calculateDiversityFit(strugglingStudent, school),
      })).map(s => ({
        ...s,
        totalScore: s.financialScore + s.diversityScore
      }));

      allScores.sort((a, b) => b.totalScore - a.totalScore);

      const bestMatches = allScores.filter(s => s.financialScore > 15);

      // Should find affordable options
      expect(bestMatches.length).toBeGreaterThan(20);

      console.log(`\n💰 Found ${bestMatches.length} affordable options for low-income first-gen student`);
    });
  });
});
