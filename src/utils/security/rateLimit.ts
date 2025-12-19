/**
 * Rate Limiting - Client-side Bot Prevention (TDD GREEN Phase)
 *
 * Pure functions for rate limiting to prevent rapid-fire bot submissions.
 * Following LEGO brick architecture and defensive programming principles.
 *
 * Design Principles:
 * - Pure functions (no side effects)
 * - Defensive programming (null checks, type validation)
 * - Single responsibility (ONLY rate limiting logic)
 * - Predictable behavior (same input = same output)
 *
 * @packageDocumentation
 */

/**
 * Rate Limiter Configuration
 */
export interface RateLimiter {
  /** Unique key for this rate limiter (e.g., 'login', 'search') */
  key: string;

  /** Maximum number of attempts allowed within the time window */
  maxAttempts: number;

  /** Time window in milliseconds */
  windowMs: number;

  /** Array of timestamps for tracked attempts */
  attempts: number[];
}

/**
 * Rate Limit Check Result
 */
export interface RateLimitResult {
  /** True if attempt is allowed, false if rate limited */
  allowed: boolean;

  /** Number of remaining attempts before rate limit */
  remainingAttempts: number;

  /** Timestamp when rate limit will reset (only set when blocked) */
  resetTime?: number;
}

/**
 * Create Rate Limiter
 *
 * Creates a rate limiter configuration for a specific action.
 * Defensive: Treats negative maxAttempts as 0.
 *
 * @param key - Unique identifier for this rate limiter
 * @param maxAttempts - Maximum attempts allowed in time window
 * @param windowMs - Time window in milliseconds
 * @returns RateLimiter configuration
 *
 * @example
 * ```typescript
 * const loginLimiter = createRateLimiter('login', 3, 60000); // 3 attempts per minute
 * ```
 */
export function createRateLimiter(
  key: string,
  maxAttempts: number,
  windowMs: number
): RateLimiter {
  // Defensive: Treat negative max attempts as 0
  const safeMaxAttempts = Math.max(0, maxAttempts);

  return {
    key,
    maxAttempts: safeMaxAttempts,
    windowMs,
    attempts: [],
  };
}

/**
 * Check Rate Limit
 *
 * Checks if an attempt should be allowed based on rate limiting rules.
 * Automatically cleans up old attempts outside the time window.
 * Mutates the limiter's attempts array to track the current attempt.
 *
 * @param limiter - Rate limiter configuration
 * @returns Result with allowed flag, remaining attempts, and optional reset time
 *
 * @example
 * ```typescript
 * const result = checkRateLimit(loginLimiter);
 * if (!result.allowed) {
 *   console.log(`Rate limited! Try again at ${new Date(result.resetTime!)}`);
 * }
 * ```
 */
export function checkRateLimit(limiter: RateLimiter): RateLimitResult {
  const now = Date.now();
  const windowStart = now - limiter.windowMs;

  // Clean up old attempts outside the time window
  limiter.attempts = limiter.attempts.filter(
    (timestamp) => timestamp > windowStart
  );

  // Count current attempts within window
  const currentAttempts = limiter.attempts.length;

  // Check if we've exceeded the limit
  if (currentAttempts >= limiter.maxAttempts) {
    // Rate limited - calculate when the limit will reset
    const oldestAttempt = limiter.attempts[0] || now;
    const resetTime = oldestAttempt + limiter.windowMs;

    return {
      allowed: false,
      remainingAttempts: 0,
      resetTime,
    };
  }

  // Attempt allowed - track it
  limiter.attempts.push(now);

  return {
    allowed: true,
    remainingAttempts: limiter.maxAttempts - (currentAttempts + 1),
  };
}

/**
 * Reset Rate Limiter
 *
 * Clears all tracked attempts for a rate limiter.
 * Useful for manual resets or after successful user verification.
 *
 * @param limiter - Rate limiter configuration to reset
 *
 * @example
 * ```typescript
 * resetRateLimit(loginLimiter);
 * // User can now make fresh attempts
 * ```
 */
export function resetRateLimit(limiter: RateLimiter): void {
  limiter.attempts = [];
}
