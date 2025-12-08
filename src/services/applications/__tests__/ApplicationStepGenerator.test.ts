/**
 * TDD Tests: Application Step Generator
 *
 * RED → GREEN → REFACTOR
 *
 * Requirements:
 * - Generate smart, school-specific application steps
 * - Use existing school data (type, test_optional, acceptance_rate)
 * - NO hardcoded assumptions - data-driven decisions only
 * - Backward compatible - existing apps should not break
 * - Modular and testable (top 1% dev practices)
 */

import { describe, it, expect } from 'vitest';
import type { School } from '../../../components/school/types/School.types';

// This will be implemented in GREEN phase
import { ApplicationStepGenerator } from '../templates/ApplicationStepGenerator';

describe('🎯 Application Step Generator (TDD)', () => {

  // ===== TEST DATA =====

  const mockPublicSchool: Partial<School> = {
    name: 'UCLA',
    type: 'Public',
    testOptional: false,
    acceptanceRate: 0.11,
  };

  const mockPrivateSchoolSelective: Partial<School> = {
    name: 'MIT',
    type: 'Private',
    testOptional: false,
    acceptanceRate: 0.04,
  };

  const mockPrivateSchoolTestOptional: Partial<School> = {
    name: 'Bowdoin College',
    type: 'Private',
    testOptional: true,
    acceptanceRate: 0.09,
  };

  const mockPublicSchoolLessSelective: Partial<School> = {
    name: 'Cal State Long Beach',
    type: 'Public',
    testOptional: false,
    acceptanceRate: 0.40,
  };

  // ===== 🔴 RED: Core Functionality Tests =====

  describe('🔴 RED: Core Step Generation', () => {

    it('should generate steps based on school type', () => {
      const publicSteps = ApplicationStepGenerator.generateSteps(mockPublicSchool as School, 'RD');
      const privateSteps = ApplicationStepGenerator.generateSteps(mockPrivateSchoolSelective as School, 'RD');

      // Public schools should NOT have CSS Profile
      const publicHasCSSProfile = publicSteps.some(step => step.name.includes('CSS Profile'));
      expect(publicHasCSSProfile).toBe(false);

      // Private schools SHOULD have CSS Profile
      const privateHasCSSProfile = privateSteps.some(step => step.name.includes('CSS Profile'));
      expect(privateHasCSSProfile).toBe(true);
    });

    it('should respect test_optional field', () => {
      const testRequiredSteps = ApplicationStepGenerator.generateSteps(mockPrivateSchoolSelective as School, 'RD');
      const testOptionalSteps = ApplicationStepGenerator.generateSteps(mockPrivateSchoolTestOptional as School, 'RD');

      // Test required school - should have REQUIRED test score step
      const testRequiredStep = testRequiredSteps.find(step => step.name.includes('SAT/ACT'));
      expect(testRequiredStep).toBeDefined();
      expect(testRequiredStep?.required).toBe(true);

      // Test optional school - should have OPTIONAL test score step
      const testOptionalStep = testOptionalSteps.find(step => step.name.includes('SAT/ACT'));
      expect(testOptionalStep).toBeDefined();
      expect(testOptionalStep?.required).toBe(false);
    });

    it('should generate more essay steps for highly selective schools', () => {
      const selectiveSteps = ApplicationStepGenerator.generateSteps(mockPrivateSchoolSelective as School, 'RD');
      const lessSelectiveSteps = ApplicationStepGenerator.generateSteps(mockPublicSchoolLessSelective as School, 'RD');

      // Count essay-related steps
      const selectiveEssaySteps = selectiveSteps.filter(step =>
        step.name.toLowerCase().includes('essay')
      );
      const lessSelectiveEssaySteps = lessSelectiveSteps.filter(step =>
        step.name.toLowerCase().includes('essay')
      );

      // Highly selective (4% acceptance) should have MORE essay steps
      expect(selectiveEssaySteps.length).toBeGreaterThan(lessSelectiveEssaySteps.length);
    });

    it('should generate standard steps for all schools', () => {
      const steps = ApplicationStepGenerator.generateSteps(mockPublicSchool as School, 'RD');

      // These steps should ALWAYS be present
      const requiredStepNames = [
        'Application Form',
        'Personal Essay',
        'Transcripts',
        'Letters of Recommendation',
        'FAFSA',
      ];

      requiredStepNames.forEach(stepName => {
        const hasStep = steps.some(step => step.name.includes(stepName));
        expect(hasStep).toBe(true);
      });
    });

    it('should include application fee step', () => {
      const steps = ApplicationStepGenerator.generateSteps(mockPublicSchool as School, 'RD');

      const hasFeeStep = steps.some(step =>
        step.name.toLowerCase().includes('fee') ||
        step.name.toLowerCase().includes('payment')
      );
      expect(hasFeeStep).toBe(true);
    });

    it('should include final submission and monitoring steps', () => {
      const steps = ApplicationStepGenerator.generateSteps(mockPublicSchool as School, 'RD');

      const hasSubmitStep = steps.some(step => step.name.toLowerCase().includes('submit'));
      const hasMonitorStep = steps.some(step => step.name.toLowerCase().includes('monitor') || step.name.toLowerCase().includes('portal'));

      expect(hasSubmitStep).toBe(true);
      expect(hasMonitorStep).toBe(true);
    });

  });

  // ===== 🔴 RED: Step Properties =====

  describe('🔴 RED: Step Properties & Structure', () => {

    it('should generate steps with required properties', () => {
      const steps = ApplicationStepGenerator.generateSteps(mockPublicSchool as School, 'RD');

      steps.forEach(step => {
        // Each step MUST have these properties
        expect(step).toHaveProperty('name');
        expect(step).toHaveProperty('required');
        expect(step).toHaveProperty('completed');

        // Type checks
        expect(typeof step.name).toBe('string');
        expect(typeof step.required).toBe('boolean');
        expect(typeof step.completed).toBe('boolean');

        // Name should not be empty
        expect(step.name.length).toBeGreaterThan(0);
      });
    });

    it('should initialize all steps as incomplete', () => {
      const steps = ApplicationStepGenerator.generateSteps(mockPublicSchool as School, 'RD');

      steps.forEach(step => {
        expect(step.completed).toBe(false);
      });
    });

    it('should generate at least 8 steps', () => {
      const steps = ApplicationStepGenerator.generateSteps(mockPublicSchool as School, 'RD');

      // Minimum comprehensive application should have:
      // 1. Application form
      // 2. Essay(s)
      // 3. Transcripts
      // 4. Test scores
      // 5. Recommendations
      // 6. FAFSA
      // 7. Fee
      // 8. Submit
      // 9. Monitor
      expect(steps.length).toBeGreaterThanOrEqual(8);
    });

    it('should not generate duplicate steps', () => {
      const steps = ApplicationStepGenerator.generateSteps(mockPublicSchool as School, 'RD');

      const stepNames = steps.map(step => step.name);
      const uniqueNames = new Set(stepNames);

      expect(stepNames.length).toBe(uniqueNames.size);
    });

  });

  // ===== 🔴 RED: Edge Cases & Defensive Programming =====

  describe('🔴 RED: Edge Cases & Safety', () => {

    it('should handle school with missing type field', () => {
      const incompleteSchool: Partial<School> = {
        name: 'Unknown School',
        // type is missing
        testOptional: false,
      };

      expect(() => {
        ApplicationStepGenerator.generateSteps(incompleteSchool as School, 'RD');
      }).not.toThrow();

      const steps = ApplicationStepGenerator.generateSteps(incompleteSchool as School, 'RD');
      expect(steps.length).toBeGreaterThan(0);
    });

    it('should handle school with missing testOptional field', () => {
      const incompleteSchool: Partial<School> = {
        name: 'Unknown School',
        type: 'Public',
        // testOptional is missing
      };

      expect(() => {
        ApplicationStepGenerator.generateSteps(incompleteSchool as School, 'RD');
      }).not.toThrow();

      const steps = ApplicationStepGenerator.generateSteps(incompleteSchool as School, 'RD');
      expect(steps.length).toBeGreaterThan(0);
    });

    it('should handle school with missing acceptanceRate field', () => {
      const incompleteSchool: Partial<School> = {
        name: 'Unknown School',
        type: 'Private',
        testOptional: true,
        // acceptanceRate is missing
      };

      expect(() => {
        ApplicationStepGenerator.generateSteps(incompleteSchool as School, 'RD');
      }).not.toThrow();

      const steps = ApplicationStepGenerator.generateSteps(incompleteSchool as School, 'RD');
      expect(steps.length).toBeGreaterThan(0);
    });

    it('should handle completely empty school object', () => {
      const emptySchool: Partial<School> = {
        name: 'Minimal School',
      };

      expect(() => {
        ApplicationStepGenerator.generateSteps(emptySchool as School, 'RD');
      }).not.toThrow();

      const steps = ApplicationStepGenerator.generateSteps(emptySchool as School, 'RD');

      // Should still generate basic steps
      expect(steps.length).toBeGreaterThanOrEqual(8);
    });

  });

  // ===== 🟢 GREEN: Validation Tests (should pass immediately) =====

  describe('🟢 GREEN: Sanity Checks', () => {

    it('should export ApplicationStepGenerator class', () => {
      expect(ApplicationStepGenerator).toBeDefined();
      expect(typeof ApplicationStepGenerator.generateSteps).toBe('function');
    });

    it('should accept valid inputs without throwing', () => {
      expect(() => {
        ApplicationStepGenerator.generateSteps(mockPublicSchool as School, 'RD');
      }).not.toThrow();
    });

  });

  // ===== 🔵 REFACTOR: Performance & Quality =====

  describe('🔵 REFACTOR: Performance & Code Quality', () => {

    it('should generate steps quickly (< 10ms)', () => {
      const start = performance.now();

      ApplicationStepGenerator.generateSteps(mockPublicSchool as School, 'RD');

      const duration = performance.now() - start;
      expect(duration).toBeLessThan(10);
    });

    it('should be deterministic (same input = same output)', () => {
      const steps1 = ApplicationStepGenerator.generateSteps(mockPublicSchool as School, 'RD');
      const steps2 = ApplicationStepGenerator.generateSteps(mockPublicSchool as School, 'RD');

      // Compare structure (names, required, completed) but not IDs (they're unique UUIDs)
      const structure1 = steps1.map(s => ({ name: s.name, required: s.required, completed: s.completed }));
      const structure2 = steps2.map(s => ({ name: s.name, required: s.required, completed: s.completed }));

      expect(structure1).toEqual(structure2);
    });

    it('should generate steps in logical order', () => {
      const steps = ApplicationStepGenerator.generateSteps(mockPublicSchool as School, 'RD');

      const stepNames = steps.map(step => step.name);

      // Submit should come near the end
      const submitIndex = stepNames.findIndex(name => name.toLowerCase().includes('submit'));
      const totalSteps = stepNames.length;

      // Submit should be in last 2 steps (before Monitor)
      expect(submitIndex).toBeGreaterThanOrEqual(totalSteps - 2);

      // Monitor/portal should be last
      const lastStepName = stepNames[stepNames.length - 1];
      expect(lastStepName.toLowerCase()).toMatch(/monitor|portal/);
    });

  });

});
