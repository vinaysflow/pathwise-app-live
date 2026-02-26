/**
 * Recommendations Service
 *
 * Supabase-backed service for recommendation tracking.
 *
 * Uses the logged-in user's JWT via getAuthHeaders() so RLS policies
 * referencing auth.uid() resolve correctly.
 */

import { getAuthHeaders } from '../../lib/getAuthHeaders';

const devLog = (...args: unknown[]) => { if (import.meta.env.DEV) console.log(...args); };

export interface RecommendationRecord {
  id: string;
  user_id: string;
  recommender_name: string;
  recommender_email: string;
  recommender_title?: string | null;
  recommender_relationship?: string | null;
  subject_taught?: string | null;
  schools: string[] | null;
  application_ids?: string[] | null;
  status: string;
  requested_date?: string | null;
  submitted_date?: string | null;
  deadline?: string | null;
  notes?: string | null;
  token?: string | null;
  created_at: string;
  updated_at: string;
}

export class RecommendationsService {
  /**
   * Get all recommendations for a user
   */
  static async getAll(userId: string): Promise<RecommendationRecord[]> {
    devLog('📋 Fetching recommendations for user:', userId);

    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const url = `${SUPABASE_URL}/rest/v1/user_recommendations?user_id=eq.${userId}&select=*&order=created_at.desc`;

    try {
      const headers = await getAuthHeaders();
      const response = await fetch(url, { headers });

      devLog('📡 Response:', response.status);

      if (!response.ok) {
        const error = await response.text();
        console.error('❌ Error:', error);
        return [];
      }

      const data = await response.json();
      devLog('✅ Got', data.length, 'recommendations');
      return data;

    } catch (err) {
      console.error('💥 Fetch failed:', err);
      return [];
    }
  }

  /**
   * Get a single recommendation by ID
   */
  static async getById(id: string): Promise<RecommendationRecord | null> {
    devLog('🔍 Fetching recommendation:', id);

    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const url = `${SUPABASE_URL}/rest/v1/user_recommendations?id=eq.${id}&select=*`;

    try {
      const headers = await getAuthHeaders();
      const response = await fetch(url, { headers });

      if (!response.ok) {
        const text = await response.text();
        console.error('❌ Error response:', text);
        return null;
      }

      const data = await response.json();
      devLog('✅ Got recommendation:', data[0] || 'not found');
      return data[0] || null;

    } catch (err) {
      console.error('❌ Failed to fetch recommendation:', err);
      return null;
    }
  }

  /**
   * Create a new recommendation
   */
  static async create(recommendation: Partial<RecommendationRecord>): Promise<RecommendationRecord> {
    devLog('➕ Creating recommendation:', recommendation);

    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

    try {
      const url = `${SUPABASE_URL}/rest/v1/user_recommendations`;

      const headers = await getAuthHeaders();
      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          user_id: recommendation.user_id,
          recommender_name: recommendation.recommender_name || '',
          recommender_email: recommendation.recommender_email || '',
          recommender_title: recommendation.recommender_title || null,
          recommender_relationship: recommendation.recommender_relationship || null,
          subject_taught: recommendation.subject_taught || null,
          schools: recommendation.schools || [],
          application_ids: recommendation.application_ids || null,
          status: recommendation.status || 'not_requested',
          requested_date: recommendation.requested_date || null,
          submitted_date: recommendation.submitted_date || null,
          deadline: recommendation.deadline || null,
          notes: recommendation.notes || null,
        })
      });

      if (!response.ok) {
        const text = await response.text();
        console.error('❌ Error response:', text);
        throw new Error(`Failed to create recommendation: ${response.status}`);
      }

      const data = await response.json();
      devLog('✅ Created recommendation:', data[0]);
      return data[0];

    } catch (err) {
      console.error('❌ Failed to create recommendation:', err);
      throw err;
    }
  }

  /**
   * Update a recommendation
   */
  static async update(id: string, updates: Partial<RecommendationRecord>): Promise<RecommendationRecord> {
    devLog('✏️ Updating recommendation:', id, updates);

    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

    try {
      const url = `${SUPABASE_URL}/rest/v1/user_recommendations?id=eq.${id}`;

      const headers = await getAuthHeaders();
      const response = await fetch(url, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          ...updates,
          updated_at: new Date().toISOString()
        })
      });

      if (!response.ok) {
        const text = await response.text();
        console.error('❌ Error response:', text);
        throw new Error(`Failed to update recommendation: ${response.status}`);
      }

      const data = await response.json();
      devLog('✅ Updated recommendation:', data[0]);
      return data[0];

    } catch (err) {
      console.error('❌ Failed to update recommendation:', err);
      throw err;
    }
  }

  /**
   * Delete a recommendation
   */
  static async delete(id: string): Promise<void> {
    devLog('🗑️ Deleting recommendation:', id);

    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

    try {
      const url = `${SUPABASE_URL}/rest/v1/user_recommendations?id=eq.${id}`;

      const headers = await getAuthHeaders();
      const response = await fetch(url, {
        method: 'DELETE',
        headers
      });

      if (!response.ok) {
        const text = await response.text();
        console.error('❌ Error response:', text);
        throw new Error(`Failed to delete recommendation: ${response.status}`);
      }

      devLog('✅ Deleted recommendation');

    } catch (err) {
      console.error('❌ Failed to delete recommendation:', err);
      throw err;
    }
  }

  /**
   * Get recommendations by status
   */
  static async getByStatus(userId: string, status: string): Promise<RecommendationRecord[]> {
    devLog('🔍 Fetching recommendations by status:', status);

    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const url = `${SUPABASE_URL}/rest/v1/user_recommendations?user_id=eq.${userId}&status=eq.${status}&select=*&order=created_at.desc`;

    try {
      const headers = await getAuthHeaders();
      const response = await fetch(url, { headers });

      if (!response.ok) {
        const error = await response.text();
        console.error('❌ Error:', error);
        return [];
      }

      const data = await response.json();
      devLog('✅ Got', data.length, 'recommendations with status:', status);
      return data;

    } catch (err) {
      console.error('💥 Fetch failed:', err);
      return [];
    }
  }
}

export default RecommendationsService;
