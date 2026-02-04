/**
 * Mock Factory Functions
 * 
 * Generate mock data for testing
 */

import { vi } from 'vitest';

/**
 * Create a mock Supabase client
 */
export function createMockSupabase() {
  return {
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      insert: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      delete: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      or: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: null, error: null }),
      then: vi.fn().mockResolvedValue({ data: [], error: null })
    })),
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
      getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null })
    }
  };
}

/**
 * Create a mock StorageHelper
 */
export function createMockStorageHelper() {
  const storage: Record<string, any> = {};
  
  return {
    load: vi.fn((key: string) => storage[key] || null),
    save: vi.fn((key: string, value: any) => {
      storage[key] = value;
    }),
    remove: vi.fn((key: string) => {
      delete storage[key];
    }),
    clear: vi.fn(() => {
      Object.keys(storage).forEach(key => delete storage[key]);
    }),
    getStorage: () => storage
  };
}

/**
 * Create a mock TimelineManager
 */
export function createMockTimelineManager() {
  const milestones: any[] = [];
  
  return {
    addMilestone: vi.fn((milestone: any) => {
      milestones.push({ ...milestone, id: `milestone-${Date.now()}` });
      return milestones[milestones.length - 1];
    }),
    removeMilestone: vi.fn((id: string) => {
      const index = milestones.findIndex(m => m.id === id);
      if (index !== -1) {
        milestones.splice(index, 1);
        return true;
      }
      return false;
    }),
    getAllMilestones: vi.fn(() => milestones),
    getUpcomingMilestones: vi.fn((days: number = 30) => milestones),
    getOverdueMilestones: vi.fn(() => milestones.filter(m => !m.completed)),
    getMilestones: () => milestones
  };
}
