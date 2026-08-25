/**
 * Vidya Socratic Tutor Service
 * 
 * Client for the Vidya API — provides AI-powered Socratic essay coaching.
 * Replaces the rule-based CriticalReasoningService for premium users.
 * 
 * Follows the same patterns as EssayAIService:
 * - Rate limiting (client-side)
 * - Retry logic with exponential backoff
 * - Graceful fallback on failure
 * - Cost tracking (via API usage)
 * 
 * Configuration:
 *   Uses Supabase Edge Function `vidya-proxy`
 *   (no client-side Vidya API key required)
 */

import { logError, logPerformance, startTimer } from '../../../utils/monitoring';
import { VidyaProxyClient } from '../../vidyaProxy';
import { supabase } from '../../../lib/supabase';
import { ContextAssemblerService } from '../../counselor';

// ============================================
// TYPES
// ============================================

/** A message in a Vidya tutoring session */
export interface VidyaMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  language?: string;
  metadata?: VidyaMessageMetadata;
  timestamp: string;
}

/** Metadata attached to assistant messages */
export interface VidyaMessageMetadata {
  questionType?: 'socratic' | 'hint' | 'scaffolding' | 'encouragement' | 'celebration' | 'clarification';
  hintLevel?: number;
  conceptsIdentified?: string[];
  // Essay-specific
  readiness?: number;
  essayStrengths?: string[];
  essayGaps?: string[];
  essaySuggestedFocus?: string;
}

/** Active Vidya session info */
export interface VidyaSession {
  id: string;
  subject: string;
  language: string;
  status?: string;
  hintLevel?: number;
  resolved?: boolean;
}

/** Response from starting a session */
export interface VidyaStartSessionResponse {
  success: boolean;
  session: VidyaSession;
  messages: VidyaMessage[];
}

/** Response from sending a message */
export interface VidyaSendMessageResponse {
  success: boolean;
  message: VidyaMessage;
}

/** Consolidated coaching result for the UI */
export interface VidyaCoachingResult {
  /** The Socratic question/response from the AI */
  response: string;
  /** Readiness score (0-100) */
  readiness: number;
  /** Strengths identified in the essay */
  strengths: string[];
  /** Gaps/areas for improvement */
  gaps: string[];
  /** Suggested area to focus on next */
  suggestedFocus: string;
  /** The question type from the engine */
  questionType: string;
  /** Whether the session considers the essay "ready" */
  isReady: boolean;
  /** Raw metadata for debugging */
  metadata: VidyaMessageMetadata;
}

/** Error returned by the Vidya API */
export interface VidyaApiError {
  success: false;
  error: string;
  message?: string;
  retryAfter?: number;
}

/** School/prompt binding for essay-anchored coaching */
export interface EssayBinding {
  schoolId?: string;
  schoolName?: string;
  applicationId?: string;
  promptId?: string;
}

// ============================================
// SERVICE
// ============================================

export class VidyaService {
  private static readonly MAX_RETRIES = 3;
  private static readonly RETRY_DELAY = 1000;

  // Rate limiting (client-side safety net)
  private static requestCount: number = 0;
  private static requestWindowStart: number = Date.now();
  private static readonly RATE_LIMIT = 30; // Conservative client-side limit
  private static readonly RATE_WINDOW = 60 * 1000;

  // Session management — maps essay IDs to Vidya session IDs
  private static activeSessions: Map<string, string> = new Map();

  // ============================================
  // PUBLIC API
  // ============================================

  /**
   * Check if the Vidya service is configured and available.
   * Use this to determine whether to show the Vidya coaching option.
   */
  static isConfigured(): boolean {
    return true;
  }

  /**
   * Check if the Vidya API is reachable.
   */
  static async isHealthy(): Promise<boolean> {
    try {
      const data = await VidyaProxyClient.health();
      return data.status === 'ok';
    } catch {
      return false;
    }
  }

