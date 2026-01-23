/**
 * Essay AI Service
 * 
 * Integrates with AI/ML services (OpenAI, etc.) for advanced essay analysis.
 * Provides content quality scoring, style suggestions, tone analysis, and coherence checking.
 * 
 * Production-ready with rate limiting, retry logic, cost tracking, and graceful fallback.
 */

import { logError, logPerformance, startTimer } from '../../../utils/monitoring';
import type { ExtendedEssayAnalysis } from '../core/EssayAnalyzer';

export interface AIAnalysis {
  contentQuality: number; // 0-100
  styleScore: number; // 0-100
  tone: 'formal' | 'casual' | 'conversational' | 'academic' | 'mixed';
  coherence: number; // 0-100
  personalVoice: number; // 0-100
  suggestions: string[];
  strengths: string[];
  weaknesses: string[];
}

export interface AIAnalysisOptions {
  model?: 'gpt-4' | 'gpt-3.5-turbo' | 'claude-3';
  temperature?: number;
  maxTokens?: number;
}

/**
 * Essay AI Service
 * 
 * Handles AI-powered essay analysis with production-ready error handling
 */
export class EssayAIService {
  private static readonly API_KEY_ENV = 'VITE_OPENAI_API_KEY';
  private static readonly DEFAULT_MODEL = 'gpt-3.5-turbo';
  private static readonly DEFAULT_TEMPERATURE = 0.7;
  private static readonly DEFAULT_MAX_TOKENS = 1000;
  private static readonly MAX_RETRIES = 3;
  private static readonly RETRY_DELAY = 1000; // 1 second

  // Rate limiting
  private static requestCount: number = 0;
  private static requestWindowStart: number = Date.now();
  private static readonly RATE_LIMIT = 60; // requests per minute
  private static readonly RATE_WINDOW = 60 * 1000; // 1 minute

  // Cost tracking
  private static totalCost: number = 0;
  private static requestCountTotal: number = 0;

  /**
   * Analyze essay with AI
   */
  static async analyzeWithAI(
    content: string,
    prompt: string,
    options?: AIAnalysisOptions
  ): Promise<AIAnalysis> {
    const timer = startTimer('EssayAIService.analyzeWithAI');
    
    try {
      // Input validation
      if (!content || typeof content !== 'string') {
        throw new Error('Content must be a non-empty string');
      }

      if (content.length > 10000) {
        throw new Error('Content exceeds maximum length of 10,000 characters');
      }

      // Check rate limit
      if (!this.checkRateLimit()) {
        throw new Error('Rate limit exceeded. Please try again in a minute.');
      }

      // Get API key
      const apiKey = import.meta.env[this.API_KEY_ENV];
      if (!apiKey) {
        throw new Error('OpenAI API key not configured');
      }

      // Make API call with retry logic
      const analysis = await this.callAIWithRetry(content, prompt, options, apiKey);

      // Track cost
      this.trackCost(options?.model || this.DEFAULT_MODEL, content.length);

      timer.end();
      return analysis;

    } catch (error) {
      timer.end();
      logError(error as Error, {
        component: 'EssayAIService',
        action: 'analyzeWithAI',
        metadata: {
          contentLength: content?.length || 0,
          hasPrompt: !!prompt
        }
      });
      
      // Return safe default instead of throwing
      return this.getDefaultAnalysis();
    }
  }

