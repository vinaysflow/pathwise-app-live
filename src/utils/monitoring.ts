/**
 * Production Monitoring Utility
 * 
 * Centralized error logging and performance tracking for production monitoring.
 * Integrates with external services (Sentry, LogRocket, etc.) when available.
 */

import { storageAdapter } from '../lib/storage';
import { Analytics } from '../services/analytics';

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

  Analytics.track('Error', { message: errorObj.message, ...context });
  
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

  Analytics.track('performance', {
    metric_name: metric.name,
    duration: metric.duration,
    ...metric.metadata,
  });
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

  Analytics.track(action, properties);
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