  /**
   * Get Socratic coaching for an essay.
   *
   * This is the main integration point. It handles session management
   * automatically — creating a new session if needed, or continuing
   * an existing one.
   *
   * @param essayContent - The current essay draft text
   * @param essayPrompt - The essay prompt/question
   * @param essayType - Type of essay (personal_statement, why_us, etc.)
   * @param wordLimit - Optional word limit
   * @param essayId - Unique ID for session tracking (reuses session if same ID)
   * @param binding - Optional school/prompt binding for school-anchored advice
   */
  static async getCoaching(
    essayContent: string,
    essayPrompt: string,
    essayType: string = 'personal_statement',
    wordLimit?: number,
    essayId?: string,
    binding?: EssayBinding
  ): Promise<VidyaCoachingResult> {
    const timer = startTimer('VidyaService.getCoaching');

    try {
      // Validate input
      if (!essayContent || essayContent.trim().length < 50) {
        return this.getDefaultResult(
          "I'd love to help coach you on your essay! Please share your draft — even a rough one is a great starting point. What have you written so far?"
        );
      }

      // Check rate limit
      if (!this.checkRateLimit()) {
        return this.getDefaultResult(
          "You're working fast! Let me catch up. Please wait a moment and try again."
        );
      }

      // Check for existing session
      const sessionKey = essayId || this.hashContent(essayPrompt);
      let sessionId = this.activeSessions.get(sessionKey);

      if (sessionId) {
        // Continue existing session
        const response = await this.sendMessageWithRetry(sessionId, essayContent);
        timer.end();
        return this.toCoachingResult(response.message);
      }

      // Start new session (with optional school/prompt binding)
      const startResponse = await this.startSessionWithRetry(
        essayContent,
        essayPrompt,
        essayType,
        wordLimit,
        binding
      );

      // Store session ID for reuse
      this.activeSessions.set(sessionKey, startResponse.session.id);

      // The last message is the AI response
      const aiMessage = startResponse.messages.find(m => m.role === 'assistant');
      timer.end();

      if (aiMessage) {
        return this.toCoachingResult(aiMessage);
      }

      return this.getDefaultResult(
        "I'm ready to help you think through your essay. What aspects would you like to explore?"
      );

    } catch (error) {
      timer.end();
      logError(error as Error, {
        component: 'VidyaService',
        action: 'getCoaching',
        metadata: {
          contentLength: essayContent?.length || 0,
          hasPrompt: !!essayPrompt
        }
      });

      return this.getDefaultResult(
        "I'm having trouble connecting to the coaching service right now. Try using the Think Deeper tools below while I reconnect."
      );
    }
  }

  /**
   * Send a follow-up message to an active coaching session.
   * Use this when the student responds to a Socratic question.
   */
  static async sendFollowUp(
    sessionId: string,
    message: string
  ): Promise<VidyaCoachingResult> {
    const timer = startTimer('VidyaService.sendFollowUp');

    try {
      if (!this.checkRateLimit()) {
        return this.getDefaultResult(
          "Please wait a moment before sending another message."
        );
      }

      const response = await this.sendMessageWithRetry(sessionId, message);
      timer.end();
      return this.toCoachingResult(response.message);

    } catch (error) {
      timer.end();
      logError(error as Error, {
        component: 'VidyaService',
        action: 'sendFollowUp',
        metadata: { sessionId }
      });

      return this.getDefaultResult(
        "I lost the thread for a moment. Could you share your latest thoughts again?"
      );
    }
  }

  /**
   * End a coaching session.
   */
  static async endSession(sessionId: string): Promise<void> {
    try {
      await VidyaProxyClient.endSession({ sessionId });

      // Remove from active sessions
      for (const [key, value] of this.activeSessions.entries()) {
        if (value === sessionId) {
          this.activeSessions.delete(key);
          break;
        }
      }
    } catch (error) {
      // Non-critical — log but don't throw
      console.warn('Failed to end Vidya session:', error);
    }
  }

  /**
   * Get the active session ID for an essay (if any).
   */
  static getActiveSessionId(essayId: string): string | undefined {
    return this.activeSessions.get(essayId);
  }

  /**
   * Clear all cached sessions. Useful on logout.
   */
  static clearSessions(): void {
    this.activeSessions.clear();
  }

  // ============================================
  // PRIVATE METHODS
  // ============================================

