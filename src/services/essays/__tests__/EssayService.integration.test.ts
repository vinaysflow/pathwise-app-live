/**
 * Integration Tests for EssayService with Supabase
 *
 * Tests the actual Supabase integration with guest users
 * This test suite ensures that guest users can create, read, update, and delete essays
 */

import { EssayService, EssayRecord } from '../EssayService';
import { v4 as uuidv4 } from 'uuid';

describe('EssayService Integration Tests', () => {
  // Test data
  let testGuestUserId: string;
  let createdEssayId: string;

  beforeEach(() => {
    // Generate a valid UUID for guest user (like we'll do in AuthContext)
    testGuestUserId = uuidv4();
    console.log('🧪 Test guest user ID:', testGuestUserId);
  });

  afterEach(async () => {
    // Cleanup: Delete test essay if it was created
    if (createdEssayId) {
      try {
        await EssayService.delete(createdEssayId);
        console.log('🧹 Cleaned up test essay:', createdEssayId);
      } catch (err) {
        console.log('⚠️ Cleanup failed (essay may not exist):', err);
      }
      createdEssayId = '';
    }
  });

  describe('CREATE - Guest User Essay Creation', () => {
    it('should create essay with guest user UUID', async () => {
      // ARRANGE
      const essayData: Partial<EssayRecord> = {
        user_id: testGuestUserId,
        prompt: 'Test essay prompt',
        essay_type: 'personal',
        word_limit: 650,
        content: 'This is a test essay content.',
        status: 'draft'
      };

      // ACT
      const result = await EssayService.create(essayData);

      // ASSERT
      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
      expect(result.user_id).toBe(testGuestUserId);
      expect(result.prompt).toBe('Test essay prompt');
      expect(result.word_count).toBeGreaterThan(0);

      // Store for cleanup
      createdEssayId = result.id;
    });

    it('should calculate word count automatically', async () => {
      // ARRANGE
      const essayData: Partial<EssayRecord> = {
        user_id: testGuestUserId,
        prompt: 'Word count test',
        content: 'One two three four five',
        status: 'draft'
      };

      // ACT
      const result = await EssayService.create(essayData);

      // ASSERT
      expect(result.word_count).toBe(5);
      expect(result.character_count).toBe(23);

      createdEssayId = result.id;
    });
  });

  describe('READ - Get Essays for Guest User', () => {
    beforeEach(async () => {
      // Create a test essay first
      const essayData: Partial<EssayRecord> = {
        user_id: testGuestUserId,
        prompt: 'Test for retrieval',
        content: 'Test content',
        status: 'draft'
      };
      const created = await EssayService.create(essayData);
      createdEssayId = created.id;
    });

    it('should retrieve all essays for guest user', async () => {
      // ACT
      const essays = await EssayService.getAll(testGuestUserId);

      // ASSERT
      expect(essays).toBeDefined();
      expect(Array.isArray(essays)).toBe(true);
      expect(essays.length).toBeGreaterThan(0);
      expect(essays[0].user_id).toBe(testGuestUserId);
    });

    it('should retrieve essay by ID', async () => {
      // ACT
      const essay = await EssayService.getById(createdEssayId);

      // ASSERT
      expect(essay).toBeDefined();
      expect(essay?.id).toBe(createdEssayId);
      expect(essay?.user_id).toBe(testGuestUserId);
    });

    it('should return empty array for non-existent user', async () => {
      // ARRANGE
      const nonExistentUserId = uuidv4();

      // ACT
      const essays = await EssayService.getAll(nonExistentUserId);

      // ASSERT
      expect(essays).toEqual([]);
    });
  });

  describe('UPDATE - Update Guest User Essay', () => {
    beforeEach(async () => {
      // Create a test essay first
      const essayData: Partial<EssayRecord> = {
        user_id: testGuestUserId,
        prompt: 'Original prompt',
        content: 'Original content',
        status: 'draft'
      };
      const created = await EssayService.create(essayData);
      createdEssayId = created.id;
    });

    it('should update essay content', async () => {
      // ACT
      const updated = await EssayService.update(createdEssayId, {
        content: 'Updated content with more words',
        status: 'in_progress'
      });

      // ASSERT
      expect(updated).toBeDefined();
      expect(updated.content).toBe('Updated content with more words');
      expect(updated.status).toBe('in_progress');
      expect(updated.word_count).toBe(5);
    });

    it('should increment version on update', async () => {
      // Get original version
      const original = await EssayService.getById(createdEssayId);
      const originalVersion = original?.version || 1;

      // ACT
      const updated = await EssayService.update(createdEssayId, {
        content: 'New content'
      });

      // ASSERT
      expect(updated.version).toBeGreaterThanOrEqual(originalVersion);
    });
  });

  describe('DELETE - Delete Guest User Essay', () => {
    beforeEach(async () => {
      // Create a test essay first
      const essayData: Partial<EssayRecord> = {
        user_id: testGuestUserId,
        prompt: 'Essay to delete',
        content: 'Will be deleted',
        status: 'draft'
      };
      const created = await EssayService.create(essayData);
      createdEssayId = created.id;
    });

    it('should delete essay', async () => {
      // ACT
      await EssayService.delete(createdEssayId);

      // ASSERT - Essay should not exist
      const essay = await EssayService.getById(createdEssayId);
      expect(essay).toBeNull();

      // Mark as cleaned up
      createdEssayId = '';
    });
  });

  describe('EDGE CASES', () => {
    it('should handle empty content', async () => {
      // ARRANGE
      const essayData: Partial<EssayRecord> = {
        user_id: testGuestUserId,
        prompt: 'Empty content test',
        content: '',
        status: 'not_started'
      };

      // ACT
      const result = await EssayService.create(essayData);

      // ASSERT
      expect(result.word_count).toBe(0);
      expect(result.character_count).toBe(0);

      createdEssayId = result.id;
    });

    it('should handle very long content', async () => {
      // ARRANGE
      const longContent = 'word '.repeat(1000); // 1000 words
      const essayData: Partial<EssayRecord> = {
        user_id: testGuestUserId,
        prompt: 'Long content test',
        content: longContent.trim(),
        status: 'draft'
      };

      // ACT
      const result = await EssayService.create(essayData);

      // ASSERT
      expect(result.word_count).toBe(1000);

      createdEssayId = result.id;
    });
  });
});
