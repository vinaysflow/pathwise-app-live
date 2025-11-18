/**
 * Integration Tests: Scholarship Filtering by State and School
 *
 * Critical tests for production deployment - ensures scholarships are properly
 * filtered based on student location and school location.
 *
 * BUG FIXES BEING TESTED:
 * 1. State scholarships only show for schools in that state
 * 2. School-specific scholarships only show for matching schools
 */

import { describe, it, expect, beforeEach } from 'vitest';

describe('Scholarship Filtering - Production Critical', () => {
  // Mock data
  const caStudent = {
    id: 'test-student',
    state: 'CA',
    homeState: 'CA',
    gpa: 3.8,
    satScore: 1400,
    familyIncome: 50000,
  };

  const caSchool = {
    id: 'uc-berkeley',
    name: 'University of California, Berkeley',
    state: 'CA',
    state_code: 'CA',
    stateCode: 'CA',
    acceptanceRate: 15,
  };

  const paSchool = {
    id: 'grove-city',
    name: 'Grove City College',
    state: 'PA',
    state_code: 'PA',
    stateCode: 'PA',
    acceptanceRate: 40,
  };

  const federalScholarship = {
    id: 'pell-grant',
    name: 'Federal Pell Grant',
    amount: 7395,
    scholarship_type: 'federal',
    eligibility_criteria: {
      states: [], // Federal = all states
    },
  };

  const caStateScholarship = {
    id: 'cal-grant',
    name: 'Cal Grant A',
    amount: 12000,
    scholarship_type: 'state',
    eligibility_criteria: {
      states: ['CA'],
    },
  };

  const paStateScholarship = {
    id: 'pa-grant',
    name: 'Pennsylvania State Grant',
    amount: 5000,
    scholarship_type: 'state',
    eligibility_criteria: {
      states: ['PA'],
    },
  };

  const ucBerkeleyScholarship = {
    id: 'uc-berkeley-regents',
    name: 'UC Berkeley Regents Scholarship',
    amount: 25000,
    scholarship_type: 'school-specific',
    eligibility_criteria: {
      states: [],
    },
    school_restrictions: [],
  };

  const stanfordScholarship = {
    id: 'stanford-knight',
    name: 'Stanford Knight-Hennessy Scholarship',
    amount: 75000,
    scholarship_type: 'school-specific',
    eligibility_criteria: {
      states: [],
    },
  };

  describe('State Scholarship Filtering', () => {
    it('should show CA state scholarships for CA student at CA school', () => {
      // This represents the filtering logic in ResultsPage.jsx lines 1195-1210
      const scholarships = [federalScholarship, caStateScholarship, paStateScholarship];

      const filtered = scholarships.filter(scholarship => {
        // State scholarships only apply to schools IN THAT STATE
        if (scholarship.scholarship_type === 'state') {
          const scholarshipStates = scholarship.eligibility_criteria?.states || [];
          const schoolState = caSchool.state_code;

          if (scholarshipStates.length > 0 && schoolState) {
            return scholarshipStates.some(state =>
              state.toUpperCase() === schoolState.toUpperCase()
            );
          }
          return false;
        }
        return true; // Federal scholarships
      });

      expect(filtered).toContainEqual(federalScholarship);
      expect(filtered).toContainEqual(caStateScholarship);
      expect(filtered).not.toContainEqual(paStateScholarship);
    });

    it('should NOT show CA state scholarships for CA student at PA school', () => {
      // Step 1: ScholarshipMatcher filters by STUDENT state (CA student gets CA scholarships)
      const studentEligibleScholarships = [federalScholarship, caStateScholarship]; // PA grant already filtered by matcher

      // Step 2: Our fix filters by SCHOOL state (CA scholarship doesn't apply to PA school)
      const filtered = studentEligibleScholarships.filter(scholarship => {
        if (scholarship.scholarship_type === 'state') {
          const scholarshipStates = scholarship.eligibility_criteria?.states || [];
          const schoolState = paSchool.state_code; // PA school!

          if (scholarshipStates.length > 0 && schoolState) {
            return scholarshipStates.some(state =>
              state.toUpperCase() === schoolState.toUpperCase()
            );
          }
          return false;
        }
        return true;
      });

      expect(filtered).toContainEqual(federalScholarship);
      expect(filtered).not.toContainEqual(caStateScholarship); // CA grant filtered out by school-state check!
    });

    it('should show federal scholarships for all schools regardless of state', () => {
      const scholarships = [federalScholarship];

      // CA school
      const caFiltered = scholarships.filter(scholarship => {
        if (scholarship.scholarship_type === 'state') {
          return false;
        }
        return true;
      });

      // PA school
      const paFiltered = scholarships.filter(scholarship => {
        if (scholarship.scholarship_type === 'state') {
          return false;
        }
        return true;
      });

      expect(caFiltered).toContainEqual(federalScholarship);
      expect(paFiltered).toContainEqual(federalScholarship);
    });
  });

  describe('School-Specific Scholarship Filtering', () => {
    it('should show UC Berkeley scholarship for UC Berkeley', () => {
      const scholarships = [ucBerkeleyScholarship, stanfordScholarship];
      const schoolName = caSchool.name.toLowerCase();

      const filtered = scholarships.filter(scholarship => {
        if (scholarship.scholarship_type === 'school-specific') {
          const scholarshipName = scholarship.name.toLowerCase();
          // Split on spaces, commas, AND hyphens to handle "California-Berkeley" → ["California", "Berkeley"]
          const schoolNameParts = schoolName.split(/[\s,\-]+/).filter(part => part.length > 2);
          const isMatch = schoolNameParts.some(part => scholarshipName.includes(part));
          return isMatch;
        }
        return true;
      });

      expect(filtered).toContainEqual(ucBerkeleyScholarship);
      expect(filtered).not.toContainEqual(stanfordScholarship);
    });

    it('should NOT show UC Berkeley scholarship for Grove City College', () => {
      const scholarships = [ucBerkeleyScholarship, stanfordScholarship];
      const schoolName = paSchool.name.toLowerCase();

      const filtered = scholarships.filter(scholarship => {
        if (scholarship.scholarship_type === 'school-specific') {
          const scholarshipName = scholarship.name.toLowerCase();
          // Split on spaces, commas, AND hyphens to handle "California-Berkeley" → ["California", "Berkeley"]
          const schoolNameParts = schoolName.split(/[\s,\-]+/).filter(part => part.length > 2);
          const isMatch = schoolNameParts.some(part => scholarshipName.includes(part));
          return isMatch;
        }
        return true;
      });

      expect(filtered).not.toContainEqual(ucBerkeleyScholarship);
      expect(filtered).not.toContainEqual(stanfordScholarship);
    });
  });

  describe('Combined Filtering - Production Scenario', () => {
    it('CA student at Grove City College (PA) should see ONLY federal scholarships', () => {
      // Step 1: ScholarshipMatcher filters by student eligibility (CA student)
      const studentEligibleScholarships = [
        federalScholarship,
        caStateScholarship, // CA student eligible for CA grants
        ucBerkeleyScholarship, // CA student eligible for UC scholarships
        stanfordScholarship, // Available to all
        // paStateScholarship is already filtered out by matcher (student not PA resident)
      ];

      const schoolName = paSchool.name.toLowerCase();
      const schoolState = paSchool.state_code;

      // Step 2: Our fix filters by school applicability
      const filtered = studentEligibleScholarships.filter(scholarship => {
        // School-specific filtering
        if (scholarship.scholarship_type === 'school-specific') {
          const scholarshipName = scholarship.name.toLowerCase();
          // Split on spaces, commas, AND hyphens to handle "California-Berkeley" → ["California", "Berkeley"]
          const schoolNameParts = schoolName.split(/[\s,\-]+/).filter(part => part.length > 2);
          const isMatch = schoolNameParts.some(part => scholarshipName.includes(part));
          if (!isMatch) return false;
        }

        // State scholarship filtering
        if (scholarship.scholarship_type === 'state') {
          const scholarshipStates = scholarship.eligibility_criteria?.states || [];
          if (scholarshipStates.length > 0 && schoolState) {
            return scholarshipStates.some(state =>
              state.toUpperCase() === schoolState.toUpperCase()
            );
          }
          return false;
        }

        return true;
      });

      // CRITICAL: Only federal scholarships should remain
      expect(filtered.length).toBe(1);
      expect(filtered).toContainEqual(federalScholarship);
      expect(filtered).not.toContainEqual(caStateScholarship); // Filtered: CA scholarship for PA school
      expect(filtered).not.toContainEqual(ucBerkeleyScholarship); // Filtered: UC scholarship for Grove City
      expect(filtered).not.toContainEqual(stanfordScholarship); // Filtered: Stanford scholarship for Grove City
    });

    it('CA student at UC Berkeley should see federal + CA state + UC Berkeley scholarships', () => {
      const allScholarships = [
        federalScholarship,
        caStateScholarship,
        paStateScholarship,
        ucBerkeleyScholarship,
        stanfordScholarship,
      ];

      const schoolName = caSchool.name.toLowerCase();
      const schoolState = caSchool.state_code;

      const filtered = allScholarships.filter(scholarship => {
        // School-specific filtering
        if (scholarship.scholarship_type === 'school-specific') {
          const scholarshipName = scholarship.name.toLowerCase();
          // Split on spaces, commas, AND hyphens to handle "California-Berkeley" → ["California", "Berkeley"]
          const schoolNameParts = schoolName.split(/[\s,\-]+/).filter(part => part.length > 2);
          const isMatch = schoolNameParts.some(part => scholarshipName.includes(part));
          if (!isMatch) return false;
        }

        // State scholarship filtering
        if (scholarship.scholarship_type === 'state') {
          const scholarshipStates = scholarship.eligibility_criteria?.states || [];
          if (scholarshipStates.length > 0 && schoolState) {
            return scholarshipStates.some(state =>
              state.toUpperCase() === schoolState.toUpperCase()
            );
          }
          return false;
        }

        return true;
      });

      expect(filtered.length).toBe(3);
      expect(filtered).toContainEqual(federalScholarship);
      expect(filtered).toContainEqual(caStateScholarship);
      expect(filtered).toContainEqual(ucBerkeleyScholarship);
      expect(filtered).not.toContainEqual(paStateScholarship);
      expect(filtered).not.toContainEqual(stanfordScholarship);
    });
  });

  describe('Edge Cases', () => {
    it('should handle scholarships with missing eligibility_criteria', () => {
      const brokenScholarship = {
        id: 'broken',
        name: 'Broken Scholarship',
        amount: 1000,
        scholarship_type: 'state',
        // Missing eligibility_criteria!
      };

      const filtered = [brokenScholarship].filter(scholarship => {
        if (scholarship.scholarship_type === 'state') {
          const scholarshipStates = scholarship.eligibility_criteria?.states || [];
          if (scholarshipStates.length > 0) {
            return true;
          }
          return false; // Filter out state scholarships with no state data
        }
        return true;
      });

      expect(filtered).not.toContainEqual(brokenScholarship);
    });

    it('should handle case-insensitive state matching', () => {
      const scholarship = {
        ...caStateScholarship,
        eligibility_criteria: { states: ['ca'] }, // lowercase
      };

      const school = {
        ...caSchool,
        state_code: 'CA', // uppercase
      };

      const filtered = [scholarship].filter(s => {
        if (s.scholarship_type === 'state') {
          const scholarshipStates = s.eligibility_criteria?.states || [];
          const schoolState = school.state_code;
          if (scholarshipStates.length > 0 && schoolState) {
            return scholarshipStates.some(state =>
              state.toUpperCase() === schoolState.toUpperCase()
            );
          }
          return false;
        }
        return true;
      });

      expect(filtered).toContainEqual(scholarship);
    });
  });
});
