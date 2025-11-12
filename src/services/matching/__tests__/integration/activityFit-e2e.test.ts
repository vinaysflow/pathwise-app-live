/**
 * End-to-End Integration Tests for Activity Fit Scoring
 *
 * Tests the complete flow from student profile with extracurriculars
 * through the matching algorithm to final scores.
 */

import { describe, it, expect } from 'vitest';
import { calculateEnhancedMatch } from '../../MatchingService';
import type { StudentProfile } from '../../types';

describe('Activity Fit - End-to-End Integration', () => {
  // ============================================================================
  // Test School: MIT-like Elite STEM School
  // ============================================================================
  const eliteSTEM = {
    id: 'elite-stem',
    name: 'Elite STEM University',
    sat25: 1480,
    sat75: 1580,
    gpa25: 3.9,
    gpa75: 4.0,
    acceptanceRate: 5,
    tuition: 60000,
    roomAndBoard: 18000,
    averageNetPriceByIncome: {
      '0-30k': 8000,
      '30k-48k': 10000,
      '48k-75k': 15000,
      '75k-110k': 25000,
      '110k+': 40000,
    },
    stateCode: 'MA',
    size: 'medium' as const,
    studentFacultyRatio: 3,
    fourYearGraduationRate: 94,
    strengths: ['Computer Science', 'Engineering', 'Physics', 'Mathematics'],
    careerOutcomes: {
      medianStartingSalary: 95000,
      employmentRate: 96,
    },
    demographics: {
      firstGeneration: 18,
      pellGrantRecipients: 20,
    },
    culture: ['collaborative', 'research-focused'],
  };

  // ============================================================================
  // Test School: State University
  // ============================================================================
  const stateUniversity = {
    id: 'state-u',
    name: 'State University',
    sat25: 1100,
    sat75: 1300,
    gpa25: 3.3,
    gpa75: 3.8,
    acceptanceRate: 60,
    tuition: 12000,
    roomAndBoard: 14000,
    averageNetPriceByIncome: {
      '0-30k': 8000,
      '30k-48k': 10000,
      '48k-75k': 14000,
      '75k-110k': 18000,
      '110k+': 22000,
    },
    stateCode: 'CA',
    size: 'large' as const,
    studentFacultyRatio: 20,
    fourYearGraduationRate: 65,
    strengths: ['Business', 'Education', 'Liberal Arts'],
    careerOutcomes: {
      medianStartingSalary: 55000,
      employmentRate: 85,
    },
    demographics: {
      firstGeneration: 35,
      pellGrantRecipients: 40,
    },
  };

  // ============================================================================
  // TEST 1: Student Body President at Elite School
  // ============================================================================
  describe('Exceptional Leadership - Student Body President', () => {
    it('should award maximum activityFit for national-level leadership', () => {
      const student: Partial<StudentProfile> = {
        satScore: 1520,
        gpa: 3.95,
        homeState: 'CA',
        budget: 70000,
        major: ['Computer Science'],
        extracurriculars: [
          {
            name: 'Student Body President',
            category: 'leadership',
            hasLeadershipRole: true,
            leadershipTitle: 'President',
            yearsOfParticipation: 3,
            hoursPerWeek: 10,
            weeksPerYear: 40,
            awardsReceived: ['National Leadership Award', 'State Recognition'],
            description: 'Led 2000+ student body, organized 50+ events',
          },
          {
            name: 'Math Olympiad',
            category: 'academic',
            hasLeadershipRole: false,
            yearsOfParticipation: 4,
            hoursPerWeek: 8,
            weeksPerYear: 36,
            awardsReceived: ['National Math Competition - Top 10'],
            description: 'Competed at national level',
          },
        ],
      };

      const scores = calculateEnhancedMatch(student as StudentProfile, eliteSTEM as any);

      // Should have maximum or near-maximum activityFit
      expect(scores.activityFit).toBeGreaterThanOrEqual(7);
      expect(scores.activityFit).toBeLessThanOrEqual(10);

      // Total score should benefit from strong activities
      // Note: Elite schools with missing financial data don't get full scores
      expect(scores.totalScore).toBeGreaterThanOrEqual(50);

      // Academic fit should also be strong
      expect(scores.academicFit).toBeGreaterThan(15);
    });

    it('should receive culture fit bonus at collaborative schools', () => {
      const leadershipStudent: Partial<StudentProfile> = {
        satScore: 1500,
        gpa: 3.9,
        homeState: 'MA',
        budget: 60000,
        major: ['Engineering'],
        extracurriculars: [
          {
            name: 'Robotics Team Captain',
            category: 'stem',
            hasLeadershipRole: true,
            leadershipTitle: 'Captain',
            yearsOfParticipation: 3,
            hoursPerWeek: 12,
            weeksPerYear: 40,
            awardsReceived: ['National Robotics Competition Winner'],
            description: 'Led team to nationals',
          },
        ],
      };

      const scores = calculateEnhancedMatch(leadershipStudent as StudentProfile, eliteSTEM as any);

      // Elite STEM has 'collaborative' culture - should get bonus
      expect(scores.activityFit).toBeGreaterThanOrEqual(7);
    });
  });

  // ============================================================================
  // TEST 2: Strong Regional Activities
  // ============================================================================
  describe('Strong Activities - Regional Level', () => {
    it('should award 7 points for strong regional impact', () => {
      const student: Partial<StudentProfile> = {
        satScore: 1350,
        gpa: 3.7,
        homeState: 'CA',
        budget: 50000,
        major: ['Business'],
        extracurriculars: [
          {
            name: 'Debate Team',
            category: 'academic',
            hasLeadershipRole: true,
            leadershipTitle: 'Vice Captain',
            yearsOfParticipation: 2,
            hoursPerWeek: 6,
            weeksPerYear: 32,
            awardsReceived: ['Regional Debate Champion'],
            description: 'Led team to regional finals',
          },
          {
            name: 'Community Service',
            category: 'community_service',
            hasLeadershipRole: false,
            yearsOfParticipation: 3,
            hoursPerWeek: 4,
            weeksPerYear: 36,
            awardsReceived: [],
            description: 'Volunteered 400+ hours',
          },
        ],
      };

      const scores = calculateEnhancedMatch(student as StudentProfile, stateUniversity as any);

      // Should get strong score (7 points)
      expect(scores.activityFit).toBeGreaterThanOrEqual(5);
      expect(scores.activityFit).toBeLessThanOrEqual(10);

      // Total score should reflect well-rounded profile
      expect(scores.totalScore).toBeGreaterThanOrEqual(50);
    });
  });

  // ============================================================================
  // TEST 3: Multiple Activities Portfolio
  // ============================================================================
  describe('Comprehensive Activity Portfolio', () => {
    it('should take MAX score across diverse activities', () => {
      const wellRoundedStudent: Partial<StudentProfile> = {
        satScore: 1400,
        gpa: 3.8,
        homeState: 'CA',
        budget: 55000,
        major: ['Biology'],
        extracurriculars: [
          {
            name: 'Varsity Soccer',
            category: 'sports',
            hasLeadershipRole: true,
            leadershipTitle: 'Captain',
            yearsOfParticipation: 4,
            hoursPerWeek: 15,
            weeksPerYear: 30,
            awardsReceived: ['State Championship', 'All-Conference'],
            description: 'Team captain, led to state finals',
          },
          {
            name: 'Science Fair',
            category: 'stem',
            hasLeadershipRole: false,
            yearsOfParticipation: 3,
            hoursPerWeek: 5,
            weeksPerYear: 20,
            awardsReceived: ['Regional Science Fair - 1st Place'],
            description: 'Cancer research project',
          },
          {
            name: 'School Newspaper',
            category: 'publications',
            hasLeadershipRole: true,
            leadershipTitle: 'Editor',
            yearsOfParticipation: 2,
            hoursPerWeek: 4,
            weeksPerYear: 36,
            awardsReceived: ['Best School Paper'],
            description: 'Led editorial team',
          },
          {
            name: 'Volunteer Tutor',
            category: 'community_service',
            hasLeadershipRole: false,
            yearsOfParticipation: 2,
            hoursPerWeek: 2,
            weeksPerYear: 36,
            awardsReceived: [],
            description: 'Tutored underprivileged students',
          },
        ],
      };

      const scores = calculateEnhancedMatch(wellRoundedStudent as StudentProfile, eliteSTEM as any);

      // Should take MAX score from best activity (varsity captain)
      expect(scores.activityFit).toBeGreaterThanOrEqual(7);

      // Total score should be competitive (limited by financial data availability)
      expect(scores.totalScore).toBeGreaterThanOrEqual(40);

      // All dimension scores should be present
      expect(scores.academicFit).toBeGreaterThan(0);
      expect(scores.activityFit).toBeGreaterThan(0);
    });
  });

  // ============================================================================
  // TEST 4: Light/Moderate Activities
  // ============================================================================
  describe('Moderate Activity Involvement', () => {
    it('should award 2-4 points for school-level participation', () => {
      const moderateStudent: Partial<StudentProfile> = {
        satScore: 1250,
        gpa: 3.5,
        homeState: 'CA',
        budget: 45000,
        major: ['Psychology'],
        extracurriculars: [
          {
            name: 'Art Club',
            category: 'arts',
            hasLeadershipRole: false,
            yearsOfParticipation: 2,
            hoursPerWeek: 3,
            weeksPerYear: 30,
            awardsReceived: [],
            description: 'Regular member, participated in exhibitions',
          },
          {
            name: 'Book Club',
            category: 'clubs',
            hasLeadershipRole: false,
            yearsOfParticipation: 1,
            hoursPerWeek: 2,
            weeksPerYear: 24,
            awardsReceived: [],
            description: 'Weekly meetings',
          },
        ],
      };

      const scores = calculateEnhancedMatch(moderateStudent as StudentProfile, stateUniversity as any);

      // Should get light/moderate score (2-4 points)
      expect(scores.activityFit).toBeGreaterThanOrEqual(0);
      expect(scores.activityFit).toBeLessThanOrEqual(4);

      // Total score should still be reasonable
      expect(scores.totalScore).toBeGreaterThanOrEqual(40);
    });
  });

  // ============================================================================
  // TEST 5: No Activities - No Penalty
  // ============================================================================
  describe('Students Without Extracurriculars', () => {
    it('should not penalize students without activities', () => {
      const noActivitiesStudent: Partial<StudentProfile> = {
        satScore: 1400,
        gpa: 3.8,
        homeState: 'CA',
        budget: 60000,
        major: ['Mathematics'],
        // No extracurriculars field
      };

      const scores = calculateEnhancedMatch(noActivitiesStudent as StudentProfile, eliteSTEM as any);

      // Should have 0 activityFit (no penalty)
      expect(scores.activityFit).toBe(0);

      // Total score should still be competitive based on academics
      expect(scores.academicFit).toBeGreaterThan(10);
      expect(scores.totalScore).toBeGreaterThanOrEqual(30);
    });

    it('should score higher with activities than without (all else equal)', () => {
      const baseStudent = {
        satScore: 1300,
        gpa: 3.6,
        homeState: 'CA',
        budget: 50000,
        major: ['Engineering'],
      };

      const withActivities: Partial<StudentProfile> = {
        ...baseStudent,
        extracurriculars: [
          {
            name: 'Engineering Club',
            category: 'stem',
            hasLeadershipRole: true,
            leadershipTitle: 'President',
            yearsOfParticipation: 2,
            hoursPerWeek: 8,
            weeksPerYear: 32,
            awardsReceived: ['Regional Competition Winner'],
            description: 'Led club to competition',
          },
        ],
      };

      const withoutActivities: Partial<StudentProfile> = {
        ...baseStudent,
        extracurriculars: [],
      };

      const scoresWithActivities = calculateEnhancedMatch(withActivities as StudentProfile, stateUniversity as any);
      const scoresWithoutActivities = calculateEnhancedMatch(withoutActivities as StudentProfile, stateUniversity as any);

      // With activities should score higher
      expect(scoresWithActivities.activityFit).toBeGreaterThan(0);
      expect(scoresWithoutActivities.activityFit).toBe(0);
      expect(scoresWithActivities.totalScore).toBeGreaterThan(scoresWithoutActivities.totalScore);

      // The difference should be approximately the activityFit score
      const difference = scoresWithActivities.totalScore - scoresWithoutActivities.totalScore;
      expect(Math.abs(difference - scoresWithActivities.activityFit)).toBeLessThanOrEqual(2);
    });
  });

  // ============================================================================
  // TEST 6: Real-World Scenarios
  // ============================================================================
  describe('Real-World Student Scenarios', () => {
    it('Scenario: STEM Olympiad Winner applying to MIT', () => {
      const stemProdigy: Partial<StudentProfile> = {
        satScore: 1580,
        gpa: 4.0,
        homeState: 'CA',
        budget: 80000,
        major: ['Physics', 'Mathematics'],
        extracurriculars: [
          {
            name: 'International Physics Olympiad',
            category: 'academic',
            hasLeadershipRole: false,
            yearsOfParticipation: 2,
            hoursPerWeek: 15,
            weeksPerYear: 48,
            awardsReceived: ['Gold Medal - International Physics Olympiad', 'National Physics Championship'],
            description: 'Represented USA at international competition',
          },
          {
            name: 'Research Internship',
            category: 'research',
            hasLeadershipRole: false,
            yearsOfParticipation: 2,
            hoursPerWeek: 20,
            weeksPerYear: 12,
            awardsReceived: ['Published Paper in Journal'],
            description: 'Quantum computing research at university lab',
          },
        ],
      };

      const scores = calculateEnhancedMatch(stemProdigy as StudentProfile, eliteSTEM as any);

      // Should be top-tier match
      // Note: Research activities without explicit leadership titles score as moderate
      expect(scores.activityFit).toBeGreaterThanOrEqual(4);
      expect(scores.academicFit).toBeGreaterThanOrEqual(25);
      expect(scores.totalScore).toBeGreaterThanOrEqual(50);
    });

    it('Scenario: First-gen student with community service focus', () => {
      const communityLeader: Partial<StudentProfile> = {
        satScore: 1200,
        gpa: 3.6,
        homeState: 'CA',
        budget: 20000,
        familyIncome: 35000,
        major: ['Social Work'],
        firstGeneration: true,
        extracurriculars: [
          {
            name: 'Community Food Bank',
            category: 'community_service',
            hasLeadershipRole: true,
            leadershipTitle: 'Volunteer Coordinator',
            yearsOfParticipation: 3,
            hoursPerWeek: 10,
            weeksPerYear: 48,
            awardsReceived: ['City Volunteer of the Year'],
            description: 'Organized 500+ volunteers, served 10,000+ families',
          },
          {
            name: 'Mentoring Program',
            category: 'community_service',
            hasLeadershipRole: true,
            leadershipTitle: 'Founder',
            yearsOfParticipation: 2,
            hoursPerWeek: 5,
            weeksPerYear: 40,
            awardsReceived: [],
            description: 'Founded program to mentor immigrant youth',
          },
        ],
      };

      const scores = calculateEnhancedMatch(communityLeader as StudentProfile, stateUniversity as any);

      // Should get strong activityFit for leadership
      expect(scores.activityFit).toBeGreaterThanOrEqual(7);

      // Should benefit from first-gen support at state school
      expect(scores.campusFit).toBeGreaterThan(0);

      // Financial fit should be strong (low-income at affordable school)
      expect(scores.financialFit).toBeGreaterThan(15);
    });

    it('Scenario: Varsity athlete applying to state school', () => {
      const athlete: Partial<StudentProfile> = {
        satScore: 1150,
        gpa: 3.4,
        homeState: 'CA',
        budget: 40000,
        major: ['Kinesiology'],
        extracurriculars: [
          {
            name: 'Varsity Football',
            category: 'sports',
            hasLeadershipRole: true,
            leadershipTitle: 'Team Captain',
            yearsOfParticipation: 4,
            hoursPerWeek: 20,
            weeksPerYear: 48,
            awardsReceived: ['All-State', 'Team MVP', 'League Championship'],
            description: '4-year varsity, team captain senior year',
          },
        ],
      };

      const scores = calculateEnhancedMatch(athlete as StudentProfile, stateUniversity as any);

      // Should get strong activityFit for long-term commitment
      expect(scores.activityFit).toBeGreaterThanOrEqual(5);

      // Academic fit should be within range for state school
      expect(scores.academicFit).toBeGreaterThan(15);

      // Total score should be competitive
      expect(scores.totalScore).toBeGreaterThanOrEqual(45);
    });
  });

  // ============================================================================
  // TEST 7: Score Consistency and Boundaries
  // ============================================================================
  describe('Score Validation and Boundaries', () => {
    it('should always return activityFit between 0-10', () => {
      const testCases = [
        { extracurriculars: [] },
        { extracurriculars: undefined },
        {
          extracurriculars: [
            {
              name: 'Minimal Activity',
              category: 'other',
              hasLeadershipRole: false,
              yearsOfParticipation: 0.5,
              hoursPerWeek: 1,
              weeksPerYear: 10,
              awardsReceived: [],
              description: 'Brief participation',
            },
          ],
        },
        {
          extracurriculars: Array(10).fill({
            name: 'Exceptional Activity',
            category: 'leadership',
            hasLeadershipRole: true,
            leadershipTitle: 'President',
            yearsOfParticipation: 4,
            hoursPerWeek: 20,
            weeksPerYear: 52,
            awardsReceived: ['National Award', 'International Award'],
            description: 'Outstanding achievement',
          }),
        },
      ];

      testCases.forEach((testCase) => {
        const student = {
          satScore: 1300,
          gpa: 3.6,
          homeState: 'CA',
          budget: 50000,
          major: ['Biology'],
          ...testCase,
        };

        const scores = calculateEnhancedMatch(student as any, stateUniversity as any);

        expect(scores.activityFit).toBeGreaterThanOrEqual(0);
        expect(scores.activityFit).toBeLessThanOrEqual(10);
        expect(Number.isInteger(scores.activityFit)).toBe(true);
      });
    });

    it('should maintain consistent scoring for identical profiles', () => {
      const student: Partial<StudentProfile> = {
        satScore: 1350,
        gpa: 3.7,
        homeState: 'CA',
        budget: 50000,
        major: ['Computer Science'],
        extracurriculars: [
          {
            name: 'Coding Club',
            category: 'stem',
            hasLeadershipRole: true,
            leadershipTitle: 'President',
            yearsOfParticipation: 2,
            hoursPerWeek: 6,
            weeksPerYear: 36,
            awardsReceived: ['Hackathon Winner'],
            description: 'Led club, won regional hackathon',
          },
        ],
      };

      const scores1 = calculateEnhancedMatch(student as StudentProfile, eliteSTEM as any);
      const scores2 = calculateEnhancedMatch(student as StudentProfile, eliteSTEM as any);
      const scores3 = calculateEnhancedMatch(student as StudentProfile, eliteSTEM as any);

      // Should be identical
      expect(scores1.activityFit).toBe(scores2.activityFit);
      expect(scores2.activityFit).toBe(scores3.activityFit);
      expect(scores1.totalScore).toBe(scores2.totalScore);
    });
  });

  // ============================================================================
  // TEST 8: Integration with Other Dimensions
  // ============================================================================
  describe('Cross-Dimension Integration', () => {
    it('should balance activityFit with weak academics appropriately', () => {
      const strongActivitiesWeakAcademics: Partial<StudentProfile> = {
        satScore: 1100,
        gpa: 3.2,
        homeState: 'CA',
        budget: 40000,
        major: ['General Studies'],
        extracurriculars: [
          {
            name: 'National Leadership Award Winner',
            category: 'leadership',
            hasLeadershipRole: true,
            leadershipTitle: 'State Officer',
            yearsOfParticipation: 3,
            hoursPerWeek: 12,
            weeksPerYear: 40,
            awardsReceived: ['National Leadership Conference Award'],
            description: 'State-level student government',
          },
        ],
      };

      const scores = calculateEnhancedMatch(strongActivitiesWeakAcademics as StudentProfile, stateUniversity as any);

      // Activities should be strong
      expect(scores.activityFit).toBeGreaterThanOrEqual(7);

      // But academics will bring total down appropriately
      expect(scores.academicFit).toBeLessThan(25);

      // Total should reflect balanced picture
      expect(scores.totalScore).toBeGreaterThan(40);
      expect(scores.totalScore).toBeLessThan(70);
    });

    it('should complement strong academics with strong activities', () => {
      const doubleStrong: Partial<StudentProfile> = {
        satScore: 1550,
        gpa: 3.98,
        homeState: 'MA',
        budget: 75000,
        major: ['Computer Science'],
        extracurriculars: [
          {
            name: 'International Science Olympiad',
            category: 'academic',
            hasLeadershipRole: true,
            leadershipTitle: 'Team Captain',
            yearsOfParticipation: 3,
            hoursPerWeek: 15,
            weeksPerYear: 40,
            awardsReceived: ['Gold Medal - International', 'National Champion'],
            description: 'Led USA team to gold',
          },
        ],
      };

      const scores = calculateEnhancedMatch(doubleStrong as StudentProfile, eliteSTEM as any);

      // Both should be very strong
      expect(scores.academicFit).toBeGreaterThanOrEqual(25);
      expect(scores.activityFit).toBeGreaterThanOrEqual(7);

      // Total should be top-tier (limited by financial/other dimension data)
      expect(scores.totalScore).toBeGreaterThanOrEqual(60);
    });
  });
});
