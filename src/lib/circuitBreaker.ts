/**
 * Circuit Breaker for Intelligence Adapters
 *
 * Per plan: every leverage adapter must implement a circuit-breaker that opens
 * after 3 consecutive failures and falls back to the no-adapter code path.
 * Periodic recovery probe (every 60s when open) auto-closes when the tool recovers.
 *
 * Usage:
 *   const breaker = new CircuitBreaker('retrieval-adapter', healthCheckFn, {
 *     failureThreshold: 3,
 *     recoveryIntervalMs: 60_000,
 *   });
 *   const result = await breaker.execute(() => adapter.retrieve(...));
 */

export type HealthStatus = 'ok' | 'degraded' | 'down';

export interface CircuitBreakerConfig {
  /** Number of consecutive failures before opening */
  failureThreshold?: number;
  /** Time between recovery probes when circuit is open (ms) */
  recoveryIntervalMs?: number;
  /** Timeout for healthCheck (ms) */
  healthCheckTimeoutMs?: number;
}

const DEFAULT_CONFIG: Required<CircuitBreakerConfig> = {
  failureThreshold: 3,
  recoveryIntervalMs: 60_000,
  healthCheckTimeoutMs: 2_000,
};

export class CircuitBreaker {
  private readonly name: string;
  private readonly healthCheck: () => Promise<HealthStatus>;
  private readonly config: Required<CircuitBreakerConfig>;
  private failureCount = 0;
  private lastFailureTime = 0;
  private lastRecoveryProbe = 0;
  private state: 'closed' | 'open' = 'closed';

  constructor(
    name: string,
    healthCheck: () => Promise<HealthStatus>,
    config: CircuitBreakerConfig = {}
  ) {
    this.name = name;
    this.healthCheck = healthCheck;
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /** Current circuit state */
  getState(): 'closed' | 'open' {
    return this.state;
  }

  /** Whether the circuit allows execution (closed) */
  isAvailable(): boolean {
    if (this.state === 'closed') return true;
    // Check if recovery window has passed
    const now = Date.now();
    if (now - this.lastRecoveryProbe >= this.config.recoveryIntervalMs) {
      return true; // Will attempt recovery on next execute
    }
    return false;
  }

  /**
   * Run health check with timeout.
   * Emits adapter.health conceptually (caller can log/metric).
   */
  async healthCheckWithTimeout(): Promise<HealthStatus> {
    const timeoutMs = this.config.healthCheckTimeoutMs;
    const race = Promise.race([
      this.healthCheck(),
      new Promise<HealthStatus>((_, reject) =>
        setTimeout(() => reject(new Error('Health check timeout')), timeoutMs)
      ),
    ]);
    try {
      const status = await race;
      return status;
    } catch {
      return 'down';
    }
  }

  /**
   * Execute a function through the circuit.
   * Returns fallback value when circuit is open.
   */
  async execute<T>(
    fn: () => Promise<T>,
    fallback: T
  ): Promise<{ value: T; fromFallback: boolean }> {
    // If open, try recovery probe first
    if (this.state === 'open') {
      const now = Date.now();
      if (now - this.lastRecoveryProbe >= this.config.recoveryIntervalMs) {
        this.lastRecoveryProbe = now;
        const status = await this.healthCheckWithTimeout();
        if (status === 'ok' || status === 'degraded') {
          this.state = 'closed';
          this.failureCount = 0;
          // Proceed to execute
        } else {
          return { value: fallback, fromFallback: true };
        }
      } else {
        return { value: fallback, fromFallback: true };
      }
    }

    try {
      const value = await fn();
      this.failureCount = 0;
      return { value, fromFallback: false };
    } catch (err) {
      this.failureCount += 1;
      this.lastFailureTime = Date.now();
      if (this.failureCount >= this.config.failureThreshold) {
        this.state = 'open';
      }
      return { value: fallback, fromFallback: true };
    }
  }

  /** Reset circuit to closed state (for tests) */
  reset(): void {
    this.state = 'closed';
    this.failureCount = 0;
    this.lastFailureTime = 0;
    this.lastRecoveryProbe = 0;
  }
}
