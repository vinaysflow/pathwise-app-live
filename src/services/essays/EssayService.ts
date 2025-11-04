/**
 * Essay Service
 *
 * Supabase-backed service for essay data operations.
 *
 * IMPORTANT: Uses raw fetch + anon key only (no supabase.auth.getSession())
 * to avoid authentication hangs. Follows ApplicationsService pattern.
 */

export interface EssayRecord {
  id: string;
  user_id: string;
  application_id: string | null;
  essay_type: string | null;
  prompt: string;
  word_limit: number | null;
  content: string | null;
  word_count: number;
  character_count: number;
  status: string;
  version: number;
  feedback: any;
  reviewed_by: string[] | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

export class EssayService {
  /**
   * Get all essays for a user
   */
  static async getAll(userId: string): Promise<EssayRecord[]> {
    console.log('📝 Fetching essays for user:', userId);

    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

    const url = `${SUPABASE_URL}/rest/v1/user_essays?user_id=eq.${userId}&select=*&order=updated_at.desc`;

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
      console.log('✅ Got', data.length, 'essays');
      return data;

    } catch (err) {
      console.error('💥 Fetch failed:', err);
      return [];
    }
  }

  /**
   * Get a single essay by ID
   */
  static async getById(id: string): Promise<EssayRecord | null> {
    console.log('🔍 Fetching essay:', id);

    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

    const url = `${SUPABASE_URL}/rest/v1/user_essays?id=eq.${id}&select=*`;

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
      console.log('✅ Got essay:', data[0] || 'not found');
      return data[0] || null;

    } catch (err) {
      console.error('❌ Failed to fetch essay:', err);
      return null;
    }
  }

  /**
   * Create a new essay
   */
  static async create(essay: Partial<EssayRecord>): Promise<EssayRecord> {
    console.log('➕ Creating essay:', essay);

    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

    try {
      const url = `${SUPABASE_URL}/rest/v1/user_essays`;

      // Calculate word count if content provided
      const wordCount = essay.content
        ? essay.content.trim().split(/\s+/).filter(w => w.length > 0).length
        : 0;

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=representation'
        },
        body: JSON.stringify({
          user_id: essay.user_id,
          application_id: essay.application_id || null,
          essay_type: essay.essay_type || null,
          prompt: essay.prompt || '',
          word_limit: essay.word_limit || null,
          content: essay.content || '',
          word_count: wordCount,
          character_count: essay.content?.length || 0,
          status: essay.status || 'not_started',
          version: 1,
        })
      });

      if (!response.ok) {
        const text = await response.text();
        console.error('❌ Error response:', text);
        throw new Error(`Failed to create essay: ${response.status}`);
      }

      const data = await response.json();
      console.log('✅ Created essay:', data[0]);
      return data[0];

    } catch (err) {
      console.error('❌ Failed to create essay:', err);
      throw err;
    }
  }

  /**
   * Update an essay
   */
  static async update(id: string, updates: Partial<EssayRecord>): Promise<EssayRecord> {
    console.log('✏️ Updating essay:', id, updates);

    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

    try {
      const url = `${SUPABASE_URL}/rest/v1/user_essays?id=eq.${id}`;

      // Calculate word count if content updated
      if (updates.content !== undefined) {
        updates.word_count = updates.content
          ? updates.content.trim().split(/\s+/).filter(w => w.length > 0).length
          : 0;
        updates.character_count = updates.content?.length || 0;
      }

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
        throw new Error(`Failed to update essay: ${response.status}`);
      }

      const data = await response.json();
      console.log('✅ Updated essay:', data[0]);
      return data[0];

    } catch (err) {
      console.error('❌ Failed to update essay:', err);
      throw err;
    }
  }

  /**
   * Delete an essay
   */
  static async delete(id: string): Promise<void> {
    console.log('🗑️ Deleting essay:', id);

    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

    try {
      const url = `${SUPABASE_URL}/rest/v1/user_essays?id=eq.${id}`;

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
        throw new Error(`Failed to delete essay: ${response.status}`);
      }

      console.log('✅ Deleted essay');

    } catch (err) {
      console.error('❌ Failed to delete essay:', err);
      throw err;
    }
  }

  /**
   * Get essays for a specific application
   */
  static async getByApplication(applicationId: string): Promise<EssayRecord[]> {
    console.log('📝 Fetching essays for application:', applicationId);

    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

    const url = `${SUPABASE_URL}/rest/v1/user_essays?application_id=eq.${applicationId}&select=*&order=updated_at.desc`;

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
      console.log('✅ Got', data.length, 'essays for application');
      return data;

    } catch (err) {
      console.error('💥 Fetch failed:', err);
      return [];
    }
  }
}

export default EssayService;
