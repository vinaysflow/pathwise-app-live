/**
 * Production-Ready Logging Service
 *
 * Environment-aware logging utility that replaces console.log/error/warn
 * with production-safe logging that can be extended with error tracking services.
 *
 * Design Principles:
 * - LEGO brick architecture: Pure functions, single responsibility
 * - Environment-aware: Debug logs disabled in production
 * - Type-safe: Full TypeScript support
 * - Extensible: Easy to integrate Sentry, LogRocket, etc.
 *
 * Usage:
 * ```typescript
 * import { logger } from '@/utils/logger';
 *
 * logger.info('User signed in', { userId: 123 });
 * logger.error('API call failed', error, { endpoint: '/api/users' });
 * logger.warn('Deprecated feature used', { feature: 'oldMethod' });
 * ```
 *
 * @packageDocumentation
 */

/**
 * Log Level Enum
 */
export enum LogLevel {
  DEBUG = 'debug',
  INFO = 'info',
  WARN = 'warn',
  ERROR = 'error',
}

/**
 * Log Entry Structure
 */
export interface LogEntry {
  level: LogLevel;
  message: string;
  timestamp: number;
  context?: Record<string, unknown>;
  error?: Error;
}

/**
 * Logger Configuration
 */
export interface LoggerConfig {
  /** Enable/disable logging */
  enabled: boolean;

  /** Minimum log level to display */
  minLevel: LogLevel;

  /** Enable console output */
  enableConsole: boolean;

  /** Custom log handler (for Sentry, LogRocket, etc.) */
  onLog?: (entry: LogEntry) => void;
}

/**
 * Get Environment Mode
 */
function getEnvironment(): 'development' | 'production' | 'test' {
  if (typeof import.meta !== 'undefined' && import.meta.env) {
    return import.meta.env.MODE as 'development' | 'production' | 'test';
  }
  return 'production'; // Safe default
}

/**
 * Default Logger Configuration
 *
 * Development: All logs enabled
 * Production: Only warnings and errors
 * Test: Disabled
 */
const defaultConfig: LoggerConfig = {
  enabled: getEnvironment() !== 'test',
  minLevel: getEnvironment() === 'production' ? LogLevel.WARN : LogLevel.DEBUG,
  enableConsole: true,
};

/**
 * Current Logger Configuration (mutable for testing)
 */
let currentConfig: LoggerConfig = { ...defaultConfig };

/**
 * Configure Logger
 *
 * @param config - Partial logger configuration to override defaults
 *
 * @example
 * ```typescript
 * // Disable all logs
 * configureLogger({ enabled: false });
 *
 * // Add Sentry handler
 * configureLogger({
 *   onLog: (entry) => {
 *     if (entry.level === LogLevel.ERROR) {
 *       Sentry.captureException(entry.error);
 *     }
 *   }
 * });
 * ```
 */
export function configureLogger(config: Partial<LoggerConfig>): void {
  currentConfig = { ...currentConfig, ...config };
}

/**
 * Reset Logger Configuration to Defaults
 */
export function resetLoggerConfig(): void {
  currentConfig = { ...defaultConfig };
}

/**
 * Get Current Logger Configuration (for testing)
 */
export function getLoggerConfig(): LoggerConfig {
  return { ...currentConfig };
}

/**
 * Check if Log Level Should Be Logged
 *
 * @param level - Log level to check
 * @returns True if level should be logged
 */
function shouldLog(level: LogLevel): boolean {
  if (!currentConfig.enabled) {
    return false;
  }

  const levels = [LogLevel.DEBUG, LogLevel.INFO, LogLevel.WARN, LogLevel.ERROR];
  const currentLevelIndex = levels.indexOf(currentConfig.minLevel);
  const requestedLevelIndex = levels.indexOf(level);

  return requestedLevelIndex >= currentLevelIndex;
}

/**
 * Format Log Entry for Console
 *
 * @param entry - Log entry to format
 * @returns Formatted log arguments
 */
function formatLogEntry(entry: LogEntry): unknown[] {
  const timestamp = new Date(entry.timestamp).toISOString();
  const prefix = `[${timestamp}] [${entry.level.toUpperCase()}]`;

  const args: unknown[] = [prefix, entry.message];

  if (entry.context && Object.keys(entry.context).length > 0) {
    args.push('\nContext:', entry.context);
  }

  if (entry.error) {
    args.push('\nError:', entry.error);
  }

  return args;
}

/**
 * Core Log Function
 *
 * @param level - Log level
 * @param message - Log message
 * @param errorOrContext - Error object or context data
 * @param context - Additional context data
 */
function log(
  level: LogLevel,
  message: string,
  errorOrContext?: Error | Record<string, unknown>,
  context?: Record<string, unknown>
): void {
  if (!shouldLog(level)) {
    return;
  }

  // Determine if first optional param is an Error
  const isError = errorOrContext instanceof Error;
  const error = isError ? errorOrContext : undefined;
  const contextData = isError ? context : errorOrContext;

  const entry: LogEntry = {
    level,
    message,
    timestamp: Date.now(),
    context: contextData,
    error,
  };

  // Console output
  if (currentConfig.enableConsole) {
    const formattedArgs = formatLogEntry(entry);

    switch (level) {
      case LogLevel.DEBUG:
      case LogLevel.INFO:
        console.log(...formattedArgs);
        break;
      case LogLevel.WARN:
        console.warn(...formattedArgs);
        break;
      case LogLevel.ERROR:
        console.error(...formattedArgs);
        break;
    }
  }

  // Custom handler (Sentry, LogRocket, etc.)
  if (currentConfig.onLog) {
    currentConfig.onLog(entry);
  }
}

/**
 * Logger Object (Public API)
 */
export const logger = {
  /**
   * Debug Log (Development only)
   *
   * @param message - Debug message
   * @param context - Optional context data
   *
   * @example
   * ```typescript
   * logger.debug('User profile loaded', { userId: 123, cached: true });
   * ```
   */
  debug(message: string, context?: Record<string, unknown>): void {
    log(LogLevel.DEBUG, message, context);
  },

  /**
   * Info Log (Development only)
   *
   * @param message - Info message
   * @param context - Optional context data
   *
   * @example
   * ```typescript
   * logger.info('School search initiated', { query: 'MIT', filters: {} });
   * ```
   */
  info(message: string, context?: Record<string, unknown>): void {
    log(LogLevel.INFO, message, context);
  },

  /**
   * Warning Log (Development + Production)
   *
   * @param message - Warning message
   * @param context - Optional context data
   *
   * @example
   * ```typescript
   * logger.warn('API rate limit approaching', { remaining: 5 });
   * ```
   */
  warn(message: string, context?: Record<string, unknown>): void {
    log(LogLevel.WARN, message, context);
  },

  /**
   * Error Log (Development + Production)
   *
   * @param message - Error message
   * @param error - Error object
   * @param context - Optional context data
   *
   * @example
   * ```typescript
   * try {
   *   await api.fetchUser();
   * } catch (error) {
   *   logger.error('Failed to fetch user', error, { userId: 123 });
   * }
   * ```
   */
  error(
    message: string,
    error: Error,
    context?: Record<string, unknown>
  ): void {
    log(LogLevel.ERROR, message, error, context);
  },
};

/**
 * Default Export
 */
export default logger;
