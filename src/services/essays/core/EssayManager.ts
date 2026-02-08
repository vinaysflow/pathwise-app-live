import { Essay, EssayVersion, EssayStatistics } from '../types';
import { EssayAnalyzer } from './EssayAnalyzer';
import { storageAdapter } from '../../../lib/storage';

/**
 * EssayManager - Manage essays and versions
 */
export class EssayManager {
  private essays: Essay[] = [];
  private versions: EssayVersion[] = [];
  private analyzer = new EssayAnalyzer();
  private storageKey = 'pathwise-essays';

  constructor() {
    this.loadFromStorage();
  }

  /**
   * Create new essay
   */
  createEssay(data: Omit<Essay, 'id' | 'wordCount' | 'characterCount' | 'version' | 'createdDate' | 'lastUpdated'>): Essay {
    const analyzer = this.analyzer;
    const wordCount = analyzer.countWords(data.content);

    const essay: Essay = {
      ...data,
      id: `essay-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      wordCount,
      characterCount: data.content.length,
      version: 1,
      createdDate: new Date(),
      lastUpdated: new Date()
    };

    this.essays.push(essay);
    this.saveVersion(essay);
    this.saveToStorage();
    return essay;
  }

  /**
   * Update essay content
   */
  updateEssay(id: string, updates: Partial<Essay>): Essay | null {
    const essay = this.essays.find(e => e.id === id);
    if (!essay) return null;

    // If content changed, update word count and create version
    if (updates.content !== undefined && updates.content !== essay.content) {
      const wordCount = this.analyzer.countWords(updates.content);
      updates.wordCount = wordCount;
      updates.characterCount = updates.content.length;
      updates.version = (essay.version || 1) + 1;
    }

    Object.assign(essay, updates);
    essay.lastUpdated = new Date();

    if (updates.content) {
      this.saveVersion(essay);
    }

    this.saveToStorage();
    return essay;
  }

  /**
   * Delete essay
   */
  deleteEssay(id: string): boolean {
    const index = this.essays.findIndex(e => e.id === id);
    if (index === -1) return false;

    this.essays.splice(index, 1);
    this.versions = this.versions.filter(v => v.essayId !== id);
    this.saveToStorage();
    return true;
  }

  /**
   * Get essay by ID
   */
  getEssay(id: string): Essay | null {
    return this.essays.find(e => e.id === id) || null;
  }

  /**
   * Get all essays
   */
  getAllEssays(): Essay[] {
    return [...this.essays];
  }

  /**
   * Get essays for school
   */
  getEssaysForSchool(schoolId: string): Essay[] {
    return this.essays.filter(e => e.schoolId === schoolId);
  }

  /**
   * Get essay versions
   */
  getVersions(essayId: string): EssayVersion[] {
    return this.versions
      .filter(v => v.essayId === essayId)
      .sort((a, b) => b.version - a.version);
  }

  /**
   * Restore version
   */
  restoreVersion(essayId: string, versionNumber: number): Essay | null {
    const essay = this.getEssay(essayId);
    const version = this.versions.find(v => v.essayId === essayId && v.version === versionNumber);

    if (!essay || !version) return null;

    return this.updateEssay(essayId, {
      content: version.content,
      wordCount: version.wordCount
    });
  }

  /**
   * Get statistics
   */
  getStatistics(): EssayStatistics {
    const total = this.essays.length;
    const draft = this.essays.filter(e => e.status === 'draft').length;
    const review = this.essays.filter(e => e.status === 'review').length;
    const final = this.essays.filter(e => e.status === 'final').length;
    const totalWords = this.essays.reduce((sum, e) => sum + e.wordCount, 0);

    return {
      totalEssays: total,
      draftCount: draft,
      reviewCount: review,
      finalCount: final,
      totalWords,
      averageWordCount: total > 0 ? totalWords / total : 0,
      completionRate: total > 0 ? final / total : 0
    };
  }

  /**
   * Save essay version
   */
  private saveVersion(essay: Essay): void {
    const version: EssayVersion = {
      id: `version-${Date.now()}`,
      essayId: essay.id,
      version: essay.version,
      content: essay.content,
      wordCount: essay.wordCount,
      timestamp: new Date()
    };

    this.versions.push(version);

    // Keep only last 10 versions per essay
    const essayVersions = this.versions.filter(v => v.essayId === essay.id);
    if (essayVersions.length > 10) {
      const toRemove = essayVersions
        .sort((a, b) => a.version - b.version)
        .slice(0, essayVersions.length - 10);
      this.versions = this.versions.filter(v => !toRemove.includes(v));
    }
  }

  /**
   * Save to localStorage
   */
  private saveToStorage(): void {
    try {
      storageAdapter.setItem(this.storageKey, JSON.stringify({
        essays: this.essays,
        versions: this.versions
      }));
    } catch (error) {
      console.error('Failed to save essays:', error);
    }
  }

  /**
   * Load from localStorage
   */
  private loadFromStorage(): void {
    try {
      const data = storageAdapter.getItem(this.storageKey);
      if (data) {
        const parsed = JSON.parse(data);
        this.essays = parsed.essays.map((e: any) => ({
          ...e,
          createdDate: new Date(e.createdDate),
          lastUpdated: new Date(e.lastUpdated)
        }));
        this.versions = parsed.versions.map((v: any) => ({
          ...v,
          timestamp: new Date(v.timestamp)
        }));
      }
    } catch (error) {
      console.error('Failed to load essays:', error);
    }
  }
}
