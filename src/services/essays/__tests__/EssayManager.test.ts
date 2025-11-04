import { EssayManager } from '../core/EssayManager';

describe('EssayManager', () => {
  let manager: EssayManager;

  beforeEach(() => {
    manager = new EssayManager();
    // Clear storage
    localStorage.clear();
  });

  describe('Essay Creation', () => {
    it('should create essay', () => {
      const essay = manager.createEssay({
        schoolId: 'stanford',
        prompt: 'Why Stanford?',
        promptType: 'why-school',
        content: 'Stanford is my dream school because...',
        status: 'draft'
      });

      expect(essay.id).toBeDefined();
      expect(essay.wordCount).toBeGreaterThan(0);
      expect(essay.version).toBe(1);
      expect(essay.createdDate).toBeInstanceOf(Date);
      expect(essay.lastUpdated).toBeInstanceOf(Date);
    });

    it('should auto-calculate word count', () => {
      const essay = manager.createEssay({
        schoolId: 'mit',
        prompt: 'Why MIT?',
        promptType: 'why-school',
        content: 'One two three four five',
        status: 'draft'
      });

      expect(essay.wordCount).toBe(5);
      expect(essay.characterCount).toBe(23);
    });
  });

  describe('Essay Updates', () => {
    it('should update essay and increment version', () => {
      const essay = manager.createEssay({
        schoolId: 'mit',
        prompt: 'Why MIT?',
        promptType: 'why-school',
        content: 'First draft',
        status: 'draft'
      });

      const updated = manager.updateEssay(essay.id, {
        content: 'Second draft with more content',
        status: 'review'
      });

      expect(updated?.version).toBe(2);
      expect(updated?.content).toBe('Second draft with more content');
      expect(updated?.status).toBe('review');
      expect(updated?.wordCount).toBe(5);
    });

    it('should update non-content fields without version bump', () => {
      const essay = manager.createEssay({
        schoolId: 'harvard',
        prompt: 'Test',
        promptType: 'personal',
        content: 'Content',
        status: 'draft'
      });

      const updated = manager.updateEssay(essay.id, {
        status: 'review',
        notes: 'Updated notes'
      });

      expect(updated?.version).toBe(1);
      expect(updated?.notes).toBe('Updated notes');
    });

    it('should return null for non-existent essay', () => {
      const updated = manager.updateEssay('non-existent', { status: 'final' });
      expect(updated).toBeNull();
    });
  });

  describe('Essay Deletion', () => {
    it('should delete essay', () => {
      const essay = manager.createEssay({
        schoolId: 'yale',
        prompt: 'Test',
        promptType: 'personal',
        content: 'Content',
        status: 'draft'
      });

      const result = manager.deleteEssay(essay.id);
      expect(result).toBe(true);
      expect(manager.getEssay(essay.id)).toBeNull();
    });

    it('should return false for non-existent essay', () => {
      const result = manager.deleteEssay('non-existent');
      expect(result).toBe(false);
    });

    it('should delete associated versions', () => {
      const essay = manager.createEssay({
        schoolId: 'princeton',
        prompt: 'Test',
        promptType: 'personal',
        content: 'Version 1',
        status: 'draft'
      });

      manager.updateEssay(essay.id, { content: 'Version 2' });
      manager.updateEssay(essay.id, { content: 'Version 3' });

      manager.deleteEssay(essay.id);

      const versions = manager.getVersions(essay.id);
      expect(versions.length).toBe(0);
    });
  });

  describe('Version Tracking', () => {
    it('should track versions', () => {
      const essay = manager.createEssay({
        schoolId: 'harvard',
        prompt: 'Test',
        promptType: 'personal',
        content: 'Version 1',
        status: 'draft'
      });

      manager.updateEssay(essay.id, { content: 'Version 2' });
      manager.updateEssay(essay.id, { content: 'Version 3' });

      const versions = manager.getVersions(essay.id);
      expect(versions.length).toBe(3);
      expect(versions[0].version).toBe(3); // Most recent first
      expect(versions[1].version).toBe(2);
      expect(versions[2].version).toBe(1);
    });

    it('should restore version', () => {
      const essay = manager.createEssay({
        schoolId: 'columbia',
        prompt: 'Test',
        promptType: 'personal',
        content: 'Version 1',
        status: 'draft'
      });

      manager.updateEssay(essay.id, { content: 'Version 2' });
      manager.updateEssay(essay.id, { content: 'Version 3' });

      const restored = manager.restoreVersion(essay.id, 1);
      expect(restored?.content).toBe('Version 1');
      expect(restored?.version).toBe(4); // New version
    });

    it('should return null for non-existent version', () => {
      const essay = manager.createEssay({
        schoolId: 'brown',
        prompt: 'Test',
        promptType: 'personal',
        content: 'Content',
        status: 'draft'
      });

      const restored = manager.restoreVersion(essay.id, 999);
      expect(restored).toBeNull();
    });

    it('should limit versions to 10', () => {
      const essay = manager.createEssay({
        schoolId: 'cornell',
        prompt: 'Test',
        promptType: 'personal',
        content: 'Version 1',
        status: 'draft'
      });

      // Create 15 versions
      for (let i = 2; i <= 15; i++) {
        manager.updateEssay(essay.id, { content: `Version ${i}` });
      }

      const versions = manager.getVersions(essay.id);
      expect(versions.length).toBe(10);
      expect(versions[0].version).toBe(15); // Most recent
      expect(versions[9].version).toBe(6);  // Oldest kept
    });
  });

  describe('Essay Retrieval', () => {
    it('should get essay by ID', () => {
      const essay = manager.createEssay({
        schoolId: 'dartmouth',
        prompt: 'Test',
        promptType: 'personal',
        content: 'Content',
        status: 'draft'
      });

      const retrieved = manager.getEssay(essay.id);
      expect(retrieved?.id).toBe(essay.id);
      expect(retrieved?.content).toBe('Content');
    });

    it('should return null for non-existent essay', () => {
      const retrieved = manager.getEssay('non-existent');
      expect(retrieved).toBeNull();
    });

    it('should get all essays', () => {
      manager.createEssay({
        schoolId: 'upenn',
        prompt: 'Test 1',
        promptType: 'personal',
        content: 'Content 1',
        status: 'draft'
      });

      manager.createEssay({
        schoolId: 'duke',
        prompt: 'Test 2',
        promptType: 'supplemental',
        content: 'Content 2',
        status: 'final'
      });

      const all = manager.getAllEssays();
      expect(all.length).toBe(2);
    });

    it('should get essays for school', () => {
      manager.createEssay({
        schoolId: 'stanford',
        prompt: 'Why Stanford?',
        promptType: 'why-school',
        content: 'Content 1',
        status: 'draft'
      });

      manager.createEssay({
        schoolId: 'stanford',
        prompt: 'Stanford Supplemental',
        promptType: 'supplemental',
        content: 'Content 2',
        status: 'review'
      });

      manager.createEssay({
        schoolId: 'mit',
        prompt: 'Why MIT?',
        promptType: 'why-school',
        content: 'Content 3',
        status: 'draft'
      });

      const stanfordEssays = manager.getEssaysForSchool('stanford');
      expect(stanfordEssays.length).toBe(2);
      expect(stanfordEssays.every(e => e.schoolId === 'stanford')).toBe(true);
    });
  });

  describe('Statistics', () => {
    it('should calculate statistics', () => {
      manager.createEssay({
        schoolId: 'yale',
        prompt: 'Test 1',
        promptType: 'personal',
        content: 'Draft essay',
        status: 'draft'
      });

      manager.createEssay({
        schoolId: 'princeton',
        prompt: 'Test 2',
        promptType: 'supplemental',
        content: 'Review essay',
        status: 'review'
      });

      manager.createEssay({
        schoolId: 'harvard',
        prompt: 'Test 3',
        promptType: 'why-school',
        content: 'Final essay',
        status: 'final'
      });

      const stats = manager.getStatistics();
      expect(stats.totalEssays).toBe(3);
      expect(stats.draftCount).toBe(1);
      expect(stats.reviewCount).toBe(1);
      expect(stats.finalCount).toBe(1);
      expect(stats.totalWords).toBeGreaterThan(0);
      expect(stats.averageWordCount).toBeGreaterThan(0);
      expect(stats.completionRate).toBeCloseTo(0.333, 2);
    });

    it('should handle empty statistics', () => {
      const stats = manager.getStatistics();
      expect(stats.totalEssays).toBe(0);
      expect(stats.totalWords).toBe(0);
      expect(stats.averageWordCount).toBe(0);
      expect(stats.completionRate).toBe(0);
    });
  });
});
