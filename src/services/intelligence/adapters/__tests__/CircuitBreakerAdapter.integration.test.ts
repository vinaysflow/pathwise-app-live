/**
 * Circuit Breaker and Adapter Fallback Integration Tests
 *
 * Plan acceptance: Every adapter has a working circuit-breaker with
 * health-check and fallback-to-core behavior verified by integration tests.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CircuitBreaker } from '../../../../lib/circuitBreaker';
import { NoOpRetrievalAdapter } from '../RetrievalAdapter';
import { NoOpEssayQualityAdapter } from '../EssayQualityAdapter';

describe('CircuitBreaker', () => {
  it('returns value when closed and fn succeeds', async () => {
    const healthCheck = vi.fn().mockResolvedValue('ok' as const);
    const breaker = new CircuitBreaker('test', healthCheck, {
      failureThreshold: 3,
      recoveryIntervalMs: 100,
    });
    const result = await breaker.execute(
      async () => 'success',
      'fallback'
    );
    expect(result.value).toBe('success');
    expect(result.fromFallback).toBe(false);
  });

  it('returns fallback when fn throws and circuit opens after threshold', async () => {
    const healthCheck = vi.fn().mockResolvedValue('down' as const);
    const breaker = new CircuitBreaker('test', healthCheck, {
      failureThreshold: 3,
      recoveryIntervalMs: 10_000,
    });
    const fn = vi.fn().mockRejectedValue(new Error('adapter down'));

    const first = await breaker.execute(fn, 'fallback');
    const second = await breaker.execute(fn, 'fallback');
    const third = await breaker.execute(fn, 'fallback');
    expect(first.fromFallback).toBe(true);
    expect(second.fromFallback).toBe(true);
    expect(third.value).toBe('fallback');
    expect(third.fromFallback).toBe(true);
    expect(breaker.getState()).toBe('open');
  });

  it('uses fallback when circuit is open', async () => {
    const healthCheck = vi.fn().mockResolvedValue('down' as const);
    const breaker = new CircuitBreaker('test', healthCheck, {
      failureThreshold: 2,
      recoveryIntervalMs: 10_000,
    });
    const fn = vi.fn().mockRejectedValue(new Error('fail'));

    await breaker.execute(fn, 'fallback');
    await breaker.execute(fn, 'fallback');
    const afterOpen = await breaker.execute(async () => 'would-succeed', 'fallback');
    expect(afterOpen.value).toBe('fallback');
    expect(afterOpen.fromFallback).toBe(true);
  });

  it('recovers when health check passes after recovery interval', async () => {
    const healthCheck = vi.fn().mockResolvedValue('ok' as const);
    const breaker = new CircuitBreaker('test', healthCheck, {
      failureThreshold: 1,
      recoveryIntervalMs: 50,
    });
    await breaker.execute(async () => {
      throw new Error('fail');
    }, 'fallback');
    expect(breaker.getState()).toBe('open');

    await new Promise((r) => setTimeout(r, 60));
    const result = await breaker.execute(async () => 'recovered', 'fallback');
    expect(result.value).toBe('recovered');
    expect(result.fromFallback).toBe(false);
    expect(breaker.getState()).toBe('closed');
  });
});

describe('NoOpRetrievalAdapter', () => {
  it('returns empty result and does not throw', async () => {
    const adapter = new NoOpRetrievalAdapter();
    const result = await adapter.retrieve({
      userId: 'user-1',
      schoolIds: ['s1'],
      limit: 5,
    });
    expect(result).toEqual({ schoolIds: [], promptIds: [], scores: [], snippets: [] });
  });

  it('healthCheck returns ok', async () => {
    const adapter = new NoOpRetrievalAdapter();
    expect(await adapter.healthCheck()).toBe('ok');
  });

});

describe('NoOpEssayQualityAdapter', () => {
  it('returns empty signals and does not throw', async () => {
    const adapter = new NoOpEssayQualityAdapter();
    const result = await adapter.analyze({
      text: 'Sample essay text.',
      prompt: 'Why us?',
      wordLimit: 250,
    });
    expect(result).toEqual({});
  });

  it('healthCheck returns ok', async () => {
    const adapter = new NoOpEssayQualityAdapter();
    expect(await adapter.healthCheck()).toBe('ok');
  });
});
