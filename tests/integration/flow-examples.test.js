/**
 * Integration Test: Flow Examples
 *
 * Demonstrates happy path, unhappy path, and edge cases
 * Shows how validation, storage, and type system work together
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { validateField, validateStep, validateForm, isStepValid } from '../../src/utils/validation';
import { StorageHelper } from '../../src/utils/storage';
import { initialFormData } from '../../src/types/ProfileForm.types';

describe('Flow Examples - Integration Tests', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('Happy Path: Complete Profile Creation', () => {
    it('should complete 3-step wizard successfully', () => {
      let formData = { ...initialFormData };

      // ===== STEP 1: Basic Info =====
      console.log('\n🟢 STEP 1: Basic Info');

      formData.full_name = 'Sarah Johnson';
      formData.grade = '11th';
      formData.graduation_year = 2026;
      formData.high_school = 'Lincoln High School';
      formData.homeState = 'CA';
      formData.careerPath = 'engineering';
      formData.major = ['Computer Science', 'Mathematics'];

      // Real-time validation
      expect(validateField('full_name', 'Sarah Johnson', formData)).toBe('');
      expect(validateField('homeState', 'CA', formData)).toBe('');

      // Step validation
      const step1Errors = validateStep(1, formData);
      expect(Object.keys(step1Errors)).toHaveLength(0);
      console.log('  ✅ Step 1 validated');

      // Progressive save
      const save1 = StorageHelper.saveProfile(formData);
      expect(save1.success).toBe(true);
      console.log('  💾 Step 1 saved to localStorage');

      // ===== STEP 2: Academic =====
      console.log('\n🟢 STEP 2: Academic Info');

      formData.gpa = 3.8;
      formData.testType = 'SAT';
      formData.satScore = 1450;

      // Conditional validation (SAT required because testType = 'SAT')
      expect(validateField('satScore', 1450, formData)).toBe('');

      // Step validation
      const step2Errors = validateStep(2, formData);
      expect(Object.keys(step2Errors)).toHaveLength(0);
      console.log('  ✅ Step 2 validated');

      // Progressive save
      StorageHelper.saveProfile(formData);
      console.log('  💾 Step 2 saved to localStorage');

      // ===== STEP 3: Preferences =====
      console.log('\n🟢 STEP 3: Preferences');

      formData.budget = 60000;
      formData.preferredSize = 'medium';
      formData.locationPreferences = ['West', 'Southwest'];
      formData.firstGeneration = false;

      // Step validation
      const step3Errors = validateStep(3, formData);
      expect(Object.keys(step3Errors)).toHaveLength(0);
      console.log('  ✅ Step 3 validated');

      // Final save
      const finalSave = StorageHelper.saveProfile(formData);
      expect(finalSave.success).toBe(true);
      console.log('  💾 Complete profile saved');

      // ===== VERIFY FINAL PROFILE =====
      console.log('\n🎯 Loading profile for matching...');

      const loadedProfile = StorageHelper.loadProfile();
      expect(loadedProfile).toBeDefined();
      expect(loadedProfile.full_name).toBe('Sarah Johnson');
      expect(loadedProfile.gpa).toBe(3.8);
      expect(loadedProfile.satScore).toBe(1450);
      expect(loadedProfile._schemaVersion).toBe(2);

      console.log('  ✅ Profile ready for school matching!');
      console.log('  📊 Profile data:', {
        name: loadedProfile.full_name,
        gpa: loadedProfile.gpa,
        test: `${loadedProfile.testType}: ${loadedProfile.satScore}`,
        major: loadedProfile.major.join(', '),
        budget: `$${loadedProfile.budget.toLocaleString()}`,
        location: loadedProfile.locationPreferences.join(', ')
      });
    });
  });

  describe('Unhappy Path: Validation Errors', () => {
    it('should catch missing required fields', () => {
      console.log('\n🔴 UNHAPPY PATH: Missing fields');

      let formData = { ...initialFormData };

      // Try to validate Step 1 without filling anything
      const errors = validateStep(1, formData);

      console.log('  ❌ Validation errors:', errors);
      expect(errors).toHaveProperty('full_name');
      expect(errors).toHaveProperty('grade');
      expect(errors).toHaveProperty('high_school');
      expect(errors).toHaveProperty('homeState');
      expect(errors).toHaveProperty('careerPath');
      expect(errors).toHaveProperty('major');
      expect(Object.keys(errors).length).toBeGreaterThan(0);

      console.log('  ✅ All required field errors caught');
    });

    it('should catch invalid data types', () => {
      console.log('\n🔴 UNHAPPY PATH: Invalid data');

      let formData = { ...initialFormData };

      // Invalid name with numbers
      const nameError = validateField('full_name', 'John123', formData);
      expect(nameError).toBeTruthy();
      console.log('  ❌ Invalid name:', nameError);

      // GPA above max
      formData.gpa = 5.0;
      const gpaError = validateField('gpa', 5.0, formData);
      expect(gpaError).toBeTruthy();
      console.log('  ❌ GPA too high:', gpaError);

      // SAT above max
      formData.testType = 'SAT';
      const satError = validateField('satScore', 2000, formData);
      expect(satError).toBeTruthy();
      console.log('  ❌ SAT too high:', satError);

      // Wrong state format
      const stateError = validateField('homeState', 'California', formData);
      expect(stateError).toBeTruthy();
      console.log('  ❌ Invalid state format:', stateError);

      console.log('  ✅ All data type errors caught');
    });

    it('should enforce conditional validation (SAT/ACT)', () => {
      console.log('\n🔴 UNHAPPY PATH: Conditional validation');

      let formData = { ...initialFormData };

      // Fill valid Step 1 data
      formData.full_name = 'Test User';
      formData.grade = '11th';
      formData.high_school = 'Test School';
      formData.homeState = 'CA';
      formData.careerPath = 'engineering';
      formData.major = ['Computer Science'];
      formData.gpa = 3.8;

      // Select SAT but don't provide score
      formData.testType = 'SAT';
      formData.satScore = null;

      const satError = validateField('satScore', null, formData);
      expect(satError).toMatch(/SAT/i);
      console.log('  ❌ Missing SAT score:', satError);

      // Select ACT but don't provide score
      formData.testType = 'ACT';
      formData.actScore = null;

      const actError = validateField('actScore', null, formData);
      expect(actError).toMatch(/ACT/i);
      console.log('  ❌ Missing ACT score:', actError);

      // Neither selected - no scores required
      formData.testType = 'Neither';
      formData.satScore = null;
      formData.actScore = null;

      const step2Errors = validateStep(2, formData);
      expect(step2Errors).not.toHaveProperty('satScore');
      expect(step2Errors).not.toHaveProperty('actScore');
      console.log('  ✅ Neither option works correctly (no scores required)');
    });
  });

  describe('Edge Case: Schema Migration', () => {
    it('should migrate old schema (v1) to new schema (v2)', () => {
      console.log('\n🔶 EDGE CASE: Schema Migration');

      // Simulate old user data (alpha version format)
      const oldData = {
        name: 'John Doe',       // Old field name
        state: 'NY',            // Old field name
        school: 'NYC High',     // Old field name
        gpa: 3.7,
        satScore: 1350
        // Missing: careerPath, major, testType, etc.
      };

      localStorage.setItem('pathwise-profile', JSON.stringify(oldData));
      console.log('  📦 Old data in localStorage:', oldData);

      // Detect version
      const version = StorageHelper.detectSchemaVersion('profile');
      expect(version).toBe(1);
      console.log('  🔍 Detected schema version:', version);

      // Migrate
      const migrated = StorageHelper.migrateProfile();
      console.log('  ⬆️  Migrated profile:', {
        full_name: migrated.full_name,
        homeState: migrated.homeState,
        high_school: migrated.high_school,
        testType: migrated.testType,
        _schemaVersion: migrated._schemaVersion
      });

      // Verify migration
      expect(migrated.full_name).toBe('John Doe');    // name → full_name
      expect(migrated.homeState).toBe('NY');          // state → homeState
      expect(migrated.high_school).toBe('NYC High');  // school → high_school
      expect(migrated.gpa).toBe(3.7);                 // Preserved
      expect(migrated.satScore).toBe(1350);           // Preserved
      expect(migrated.testType).toBe('SAT');          // Inferred from satScore!
      expect(migrated.careerPath).toBe('');           // Default
      expect(migrated.major).toEqual([]);             // Default
      expect(migrated._schemaVersion).toBe(2);        // Marked as v2

      console.log('  ✅ Migration successful - all data preserved!');
      console.log('  ✅ testType inferred from satScore presence');
      console.log('  ✅ Defaults added for new fields');
    });
  });

  describe('Edge Case: Progressive Saving', () => {
    it('should support partial saves during wizard', () => {
      console.log('\n🔶 EDGE CASE: Progressive Saving');

      // User fills only Step 1
      let partialData = {
        full_name: 'Emily Chen',
        grade: '12th',
        graduation_year: 2025,
        high_school: 'Westside High',
        homeState: 'TX',
        careerPath: 'pre-med',
        major: ['Biology', 'Chemistry']
      };

      // Save partial data
      const result = StorageHelper.saveProfile(partialData);
      expect(result.success).toBe(true);
      console.log('  💾 Partial data saved (Step 1 only)');

      // User returns later
      const restored = StorageHelper.loadProfile();
      expect(restored.full_name).toBe('Emily Chen');
      expect(restored.gpa).toBeUndefined(); // Step 2 not filled yet (field not saved)
      console.log('  📦 Data restored:', {
        name: restored.full_name,
        grade: restored.grade,
        gpa: restored.gpa,
        testType: restored.testType
      });

      // User continues with Step 2
      restored.gpa = 3.9;
      restored.testType = 'ACT';
      restored.actScore = 34;

      StorageHelper.saveProfile(restored);
      console.log('  💾 Updated with Step 2 data');
      console.log('  ✅ Progressive saving works!');
    });
  });

  describe('Edge Case: Boundary Values', () => {
    it('should accept maximum allowed values', () => {
      console.log('\n🔶 EDGE CASE: Maximum Values');

      let formData = { ...initialFormData };

      // Fill with maximum values
      formData.full_name = 'A'.repeat(100);  // Max 100 chars
      formData.grade = '12th';
      formData.high_school = 'School';
      formData.homeState = 'CA';
      formData.careerPath = 'engineering';
      formData.major = [                     // Max 5 majors
        'Biology',
        'Chemistry',
        'Physics',
        'Mathematics',
        'Computer Science'
      ];
      formData.gpa = 4.0;                    // Max GPA
      formData.testType = 'SAT';
      formData.satScore = 1600;              // Max SAT
      formData.budget = 100000;              // Max budget
      formData.preferredSize = 'large';
      formData.locationPreferences = [       // Max 5 regions
        'Northeast',
        'Southeast',
        'Midwest',
        'Southwest',
        'West'
      ];

      console.log('  📊 Testing boundary values:', {
        name_length: formData.full_name.length,
        majors: formData.major.length,
        gpa: formData.gpa,
        satScore: formData.satScore,
        budget: formData.budget,
        regions: formData.locationPreferences.length
      });

      // All should validate
      const errors = validateForm(formData);
      expect(Object.keys(errors).length).toBe(0);
      console.log('  ✅ All maximum values accepted');

      // Test boundary crossing
      expect(validateField('gpa', 4.0, formData)).toBe('');     // Valid
      expect(validateField('gpa', 4.1, formData)).toBeTruthy(); // Invalid

      expect(validateField('satScore', 1600, formData)).toBe('');     // Valid
      expect(validateField('satScore', 1601, formData)).toBeTruthy(); // Invalid

      console.log('  ✅ Boundary limits enforced correctly');
    });
  });

  describe('Edge Case: Data Compression', () => {
    it('should compress large data automatically', () => {
      console.log('\n🔶 EDGE CASE: Data Compression');

      // Create large dataset
      const largeData = {
        schools: Array(100).fill({
          name: 'University Name',
          description: 'A'.repeat(200),
          programs: ['Program 1', 'Program 2', 'Program 3']
        })
      };

      const originalSize = JSON.stringify(largeData).length;
      console.log('  📦 Original size:', originalSize, 'bytes');
      expect(originalSize).toBeGreaterThan(10000); // Over 10KB threshold

      // Save should trigger compression
      StorageHelper.save('large-data', largeData);
      console.log('  💾 Data saved with compression');

      // Check compression
      const info = StorageHelper.getCompressionInfo('large-data');
      console.log('  📊 Compression stats:', {
        original: info.originalSize,
        compressed: info.compressedSize,
        ratio: (info.compressionRatio * 100).toFixed(1) + '%',
        isCompressed: info.isCompressed
      });

      expect(info.isCompressed).toBe(true);
      expect(info.compressedSize).toBeLessThan(info.originalSize);

      // Load should decompress automatically
      const loaded = StorageHelper.load('large-data');
      expect(loaded).toEqual(largeData);
      console.log('  ✅ Data decompressed successfully');
      console.log('  ✅ All', loaded.schools.length, 'items intact');
    });
  });

  describe('Real-World Scenario: Multi-Day Journey', () => {
    it('should handle profile updates over multiple sessions', () => {
      console.log('\n🌍 REAL-WORLD: Multi-day journey');

      // Day 1: Initial profile
      console.log('\n  📅 Day 1 - Initial profile creation');
      let formData = { ...initialFormData };
      formData.full_name = 'Sarah Johnson';
      formData.grade = '11th';
      formData.high_school = 'Lincoln High';
      formData.homeState = 'CA';
      formData.careerPath = 'engineering';
      formData.major = ['Computer Science'];
      formData.gpa = 3.8;
      formData.testType = 'SAT';
      formData.satScore = 1450;
      formData.budget = 60000;
      formData.preferredSize = 'medium';

      StorageHelper.saveProfile(formData);
      console.log('    💾 Profile saved:', { sat: 1450 });

      // Day 2: SAT score improved
      console.log('\n  📅 Day 2 - SAT score update');
      const day2Profile = StorageHelper.loadProfile();
      day2Profile.satScore = 1480; // Improved!

      StorageHelper.saveProfile(day2Profile);
      console.log('    ⬆️  SAT score updated:', { old: 1450, new: 1480 });

      // Day 7: Added second major
      console.log('\n  📅 Day 7 - Added second major');
      const day7Profile = StorageHelper.loadProfile();
      day7Profile.major.push('Mathematics');

      StorageHelper.saveProfile(day7Profile);
      console.log('    ➕ Major added:', day7Profile.major);

      // Verify final state
      const final = StorageHelper.loadProfile();
      expect(final.satScore).toBe(1480);
      expect(final.major).toContain('Computer Science');
      expect(final.major).toContain('Mathematics');

      console.log('\n  ✅ All updates persisted correctly');
      console.log('  ✅ Profile evolved over', 7, 'days');
    });
  });
});
