/**
 * Recommendations Service
 *
 * Supabase-backed service for recommendation tracking.
 *
 * IMPORTANT: Uses raw fetch + anon key only (no supabase.auth.getSession())
 * to avoid authentication hangs. Follows ApplicationsService pattern.
 */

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
    console.log('📋 Fetching recommendations for user:', userId);

    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

    const url = `${SUPABASE_URL}/rest/v1/user_recommendations?user_id=eq.${userId}&select=*&order=created_at.desc`;

    try {
      const response = await fetch(url, {
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('📡 Response:', response.status);

      if (!response.ok) {
        const error = await response.text();
        console.error('❌ Error:', error);
        return [];
      }

      const data = await response.json();
      console.log('✅ Got', data.length, 'recommendations');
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
    console.log('🔍 Fetching recommendation:', id);

    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

    const url = `${SUPABASE_URL}/rest/v1/user_recommendations?id=eq.${id}&select=*`;

    try {
      const response = await fetch(url, {
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const text = await response.text();
        console.error('❌ Error response:', text);
        return null;
      }

      const data = await response.json();
      console.log('✅ Got recommendation:', data[0] || 'not found');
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
    console.log('➕ Creating recommendation:', recommendation);

    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

    try {
      const url = `${SUPABASE_URL}/rest/v1/user_recommendations`;

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=representation'
        },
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
      console.log('✅ Created recommendation:', data[0]);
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
    console.log('✏️ Updating recommendation:', id, updates);

    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

    try {
      const url = `${SUPABASE_URL}/rest/v1/user_recommendations?id=eq.${id}`;

      const response = await fetch(url, {
        method: 'PATCH',
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=representation'
        },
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
      console.log('✅ Updated recommendation:', data[0]);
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
    console.log('🗑️ Deleting recommendation:', id);

    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

    try {
      const url = `${SUPABASE_URL}/rest/v1/user_recommendations?id=eq.${id}`;

      const response = await fetch(url, {
        method: 'DELETE',
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const text = await response.text();
        console.error('❌ Error response:', text);
        throw new Error(`Failed to delete recommendation: ${response.status}`);
      }

      console.log('✅ Deleted recommendation');

    } catch (err) {
      console.error('❌ Failed to delete recommendation:', err);
      throw err;
    }
  }

  /**
   * Get recommendations by status
   */
  static async getByStatus(userId: string, status: string): Promise<RecommendationRecord[]> {
    console.log('🔍 Fetching recommendations by status:', status);

    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

    const url = `${SUPABASE_URL}/rest/v1/user_recommendations?user_id=eq.${userId}&status=eq.${status}&select=*&order=created_at.desc`;

    try {
      const response = await fetch(url, {
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const error = await response.text();
        console.error('❌ Error:', error);
        return [];
      }

      const data = await response.json();
      console.log('✅ Got', data.length, 'recommendations with status:', status);
      return data;

    } catch (err) {
      console.error('💥 Fetch failed:', err);
      return [];
    }
  }
}

export default RecommendationsService;
