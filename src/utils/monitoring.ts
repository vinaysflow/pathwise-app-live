/**
 * Production Monitoring Utility
 * 
 * Centralized error logging and performance tracking for production monitoring.
 * Integrates with external services (Sentry, LogRocket, etc.) when available.
 */

import { storageAdapter } from '../lib/storage';

interface ErrorContext {
  userId?: string;
  userEmail?: string;
  page?: string;
  component?: string;
  action?: string;
  metadata?: Record<string, any>;
}

interface PerformanceMetric {
  name: string;
  duration: number;
  timestamp: number;
  metadata?: Record<string, any>;
}

/**
 * Log error to production monitoring service
 */
export function logError(
  error: Error | string,
  context?: ErrorContext
): void {
  const errorObj = typeof error === 'string' ? new Error(error) : error;
  
  // Log to console in development
  if (import.meta.env.MODE === 'development') {
    console.error('🚨 Production Error:', errorObj, context);
  }

  // In production, send to error tracking service
  // Example: Sentry.captureException(errorObj, { extra: context });
  if (import.meta.env.PROD) {
    // TODO: Integrate with Sentry, LogRocket, or similar
    // Sentry.captureException(errorObj, { extra: context });
  }
  
  // Store in localStorage for debugging (both dev and prod for now)
  try {
    const errorLog = {
      message: errorObj.message,
      stack: errorObj.stack,
      context,
      timestamp: new Date().toISOString(),
      url: window.location.href,
      userAgent: navigator.userAgent,
    };
    
    const existingLogs = JSON.parse(storageAdapter.getItem('pathwise-error-logs') || '[]');
    existingLogs.push(errorLog);
    
    // Keep only last 50 errors
    const recentLogs = existingLogs.slice(-50);
    storageAdapter.setItem('pathwise-error-logs', JSON.stringify(recentLogs));
  } catch (e) {
    // Silently fail if localStorage is unavailable
  }
}

/**
 * Log performance metric
 */
export function logPerformance(metric: PerformanceMetric): void {
  if (import.meta.env.MODE === 'development') {
    console.log(`⏱️ Performance: ${metric.name} took ${metric.duration}ms`, metric.metadata);
  }

  // In production, send to analytics service
  // Example: analytics.track('performance', metric);
  if (import.meta.env.PROD) {
    // TODO: Integrate with analytics service
    // analytics.track('performance', metric);
  }
}

/**
 * Track user action for analytics
 */
export function trackAction(
  action: string,
  properties?: Record<string, any>
): void {
  if (import.meta.env.MODE === 'development') {
    console.log(`📊 Action: ${action}`, properties);
  }

  // In production, send to analytics service
  // Example: analytics.track(action, properties);
  if (import.meta.env.PROD) {
    // TODO: Integrate with analytics service
    // analytics.track(action, properties);
  }
}

/**
 * Performance timer utility
 */
export class PerformanceTimer {
  private startTime: number;
  private name: string;
  private metadata?: Record<string, any>;

  constructor(name: string, metadata?: Record<string, any>) {
    this.name = name;
    this.metadata = metadata;
    this.startTime = performance.now();
  }

  end(): number {
    const duration = performance.now() - this.startTime;
    logPerformance({
      name: this.name,
      duration,
      timestamp: Date.now(),
      metadata: this.metadata,
    });
    return duration;
  }
}

/**
 * Create a performance timer
 */
export function startTimer(name: string, metadata?: Record<string, any>): PerformanceTimer {
  return new PerformanceTimer(name, metadata);
}
