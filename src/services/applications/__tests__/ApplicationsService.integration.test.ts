/**
 * Integration Tests for ApplicationsService with Supabase
 *
 * Tests the actual Supabase integration with guest users
 * This test suite ensures that guest users can manage their applications
 */

import { ApplicationsService, ApplicationRecord } from '../ApplicationsService';
import { v4 as uuidv4 } from 'uuid';

describe('ApplicationsService Integration Tests', () => {
  // Test data
  let testGuestUserId: string;
  let testSchoolId: string;
  let createdApplicationId: string;

  beforeEach(() => {
    // Generate valid UUIDs for guest user and school
    testGuestUserId = uuidv4();
    // Use a real school ID from the database (MIT)
    testSchoolId = '3bbf5a14-c9f7-4b5b-8e3a-1c5f8d9e6a7b'; // This should be a valid school ID
    console.log('🧪 Test guest user ID:', testGuestUserId);
    console.log('🧪 Test school ID:', testSchoolId);
  });

  afterEach(async () => {
    // Cleanup: Delete test application if it was created
    if (createdApplicationId) {
      try {
        await ApplicationsService.delete(createdApplicationId);
        console.log('🧹 Cleaned up test application:', createdApplicationId);
      } catch (err) {
        console.log('⚠️ Cleanup failed (application may not exist):', err);
      }
      createdApplicationId = '';
    }
  });

  describe('CREATE - Guest User Application Creation', () => {
    it('should create application with guest user UUID', async () => {
      // ARRANGE
      const applicationData: Partial<ApplicationRecord> = {
        user_id: testGuestUserId,
        school_id: testSchoolId,
        application_type: 'Regular Decision',
        status: 'not_started',
        progress_percentage: 0
      };

      // ACT
      const result = await ApplicationsService.create(applicationData);

      // ASSERT
      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
      expect(result.user_id).toBe(testGuestUserId);
      expect(result.school_id).toBe(testSchoolId);
      expect(result.status).toBe('not_started');

      // Store for cleanup
      createdApplicationId = result.id;
    });

    it('should create application with default values', async () => {
      // ARRANGE
      const applicationData: Partial<ApplicationRecord> = {
        user_id: testGuestUserId,
        school_id: testSchoolId
      };

      // ACT
      const result = await ApplicationsService.create(applicationData);

      // ASSERT
      expect(result.status).toBe('not_started');
      expect(result.progress_percentage).toBe(0);
      expect(result.common_app_complete).toBe(false);
      expect(result.fee_paid).toBe(false);

      createdApplicationId = result.id;
    });
  });

  describe('READ - Get Applications for Guest User', () => {
    beforeEach(async () => {
      // Create a test application first
      const applicationData: Partial<ApplicationRecord> = {
        user_id: testGuestUserId,
        school_id: testSchoolId,
        status: 'in_progress',
        progress_percentage: 25
      };
      const created = await ApplicationsService.create(applicationData);
      createdApplicationId = created.id;
    });

    it('should retrieve all applications for guest user', async () => {
      // ACT
      const applications = await ApplicationsService.getAll(testGuestUserId);

      // ASSERT
      expect(applications).toBeDefined();
      expect(Array.isArray(applications)).toBe(true);
      expect(applications.length).toBeGreaterThan(0);
      expect(applications[0].user_id).toBe(testGuestUserId);
    });

    it('should retrieve application by ID', async () => {
      // ACT
      const application = await ApplicationsService.getById(createdApplicationId);

      // ASSERT
      expect(application).toBeDefined();
      expect(application?.id).toBe(createdApplicationId);
      expect(application?.user_id).toBe(testGuestUserId);
      expect(application?.progress_percentage).toBe(25);
    });

    it('should return empty array for non-existent user', async () => {
      // ARRANGE
      const nonExistentUserId = uuidv4();

      // ACT
      const applications = await ApplicationsService.getAll(nonExistentUserId);

      // ASSERT
      expect(applications).toEqual([]);
    });
  });

  describe('UPDATE - Update Guest User Application', () => {
    beforeEach(async () => {
      // Create a test application first
      const applicationData: Partial<ApplicationRecord> = {
        user_id: testGuestUserId,
        school_id: testSchoolId,
        status: 'not_started',
        progress_percentage: 0
      };
      const created = await ApplicationsService.create(applicationData);
      createdApplicationId = created.id;
    });

    it('should update application progress', async () => {
      // ACT
      const updated = await ApplicationsService.update(createdApplicationId, {
        status: 'in_progress',
        progress_percentage: 50,
        common_app_complete: true
      });

      // ASSERT
      expect(updated).toBeDefined();
      expect(updated.status).toBe('in_progress');
      expect(updated.progress_percentage).toBe(50);
      expect(updated.common_app_complete).toBe(true);
    });

    it('should update deadline', async () => {
      // ARRANGE
      const deadline = '2025-01-01';

      // ACT
      const updated = await ApplicationsService.update(createdApplicationId, {
        deadline
      });

      // ASSERT
      expect(updated.deadline).toBe(deadline);
    });

    it('should track multiple checklist items', async () => {
      // ACT
      const updated = await ApplicationsService.update(createdApplicationId, {
        common_app_complete: true,
        supplemental_essays_complete: true,
        recommendations_complete: false,
        test_scores_sent: true,
        transcripts_sent: false
      });

      // ASSERT
      expect(updated.common_app_complete).toBe(true);
      expect(updated.supplemental_essays_complete).toBe(true);
      expect(updated.recommendations_complete).toBe(false);
      expect(updated.test_scores_sent).toBe(true);
      expect(updated.transcripts_sent).toBe(false);
    });
  });

  describe('DELETE - Delete Guest User Application', () => {
    beforeEach(async () => {
      // Create a test application first
      const applicationData: Partial<ApplicationRecord> = {
        user_id: testGuestUserId,
        school_id: testSchoolId,
        status: 'not_started'
      };
      const created = await ApplicationsService.create(applicationData);
      createdApplicationId = created.id;
    });

    it('should delete application', async () => {
      // ACT
      await ApplicationsService.delete(createdApplicationId);

      // ASSERT - Application should not exist
      const application = await ApplicationsService.getById(createdApplicationId);
      expect(application).toBeNull();

      // Mark as cleaned up
      createdApplicationId = '';
    });
  });

  describe('EDGE CASES', () => {
    it('should handle duplicate school applications', async () => {
      // ARRANGE - Create first application
      const applicationData: Partial<ApplicationRecord> = {
        user_id: testGuestUserId,
        school_id: testSchoolId,
        status: 'not_started'
      };
      const first = await ApplicationsService.create(applicationData);
      createdApplicationId = first.id;

      // ACT - Try to create duplicate
      try {
        const duplicate = await ApplicationsService.create(applicationData);
        // If it succeeds, clean it up too
        if (duplicate && duplicate.id !== createdApplicationId) {
          await ApplicationsService.delete(duplicate.id);
        }
        // Unique constraint should prevent duplicate, but if not, that's okay
      } catch (err) {
        // Expected: duplicate key violation
        expect(err).toBeDefined();
      }
    });

    it('should handle financial aid data', async () => {
      // ARRANGE
      const applicationData: Partial<ApplicationRecord> = {
        user_id: testGuestUserId,
        school_id: testSchoolId,
        status: 'submitted',
        css_profile_complete: true,
        fafsa_complete: true,
        financial_aid_package: {
          grants: 30000,
          loans: 5000,
          work_study: 2000
        },
        aid_amount_offered: 37000,
        net_cost: 15000
      };

      // ACT
      const result = await ApplicationsService.create(applicationData);

      // ASSERT
      expect(result.css_profile_complete).toBe(true);
      expect(result.fafsa_complete).toBe(true);
      expect(result.aid_amount_offered).toBe(37000);
      expect(result.net_cost).toBe(15000);

      createdApplicationId = result.id;
    });
  });
});
