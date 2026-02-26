/**
 * Counselor Service
 *
 * Client for the Vidya Counselor API — provides AI-powered counseling.
 * Follows the same patterns as VidyaService (essay coaching):
 * - Rate limiting (client-side)
 * - Retry logic with exponential backoff
 * - Graceful fallback on failure
 * - Session management
 *
 * The counselor service uses the same Vidya API but with:
 *   subject: 'COUNSELING'
 *   variant: 'COLLEGE_US'
 *   clientContext: assembled by ContextAssemblerService
 *
 * Configuration:
 *   VITE_VIDYA_API_URL - Vidya API base URL (default: http://localhost:4000)
 *   VITE_VIDYA_API_KEY - API key obtained from Vidya admin
 */

import { logError, logPerformance, startTimer } from '../../utils/monitoring';
import { ContextAssemblerService } from './ContextAssemblerService';
import type {
  CounselorSessionStartResponse,
  CounselorSendMessageResponse,
  CounselorMessageMetadata,
} from './contracts/CounselorContract';

// ============================================
// TYPES
// ============================================

/** A message in a counselor session */
export interface CounselorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  metadata?: CounselorMessageMetadata;
  timestamp: string;
}

/** Active counselor session info */
export interface CounselorSession {
  id: string;
  subject: string;
  language: string;
}

/** Consolidated counselor result for the UI */
export interface CounselorResult {
  /** The counselor's response */
  response: string;
  /** The question type from the engine */
  questionType: string;
  /** Counselor's assessment of the student's intent */
  intent: string;
  /** Urgency level */
  urgency: string;
  /** Suggested area to focus on */
  suggestedFocus: string;
  /** Raw metadata for debugging */
  metadata: CounselorMessageMetadata;
}

// ============================================
// SERVICE
// ============================================

export class CounselorService {
  // Configuration (shared with VidyaService)
  private static readonly API_URL_ENV = 'VITE_VIDYA_API_URL';
  private static readonly API_KEY_ENV = 'VITE_VIDYA_API_KEY';
  private static readonly DEFAULT_API_URL = 'http://localhost:4000';
  private static readonly MAX_RETRIES = 3;
  private static readonly RETRY_DELAY = 1000;

  // Rate limiting
  private static requestCount: number = 0;
  private static requestWindowStart: number = Date.now();
  private static readonly RATE_LIMIT = 20;
  private static readonly RATE_WINDOW = 60 * 1000;

  // Session management — maps user IDs to Vidya session IDs
  private static activeSessions: Map<string, string> = new Map();

  // ============================================
  // PUBLIC API
  // ============================================

  /**
   * Check if the counselor service is available.
   */
  static isConfigured(): boolean {
    // In development, Vidya API accepts unauthenticated requests
    if (import.meta.env.DEV) return true;
    const apiKey = import.meta.env[this.API_KEY_ENV];
    return !!apiKey && apiKey.length > 0;
  }

  /**
   * Start a counselor conversation.
   *
   * Assembles the full student context from Supabase, then starts
   * a COUNSELING session with Vidya. The initial message is the
   * student's first question or greeting.
   *
   * @param userId - The authenticated user's ID
   * @param initialMessage - The student's opening message
   * @returns CounselorResult with the AI's first response
   */
  static async startSession(
    userId: string,
    initialMessage: string
  ): Promise<{ session: CounselorSession; result: CounselorResult }> {
    const timer = startTimer('CounselorService.startSession');

    try {
      if (!this.checkRateLimit()) {
        return {
          session: { id: '', subject: 'COUNSELING', language: 'EN' },
          result: this.getDefaultResult("You're sending messages quickly! Please wait a moment."),
        };
      }

      // Assemble the full student context
      const clientContext = await ContextAssemblerService.assembleContext(userId);

      // Start session with Vidya
      const response = await this.startSessionWithRetry(
        initialMessage,
        clientContext,
        userId
      );

      // Store session for subsequent messages
      this.activeSessions.set(userId, response.session.id);

      // Extract AI response
      const aiMessage = response.messages.find(m => m.role === 'assistant');
      timer.end();

      if (aiMessage) {
        return {
          session: response.session,
          result: this.toCounselorResult(aiMessage),
        };
      }

      return {
        session: response.session,
        result: this.getDefaultResult("I'm here to help! What would you like to explore today?"),
      };
    } catch (error) {
      timer.end();
      logError(error as Error, {
        component: 'CounselorService',
        action: 'startSession',
        metadata: { userId },
      });
      return {
        session: { id: '', subject: 'COUNSELING', language: 'EN' },
        result: this.getDefaultResult(
          "I'm having trouble connecting right now. Please try again in a moment."
        ),
      };
    }
  }

  /**
   * Send a follow-up message in an active counselor session.
   *
   * @param userId - The authenticated user's ID (used to look up session)
   * @param message - The student's message
   */
  static async sendMessage(
    userId: string,
    message: string
  ): Promise<CounselorResult> {
    const timer = startTimer('CounselorService.sendMessage');

    try {
      if (!this.checkRateLimit()) {
        return this.getDefaultResult("Please wait a moment before sending another message.");
      }

      const sessionId = this.activeSessions.get(userId);
      if (!sessionId) {
        // No active session — start a new one
        const { result } = await this.startSession(userId, message);
        return result;
      }

      const response = await this.sendMessageWithRetry(sessionId, message);
      timer.end();
      return this.toCounselorResult(response.message);
    } catch (error) {
      timer.end();

      // If session not found, clear and retry with new session
      if ((error as any).status === 404) {
        this.activeSessions.delete(userId);
        const { result } = await this.startSession(userId, message);
        return result;
      }

      logError(error as Error, {
        component: 'CounselorService',
        action: 'sendMessage',
        metadata: { userId },
      });
      return this.getDefaultResult("I lost the thread for a moment. Could you share that again?");
    }
  }