  /**
   * Call AI API with retry logic
   */
  private static async callAIWithRetry(
    content: string,
    prompt: string,
    options: AIAnalysisOptions | undefined,
    apiKey: string
  ): Promise<AIAnalysis> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.MAX_RETRIES; attempt++) {
      try {
        return await this.callOpenAI(content, prompt, options, apiKey);
      } catch (error) {
        lastError = error as Error;
        
        // Don't retry on certain errors
        if (error instanceof Error) {
          if (error.message.includes('API key') || error.message.includes('401')) {
            throw error; // Don't retry auth errors
          }
          if (error.message.includes('rate limit') && attempt < this.MAX_RETRIES) {
            // Wait longer for rate limit
            await this.delay(this.RETRY_DELAY * attempt * 2);
            continue;
          }
        }

        // Wait before retry
        if (attempt < this.MAX_RETRIES) {
          await this.delay(this.RETRY_DELAY * attempt);
        }
      }
    }

    throw lastError || new Error('AI analysis failed after retries');
  }

  /**
   * Call OpenAI API
   */
  private static async callOpenAI(
    content: string,
    prompt: string,
    options: AIAnalysisOptions | undefined,
    apiKey: string
  ): Promise<AIAnalysis> {
    const model = options?.model || this.DEFAULT_MODEL;
    const temperature = options?.temperature || this.DEFAULT_TEMPERATURE;
    const maxTokens = options?.maxTokens || this.DEFAULT_MAX_TOKENS;

    const systemPrompt = `You are an expert college essay reviewer. Analyze the essay and provide:
1. Content quality score (0-100)
2. Style score (0-100)
3. Tone assessment (formal/casual/conversational/academic/mixed)
4. Coherence score (0-100)
5. Personal voice score (0-100)
6. Specific suggestions for improvement
7. Strengths
8. Weaknesses

Respond in JSON format.`;

    const userPrompt = `Essay Prompt: ${prompt}\n\nEssay Content:\n${content}\n\nProvide your analysis in JSON format.`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature,
        max_tokens: maxTokens
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenAI API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    const analysisText = data.choices[0]?.message?.content;

    if (!analysisText) {
      throw new Error('No analysis returned from AI');
    }

    // Parse JSON response
    try {
      const parsed = JSON.parse(analysisText);
      return this.normalizeAIAnalysis(parsed);
    } catch (parseError) {
      // If JSON parsing fails, try to extract structured data from text
      return this.parseTextAnalysis(analysisText);
    }
  }

  /**
   * Normalize AI analysis to expected format
   */
  private static normalizeAIAnalysis(data: any): AIAnalysis {
    return {
      contentQuality: this.safeNumber(data.contentQuality, data.content_quality, 50),
      styleScore: this.safeNumber(data.styleScore, data.style_score, 50),
      tone: this.safeTone(data.tone),
      coherence: this.safeNumber(data.coherence, 50),
      personalVoice: this.safeNumber(data.personalVoice, data.personal_voice, 50),
      suggestions: Array.isArray(data.suggestions) ? data.suggestions : [],
      strengths: Array.isArray(data.strengths) ? data.strengths : [],
      weaknesses: Array.isArray(data.weaknesses) ? data.weaknesses : []
    };
  }

  /**
   * Parse text analysis (fallback when JSON parsing fails)
   */
  private static parseTextAnalysis(text: string): AIAnalysis {
    // Simple text parsing fallback
    return {
      contentQuality: 50,
      styleScore: 50,
      tone: 'mixed',
      coherence: 50,
      personalVoice: 50,
      suggestions: [text.substring(0, 200)],
      strengths: [],
      weaknesses: []
    };
  }

  /**
   * Check rate limit
   */
  private static checkRateLimit(): boolean {
    const now = Date.now();
    
    // Reset window if expired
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
   * Track API cost
   */
  private static trackCost(model: string, contentLength: number): void {
    this.requestCountTotal++;
    
    // Rough cost estimation (varies by model)
    const costPer1kTokens = model.includes('gpt-4') ? 0.03 : 0.002;
    const estimatedTokens = Math.ceil(contentLength / 4); // Rough estimate: 4 chars per token
    const cost = (estimatedTokens / 1000) * costPer1kTokens;
    
    this.totalCost += cost;
  }

  /**
   * Get cost statistics
   */
  static getCostStats(): { totalCost: number; requestCount: number; averageCost: number } {
    return {
      totalCost: this.totalCost,
      requestCount: this.requestCountTotal,
      averageCost: this.requestCountTotal > 0 ? this.totalCost / this.requestCountTotal : 0
    };
  }

  /**
   * Get default analysis for error cases
   */
  private static getDefaultAnalysis(): AIAnalysis {
    return {
      contentQuality: 50,
      styleScore: 50,
      tone: 'mixed',
      coherence: 50,
      personalVoice: 50,
      suggestions: ['AI analysis unavailable. Using rule-based analysis instead.'],
      strengths: [],
      weaknesses: []
    };
  }

  // Helper methods
  private static safeNumber(value: any, fallback: any = null, defaultVal: number = 50): number {
    const num = value ?? fallback;
    if (typeof num === 'number' && !isNaN(num)) {
      return Math.max(0, Math.min(100, num));
    }
    return defaultVal;
  }

  private static safeTone(value: any): 'formal' | 'casual' | 'conversational' | 'academic' | 'mixed' {
    const validTones = ['formal', 'casual', 'conversational', 'academic', 'mixed'];
    if (typeof value === 'string' && validTones.includes(value.toLowerCase())) {
      return value.toLowerCase() as any;
    }
    return 'mixed';
  }

  private static delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
