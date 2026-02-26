/**
 * Scholarship Service
 *
 * Supabase-backed service for scholarship data operations.
 * Fetches 142 scholarships loaded in database.
 *
 * Uses raw fetch (same pattern as SchoolService) to avoid Supabase client hang.
 */

export class ScholarshipService {
  /**
   * Get all scholarships
   *
   * @returns Promise<any[]> - All 142 scholarships from database
   */
  static async getAll() {
    if (import.meta.env.DEV) console.log('🎓 Fetching scholarships...');

    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

    const url = `${SUPABASE_URL}/rest/v1/scholarships?select=*&order=name.asc`;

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
        console.error('❌ Failed to fetch:', response.status, error);
        return [];
      }

      const data = await response.json();
      if (import.meta.env.DEV) console.log('✅ Got', data.length, 'scholarships');
      return data;
    } catch (err) {
      console.error('💥 Exception fetching scholarships:', err);
      return [];
    }
  }

  /**
   * Search scholarships by name or category
   *
   * @param query - Search query string
   * @returns Promise<any[]> - Matching scholarships
   */
  static async search(query: string) {
    if (!query || query.trim() === '') {
      return this.getAll();
    }

    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

    const searchPattern = `%${query}%`;
    const url = `${SUPABASE_URL}/rest/v1/scholarships?select=*&or=(name.ilike.${searchPattern},description.ilike.${searchPattern})&order=name.asc`;

    try {
      const response = await fetch(url, {
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        console.error('❌ Search failed:', response.status);
        return [];
      }

      const data = await response.json();
      return data;
    } catch (err) {
      console.error('Search error:', err);
      return [];
    }
  }
}

export default ScholarshipService;