  /**
   * End the current counselor session.
   */
  static async endSession(userId: string): Promise<void> {
    const sessionId = this.activeSessions.get(userId);
    if (!sessionId) return;

    try {
      const url = this.getApiUrl();
      await this.fetchWithAuth(`${url}/api/tutor/session/${sessionId}/end`, {
        method: 'POST',
      });
    } catch (error) {
      console.warn('Failed to end counselor session:', error);
    } finally {
      this.activeSessions.delete(userId);
    }
  }

  /**
   * Check if a user has an active counselor session.
   */
  static hasActiveSession(userId: string): boolean {
    return this.activeSessions.has(userId);
  }

  /**
   * Get the active session ID for a user.
   */
  static getActiveSessionId(userId: string): string | undefined {
    return this.activeSessions.get(userId);
  }

  /**
   * Clear all cached sessions (e.g., on logout).
   */
  static clearSessions(): void {
    this.activeSessions.clear();
  }

  // ============================================
  // PRIVATE METHODS
  // ============================================

  private static getApiUrl(): string {
    return import.meta.env[this.API_URL_ENV] || this.DEFAULT_API_URL;
  }

  private static getApiKey(): string | null {
    const key = import.meta.env[this.API_KEY_ENV];
    if (!key) {
      // In development, Vidya API allows unauthenticated requests
      if (import.meta.env.DEV) {
        return null;
      }
      throw new Error('Vidya API key not configured (VITE_VIDYA_API_KEY)');
    }
    return key;
  }

  private static async fetchWithAuth(
    url: string,
    options: RequestInit = {}
  ): Promise<Response> {
    const apiKey = this.getApiKey();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> || {}),
    };
    // Only send Authorization header if we have a key.
    // Vidya API allows unauthenticated requests in dev mode.
    if (apiKey) {
      headers['Authorization'] = `Bearer ${apiKey}`;
    }

    const response = await fetch(url, {
      ...options,
      headers,
      signal: options.signal || AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      const error = new Error(
        `Vidya Counselor API error: ${response.status} - ${(errorBody as any).error || response.statusText}`
      );
      (error as any).status = response.status;
      throw error;
    }

    return response;
  }

  private static async startSessionWithRetry(
    initialMessage: string,
    clientContext: Record<string, any>,
    userId: string
  ): Promise<CounselorSessionStartResponse> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.MAX_RETRIES; attempt++) {
      try {
        const url = this.getApiUrl();
        const response = await this.fetchWithAuth(`${url}/api/tutor/session/start`, {
          method: 'POST',
          body: JSON.stringify({
            subject: 'COUNSELING',
            language: 'EN',
            problemText: initialMessage,
            clientContext,
            clientUserId: userId,
            variant: 'COLLEGE_US',
          }),
        });

        return (await response.json()) as CounselorSessionStartResponse;
      } catch (error) {
        lastError = error as Error;

        if ((error as any).status === 401 || (error as any).status === 403) {
          throw error;
        }

        if ((error as any).status === 429) {
          await this.delay(5000);
          continue;
        }

        if (attempt < this.MAX_RETRIES) {
          await this.delay(this.RETRY_DELAY * attempt);
        }
      }
    }

    throw lastError || new Error('Failed to start counselor session after retries');
  }

  private static async sendMessageWithRetry(
    sessionId: string,
    message: string
  ): Promise<CounselorSendMessageResponse> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.MAX_RETRIES; attempt++) {
      try {
        const url = this.getApiUrl();
        const response = await this.fetchWithAuth(`${url}/api/tutor/message`, {
          method: 'POST',
          body: JSON.stringify({
            sessionId,
            message,
          }),
        });

        return (await response.json()) as CounselorSendMessageResponse;
      } catch (error) {
        lastError = error as Error;

        if ((error as any).status === 401 || (error as any).status === 403) {
          throw error;
        }

        if ((error as any).status === 404) {
          throw error; // Let caller handle session-not-found
        }

        if ((error as any).status === 429) {
          await this.delay(5000);
          continue;
        }

        if (attempt < this.MAX_RETRIES) {
          await this.delay(this.RETRY_DELAY * attempt);
        }
      }
    }

    throw lastError || new Error('Failed to send counselor message after retries');
  }

  private static toCounselorResult(message: any): CounselorResult {
    const metadata = message.metadata || {};
    return {
      response: message.content,
      questionType: metadata.questionType || 'socratic',
      intent: metadata.counselorIntent || 'unknown',
      urgency: metadata.counselorUrgency || 'medium',
      suggestedFocus: metadata.counselorSuggestedFocus || '',
      metadata,
    };
  }

  private static getDefaultResult(message: string): CounselorResult {
    return {
      response: message,
      questionType: 'clarifying',
      intent: 'unknown',
      urgency: 'low',
      suggestedFocus: '',
      metadata: {},
    };
  }

  private static checkRateLimit(): boolean {
    const now = Date.now();
    if (now - this.requestWindowStart > this.RATE_WINDOW) {
      this.requestCount = 0;
      this.requestWindowStart = now;
    }
    if (this.requestCount >= this.RATE_LIMIT) {
      return false;
    }
    this.requestCount++;
    return true;
  }

  private static delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
