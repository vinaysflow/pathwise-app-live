/**
 * Essay Analysis Cache
 * 
 * Caches essay analysis results to avoid re-analyzing identical content.
 * Uses content-based hashing, TTL, and LRU eviction for memory efficiency.
 */

import type { ExtendedEssayAnalysis } from '../core/EssayAnalyzer';
import { logError } from '../../../utils/monitoring';

interface CachedAnalysis {
  analysis: ExtendedEssayAnalysis;
  timestamp: number;
  accessCount: number;
  lastAccessed: number;
}

/**
 * Essay Analysis Cache with LRU eviction
 */
export class EssayAnalysisCache {
  private cache: Map<string, CachedAnalysis> = new Map();
  private maxSize: number = 1000; // Maximum cached entries
  private ttl: number = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

  /**
   * Get cached analysis if available and not expired
   */
  get(contentHash: string): ExtendedEssayAnalysis | null {
    try {
      const cached = this.cache.get(contentHash);
      
      if (!cached) {
        return null;
      }

      // Check if expired
      const now = Date.now();
      if (now - cached.timestamp > this.ttl) {
        this.cache.delete(contentHash);
        return null;
      }

      // Update access tracking
      cached.accessCount++;
      cached.lastAccessed = now;

      return cached.analysis;
    } catch (error) {
      logError(error as Error, {
        component: 'EssayAnalysisCache',
        action: 'get',
        metadata: { contentHash: contentHash?.substring(0, 20) }
      });
      return null;
    }
  }

  /**
   * Store analysis result in cache
   */
  set(contentHash: string, analysis: ExtendedEssayAnalysis): void {
    try {
      // If cache is full, evict least recently used
      if (this.cache.size >= this.maxSize && !this.cache.has(contentHash)) {
        this.evictLRU();
      }

      this.cache.set(contentHash, {
        analysis,
        timestamp: Date.now(),
        accessCount: 1,
        lastAccessed: Date.now()
      });
    } catch (error) {
      logError(error as Error, {
        component: 'EssayAnalysisCache',
        action: 'set',
        metadata: { contentHash: contentHash?.substring(0, 20) }
      });
      // Continue without caching
    }
  }

  /**
   * Invalidate cache entry
   */
  invalidate(contentHash: string): void {
    try {
      this.cache.delete(contentHash);
    } catch (error) {
      logError(error as Error, {
        component: 'EssayAnalysisCache',
        action: 'invalidate'
      });
    }
  }

  /**
   * Clear all cache entries
   */
  clear(): void {
    try {
      this.cache.clear();
    } catch (error) {
      logError(error as Error, {
        component: 'EssayAnalysisCache',
        action: 'clear'
      });
    }
  }

  /**
   * Evict least recently used entry
   */
  private evictLRU(): void {
    try {
      let lruKey: string | null = null;
      let lruTime = Infinity;

      for (const [key, value] of this.cache.entries()) {
        if (value.lastAccessed < lruTime) {
          lruTime = value.lastAccessed;
          lruKey = key;
        }
      }

      if (lruKey) {
        this.cache.delete(lruKey);
      }
    } catch (error) {
      logError(error as Error, {
        component: 'EssayAnalysisCache',
        action: 'evictLRU'
      });
      // If eviction fails, clear oldest entry by timestamp
      if (this.cache.size > 0) {
        const firstKey = this.cache.keys().next().value;
        if (firstKey) {
          this.cache.delete(firstKey);
        }
      }
    }
  }

  /**
   * Get cache statistics
   */
  getStats(): {
    size: number;
    maxSize: number;
    hitRate?: number;
  } {
    return {
      size: this.cache.size,
      maxSize: this.maxSize
    };
  }

  /**
   * Hash content to create cache key
   */
  static hashContent(content: string): string {
    try {
      // Simple hash function (for production, consider using crypto.subtle)
      let hash = 0;
      const str = content.substring(0, 10000); // Limit hash input to prevent memory issues
      
      for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32-bit integer
      }
      
      return Math.abs(hash).toString(36);
    } catch (error) {
      logError(error as Error, {
        component: 'EssayAnalysisCache',
        action: 'hashContent'
      });
      // Fallback: use content length and first/last chars
      return `${content.length}-${content.substring(0, 10)}-${content.substring(Math.max(0, content.length - 10))}`;
    }
  }
}