  /**
   * Start a session with retry logic
   */
  private static async startSessionWithRetry(
    essayContent: string,
    essayPrompt: string,
    essayType: string,
    wordLimit?: number,
    binding?: EssayBinding
  ): Promise<VidyaStartSessionResponse> {
    let lastError: Error | null = null;

    const payload: Record<string, unknown> = {
      subject: 'ESSAY_WRITING',
      language: 'EN',
      problemText: essayContent,
      essayType,
      essayPromptText: essayPrompt,
      wordLimit,
    };

    if (binding?.schoolId) {
      payload.schoolId = binding.schoolId;
      payload.schoolName = binding.schoolName;
      payload.applicationId = binding.applicationId;
      payload.promptId = binding.promptId;
    } else if (binding || essayPrompt) {
      if (import.meta.env.DEV) {
        console.info('[VidyaService] binding.fallback: no schoolId present, using prompt-catalog matching');
      }
    }

    try {
      const { data: session } = await supabase.auth.getSession();
      const userId = session?.session?.user?.id;
      if (userId) {
        const { profileUpdatedAt, contextFreshness } =
          await ContextAssemblerService.getProfileFreshness(userId);
        payload.profileUpdatedAt = profileUpdatedAt;
        payload.contextFreshness = contextFreshness;
      }
    } catch {
      // Non-fatal — proceed without profile freshness
    }

    for (let attempt = 1; attempt <= this.MAX_RETRIES; attempt++) {
      try {
        return await VidyaProxyClient.startSession<VidyaStartSessionResponse>(payload);
      } catch (error) {
        lastError = error as Error;

        // Don't retry auth errors
        if ((error as any).status === 401 || (error as any).status === 403) {
          throw error;
        }

        // Respect rate limit retry-after
        if ((error as any).status === 429) {
          const retryAfter = (error as any).retryAfter || 5;
          await this.delay(retryAfter * 1000);
          continue;
        }

        if (attempt < this.MAX_RETRIES) {
          await this.delay(this.RETRY_DELAY * attempt);
        }
      }
    }

    throw lastError || new Error('Failed to start Vidya session after retries');
  }

  /**
   * Send a message with retry logic
   */
  private static async sendMessageWithRetry(
    sessionId: string,
    message: string
  ): Promise<VidyaSendMessageResponse> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.MAX_RETRIES; attempt++) {
      try {
        return await VidyaProxyClient.sendMessage<VidyaSendMessageResponse>({
          sessionId,
          message,
        });
      } catch (error) {
        lastError = error as Error;

        if ((error as any).status === 401 || (error as any).status === 403) {
          throw error;
        }

        if ((error as any).status === 429) {
          const retryAfter = (error as any).retryAfter || 5;
          await this.delay(retryAfter * 1000);
          continue;
        }

        // If session not found, clear it so a new one is created
        if ((error as any).status === 404) {
          for (const [key, value] of this.activeSessions.entries()) {
            if (value === sessionId) {
              this.activeSessions.delete(key);
              break;
            }
          }
          throw error;
        }

        if (attempt < this.MAX_RETRIES) {
          await this.delay(this.RETRY_DELAY * attempt);
        }
      }
    }

    throw lastError || new Error('Failed to send message after retries');
  }

  /**
   * Convert a Vidya message to a VidyaCoachingResult for the UI
   */
  private static toCoachingResult(message: VidyaMessage): VidyaCoachingResult {
    const metadata = message.metadata || {};
    const readiness = metadata.readiness ?? 0;

    return {
      response: message.content,
      readiness,
      strengths: metadata.essayStrengths || [],
      gaps: metadata.essayGaps || [],
      suggestedFocus: metadata.essaySuggestedFocus || '',
      questionType: metadata.questionType || 'socratic',
      isReady: readiness >= 85,
      metadata
    };
  }

  /**
   * Default result for error/fallback cases
   */
  private static getDefaultResult(message: string): VidyaCoachingResult {
    return {
      response: message,
      readiness: 0,
      strengths: [],
      gaps: [],
      suggestedFocus: '',
      questionType: 'clarification',
      isReady: false,
      metadata: {}
    };
  }

  /**
   * Client-side rate limit check
   */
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

  /**
   * Simple hash for session key generation
   */
  private static hashContent(content: string): string {
    let hash = 0;
    for (let i = 0; i < content.length; i++) {
      const char = content.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash |= 0;
    }
    return `vidya_${Math.abs(hash).toString(36)}`;
  }

  private static delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
