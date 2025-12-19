/**
 * Rate Limiting - LEGO Brick Tests (TDD Cycle 3)
 *
 * Tests for client-side rate limiting to prevent bot spam.
 * Following TDD RED-GREEN-REFACTOR cycle.
 *
 * Component Requirements:
 * - Pure functions (no side effects)
 * - Defensive programming (null checks, type validation)
 * - Single responsibility (ONLY rate limiting logic)
 * - Predictable behavior (same input = same output)
 *
 * Test Coverage:
 * - Tests 22-31: Rate limiting utility functions
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  createRateLimiter,
  checkRateLimit,
  resetRateLimit,
  type RateLimiter,
  type RateLimitResult,
} from '../rateLimit';

describe('Rate Limiting - LEGO Brick Tests', () => {
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // RED: Test 22 - createRateLimiter() creates valid limiter config
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should create rate limiter with max attempts and time window', () => {
    const limiter = createRateLimiter('test-action', 3, 60000); // 3 attempts per 60 seconds

    expect(limiter).toHaveProperty('key');
    expect(limiter).toHaveProperty('maxAttempts');
    expect(limiter).toHaveProperty('windowMs');
    expect(limiter).toHaveProperty('attempts');

    expect(limiter.key).toBe('test-action');
    expect(limiter.maxAttempts).toBe(3);
    expect(limiter.windowMs).toBe(60000);
    expect(limiter.attempts).toEqual([]);
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // RED: Test 23 - checkRateLimit() allows first attempt
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should allow first attempt (no rate limit hit)', () => {
    const limiter = createRateLimiter('test-action', 3, 60000);
    const result = checkRateLimit(limiter);

    expect(result.allowed).toBe(true);
    expect(result.remainingAttempts).toBe(2); // 3 max - 1 used = 2 remaining
    expect(result.resetTime).toBeUndefined();
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // RED: Test 24 - checkRateLimit() tracks multiple attempts
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should track multiple attempts within time window', () => {
    const limiter = createRateLimiter('test-action', 3, 60000);

    // Attempt 1
    const result1 = checkRateLimit(limiter);
    expect(result1.allowed).toBe(true);
    expect(result1.remainingAttempts).toBe(2);

    // Attempt 2
    const result2 = checkRateLimit(limiter);
    expect(result2.allowed).toBe(true);
    expect(result2.remainingAttempts).toBe(1);

    // Attempt 3 (last allowed)
    const result3 = checkRateLimit(limiter);
    expect(result3.allowed).toBe(true);
    expect(result3.remainingAttempts).toBe(0);
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // RED: Test 25 - checkRateLimit() blocks after max attempts exceeded
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should block attempts after max attempts exceeded', () => {
    const limiter = createRateLimiter('test-action', 3, 60000);

    // Use up all 3 attempts
    checkRateLimit(limiter);
    checkRateLimit(limiter);
    checkRateLimit(limiter);

    // 4th attempt should be blocked
    const result4 = checkRateLimit(limiter);
    expect(result4.allowed).toBe(false);
    expect(result4.remainingAttempts).toBe(0);
    expect(result4.resetTime).toBeDefined();
    expect(result4.resetTime).toBeGreaterThan(Date.now());
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // RED: Test 26 - checkRateLimit() cleans old attempts outside window
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should clean old attempts outside time window', () => {
    const limiter = createRateLimiter('test-action', 3, 1000); // 3 attempts per 1 second

    // Add old attempts (simulate past submissions)
    const oldTime = Date.now() - 2000; // 2 seconds ago (outside 1 second window)
    limiter.attempts.push(oldTime, oldTime, oldTime);

    // New attempt should be allowed (old attempts cleaned)
    const result = checkRateLimit(limiter);
    expect(result.allowed).toBe(true);
    expect(result.remainingAttempts).toBe(2); // Fresh start after cleaning
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // RED: Test 27 - resetRateLimit() clears all attempts
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should reset rate limiter and clear all attempts', () => {
    const limiter = createRateLimiter('test-action', 3, 60000);

    // Use up all attempts
    checkRateLimit(limiter);
    checkRateLimit(limiter);
    checkRateLimit(limiter);

    // Should be blocked
    const blockedResult = checkRateLimit(limiter);
    expect(blockedResult.allowed).toBe(false);

    // Reset
    resetRateLimit(limiter);

    // Should work again
    const afterReset = checkRateLimit(limiter);
    expect(afterReset.allowed).toBe(true);
    expect(afterReset.remainingAttempts).toBe(2);
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // RED: Test 28 - checkRateLimit() handles different limiters independently
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should handle different rate limiters independently', () => {
    const loginLimiter = createRateLimiter('login', 3, 60000);
    const searchLimiter = createRateLimiter('search', 5, 60000);

    // Use login limiter
    checkRateLimit(loginLimiter);
    checkRateLimit(loginLimiter);

    // Use search limiter
    checkRateLimit(searchLimiter);

    // Check remaining attempts
    const loginResult = checkRateLimit(loginLimiter);
    const searchResult = checkRateLimit(searchLimiter);

    expect(loginResult.remainingAttempts).toBe(0); // 3 max - 3 used = 0
    expect(searchResult.remainingAttempts).toBe(3); // 5 max - 2 used = 3
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // DEFENSIVE: Test 29 - Handles edge case of 0 max attempts
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should handle edge case of 0 max attempts (always blocked)', () => {
    const limiter = createRateLimiter('test-action', 0, 60000);

    const result = checkRateLimit(limiter);
    expect(result.allowed).toBe(false);
    expect(result.remainingAttempts).toBe(0);
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // DEFENSIVE: Test 30 - Handles negative max attempts defensively
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should handle negative max attempts defensively', () => {
    const limiter = createRateLimiter('test-action', -5, 60000);

    // Negative should be treated as 0 (always blocked)
    const result = checkRateLimit(limiter);
    expect(result.allowed).toBe(false);
    expect(result.remainingAttempts).toBe(0);
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // DEFENSIVE: Test 31 - Handles very small time window (edge case)
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  it('should handle very small time window correctly', () => {
    const limiter = createRateLimiter('test-action', 2, 1); // 2 attempts per 1ms

    // First attempt
    const result1 = checkRateLimit(limiter);
    expect(result1.allowed).toBe(true);

    // Wait 2ms (outside 1ms window)
    const start = Date.now();
    while (Date.now() - start < 2) {
      // Busy wait
    }

    // Second attempt should be allowed (first attempt expired)
    const result2 = checkRateLimit(limiter);
    expect(result2.allowed).toBe(true);
    expect(result2.remainingAttempts).toBe(1); // Fresh window
  });
});
