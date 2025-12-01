/**
 * Matching API Client
 *
 * Client for calling backend Edge Functions for match scoring.
 * Provides type-safe API calls with error handling and retry logic.
 */

import { supabase } from '../../lib/supabase';
import type { StudentProfile, School } from '../matching/types';

/**
 * Match score response from backend
 */
export interface MatchScoreResponse {
  totalScore: number;
  breakdown: {
    academicFit: number;
    financialFit: number;
    programFit: number;
    outcomesFit: number;
    campusFit: number;
    activityFit: number;
  };
}

/**
 * API error response
 */
export interface ApiError {
  error: string;
  details?: string;
}

/**
 * Call backend Edge Function to calculate match score
 *
 * @param student - Student profile
 * @param school - School data
 * @returns Match score with breakdown
 * @throws Error if API call fails
 */
export async function calculateMatchScoreBackend(
  student: StudentProfile,
  school: School
): Promise<MatchScoreResponse> {
  try {
    // Get current session for authentication
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      throw new Error('Not authenticated. Please sign in to use backend scoring.');
    }

    // Call Edge Function
    const { data, error } = await supabase.functions.invoke('calculate-match-score', {
      body: {
        student,
        school,
      },
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    if (error) {
      console.error('Backend scoring error:', error);
      throw new Error(`Backend scoring failed: ${error.message}`);
    }

    if (!data || typeof data.totalScore !== 'number') {
      throw new Error('Invalid response from backend scoring API');
    }

    return data as MatchScoreResponse;
  } catch (error) {
    console.error('Error calling backend matching API:', error);
    throw error;
  }
}

/**
 * Call backend Edge Function with retry logic
 *
 * Retries up to 3 times with exponential backoff on transient failures.
 *
 * @param student - Student profile
 * @param school - School data
 * @returns Match score with breakdown
 */
export async function calculateMatchScoreBackendWithRetry(
  student: StudentProfile,
  school: School,
  maxRetries: number = 3
): Promise<MatchScoreResponse> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await calculateMatchScoreBackend(student, school);
    } catch (error) {
      lastError = error as Error;

      // Don't retry on authentication errors or validation errors
      if (
        error instanceof Error &&
        (error.message.includes('Not authenticated') ||
          error.message.includes('Invalid') ||
          error.message.includes('Missing required'))
      ) {
        throw error;
      }

      // Exponential backoff: 100ms, 200ms, 400ms
      if (attempt < maxRetries - 1) {
        const delayMs = 100 * Math.pow(2, attempt);
        console.log(`Retrying backend scoring after ${delayMs}ms (attempt ${attempt + 1}/${maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, delayMs));
      }
    }
  }

  throw lastError || new Error('Failed to calculate match score after retries');
}
