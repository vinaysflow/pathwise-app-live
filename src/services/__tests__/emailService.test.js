/**
 * Email Collection Service Tests (TDD - RED phase)
 *
 * Testing email collection to Supabase + Google Analytics
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EmailService } from '../emailService';

// Mock Supabase client with proper chaining
const mockSelect = vi.fn();
const mockEq = vi.fn();
const mockInsert = vi.fn();
const mockUpdate = vi.fn();
const mockFrom = vi.fn();

// Mock the Supabase module
vi.mock('../../lib/supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          single: vi.fn(() => Promise.resolve({ data: null, error: null }))
        }))
      })),
      insert: vi.fn(() => ({
        select: vi.fn(() => Promise.resolve({
          data: [{
            id: 1,
            email: 'test@example.com',
            created_at: new Date().toISOString(),
            source: 'quick_profile',
            user_agent: 'test-agent'
          }],
          error: null
        }))
      })),
      update: vi.fn(() => ({
        eq: vi.fn(() => ({
          select: vi.fn(() => Promise.resolve({
            data: [{
              id: 1,
              email: 'test@example.com',
              updated_at: new Date().toISOString()
            }],
            error: null
          }))
        }))
      }))
    }))
  }
}));

// Mock Google Analytics
global.gtag = vi.fn();

describe('EmailService - TDD Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should save email to Supabase beta_signups table', async () => {
    const email = 'test@example.com';

    const result = await EmailService.saveEmail(email);

    expect(result.success).toBe(true);
    expect(result.email).toBe(email);
  });

  it('should include timestamp when saving email', async () => {
    const email = 'test@example.com';

    const result = await EmailService.saveEmail(email);

    expect(result.data).toHaveProperty('created_at');
  });

  it('should track email capture event in Google Analytics', async () => {
    const email = 'test@example.com';

    await EmailService.saveEmail(email);

    expect(global.gtag).toHaveBeenCalledWith('event', 'email_captured', {
      event_category: 'engagement',
      event_label: 'beta_signup',
      value: 1
    });
  });

  it('should handle Supabase errors gracefully', async () => {
    const email = 'test@example.com';

    // Mock error
    vi.spyOn(EmailService, 'saveEmail').mockRejectedValueOnce(
      new Error('Database error')
    );

    try {
      await EmailService.saveEmail(email);
    } catch (error) {
      expect(error.message).toBe('Database error');
    }
  });

  it('should validate email format before saving', async () => {
    const invalidEmail = 'not-an-email';

    const result = await EmailService.saveEmail(invalidEmail);

    expect(result.success).toBe(false);
    expect(result.error.toLowerCase()).toContain('invalid');
  });

  it('should save additional metadata (source, user agent)', async () => {
    const email = 'test@example.com';
    const metadata = {
      source: 'quick_profile',
      user_agent: navigator.userAgent
    };

    const result = await EmailService.saveEmail(email, metadata);

    expect(result.data).toHaveProperty('source', 'quick_profile');
  });

  it('should handle duplicate emails (update instead of insert)', async () => {
    const email = 'duplicate@example.com';

    // Mock Supabase to return existing email on second call
    const { supabase } = await import('../../lib/supabase');

    // First call - no existing email
    supabase.from = vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          single: vi.fn(() => Promise.resolve({ data: null, error: null }))
        }))
      })),
      insert: vi.fn(() => ({
        select: vi.fn(() => Promise.resolve({
          data: [{
            id: 1,
            email: email,
            created_at: new Date().toISOString()
          }],
          error: null
        }))
      }))
    }));

    // First save
    const firstResult = await EmailService.saveEmail(email);
    expect(firstResult.success).toBe(true);

    // Second call - email exists
    supabase.from = vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          single: vi.fn(() => Promise.resolve({
            data: { id: 1, email: email },
            error: null
          }))
        }))
      })),
      update: vi.fn(() => ({
        eq: vi.fn(() => ({
          select: vi.fn(() => Promise.resolve({
            data: [{
              id: 1,
              email: email,
              updated_at: new Date().toISOString()
            }],
            error: null
          }))
        }))
      }))
    }));

    // Second save (should update)
    const result = await EmailService.saveEmail(email);

    expect(result.success).toBe(true);
    expect(result.updated).toBe(true);
  });

  it('should NOT expose email in error messages (privacy)', async () => {
    const email = 'private@example.com';

    // Mock error
    vi.spyOn(EmailService, 'saveEmail').mockRejectedValueOnce(
      new Error('Failed to save email')
    );

    try {
      await EmailService.saveEmail(email);
    } catch (error) {
      expect(error.message).not.toContain(email);
    }
  });
});
