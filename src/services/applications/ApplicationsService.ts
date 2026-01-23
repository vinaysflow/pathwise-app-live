/**
 * Applications Service
 *
 * Supabase-backed service for college applications data operations.
 * Provides CRUD operations for user_applications table.
 *
 * IMPORTANT: Uses raw fetch + anon key only (no supabase.auth.getSession())
 * to avoid authentication hangs. RLS must be disabled for guest access.
 */

/**
 * Application data from Supabase
 */
export interface ApplicationRecord {
  id: string;
  user_id: string;
  school_id: string;
  school_name?: string;
  application_type: string | null;
  status: string;
  deadline: string | null;
  submitted_date: string | null;
  decision_date: string | null;
  progress_percentage: number;
  common_app_complete: boolean;
  coalition_app_complete: boolean;
  supplemental_essays_complete: boolean;
  recommendations_complete: boolean;
  test_scores_sent: boolean;
  transcripts_sent: boolean;
  css_profile_complete: boolean;
  fafsa_complete: boolean;
  fee_paid: boolean;
  fee_waiver_applied: boolean;
  essay_prompts: any;
  required_recommendations: number;
  optional_recommendations: number;
  financial_aid_package: any;
  aid_amount_offered: number | null;
  net_cost: number | null;
  admitted: boolean | null;
  decision_plan: string | null;
  deposit_paid: boolean;
  deposit_deadline: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  // Portfolio Balance fields
  category?: string; // 'reach' | 'match' | 'safety' | 'target'
  admission_probability?: number; // 0-100
}

/**
 * Applications Service
 */
export class ApplicationsService {
  /**
   * Get all applications for a user
   *
   * @param userId - User ID to fetch applications for
   * @returns Promise<ApplicationRecord[]> - All applications for the user
   */
  static async getAll(userId: string): Promise<ApplicationRecord[]> {
    console.log('📝 Fetching applications for user:', userId);

    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

    // Use raw fetch + anon key (RLS disabled for guest access)
    const url = `${SUPABASE_URL}/rest/v1/user_applications?user_id=eq.${userId}&select=*`;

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
      console.log('✅ Got', data.length, 'applications');
      return data;

    } catch (err) {
      console.error('💥 Fetch failed:', err);
      return [];
    }
  }

  /**
   * Create a new application
   *
   * @param application - Application data to create
   * @returns Promise<ApplicationRecord> - Created application
   */
  static async create(application: Partial<ApplicationRecord> & {
    match_score_at_add?: number;
    classification_at_add?: string;
    algorithm_version?: string;
  }): Promise<ApplicationRecord> {
    console.log('➕ Creating application:', application);

    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

    try {
      const url = `${SUPABASE_URL}/rest/v1/user_applications`;

      // Ensure ML fields are included
      const applicationWithML = {
        ...application,
        algorithm_version: application.algorithm_version || 'v1.0'
      };

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=representation'
        },
        body: JSON.stringify(applicationWithML)
      });

      if (!response.ok) {
        const text = await response.text();
        console.error('❌ Error response:', text);
        throw new Error(`Failed to create application: ${response.status}`);
      }

      const data = await response.json();
      console.log('✅ Created application:', data[0]);
      return data[0];

    } catch (err) {
      console.error('❌ Failed to create application:', err);
      throw err;
    }
  }

  /**
   * Update an application
   *
   * @param id - Application ID
   * @param updates - Updates to apply
   * @returns Promise<ApplicationRecord> - Updated application
   */
  static async update(id: string, updates: Partial<ApplicationRecord>): Promise<ApplicationRecord> {
    console.log('✏️ Updating application:', id, updates);

    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

    try {
      const url = `${SUPABASE_URL}/rest/v1/user_applications?id=eq.${id}`;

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
        throw new Error(`Failed to update application: ${response.status}`);
      }

      const data = await response.json();
      console.log('✅ Updated application:', data[0]);
      return data[0];

    } catch (err) {
      console.error('❌ Failed to update application:', err);
      throw err;
    }
  }

  /**
   * Delete an application
   *
   * @param id - Application ID to delete
   * @returns Promise<void>
   */
  static async delete(id: string): Promise<void> {
    console.log('🗑️ Deleting application:', id);

    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

    try {
      const url = `${SUPABASE_URL}/rest/v1/user_applications?id=eq.${id}`;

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
        throw new Error(`Failed to delete application: ${response.status}`);
      }

      console.log('✅ Deleted application');

    } catch (err) {
      console.error('❌ Failed to delete application:', err);
      throw err;
    }
  }

  /**
   * Get a single application by ID
   *
   * @param id - Application ID
   * @returns Promise<ApplicationRecord | null> - Application or null if not found
   */
  static async getById(id: string): Promise<ApplicationRecord | null> {
    console.log('🔍 Fetching application:', id);

    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

    try {
      const url = `${SUPABASE_URL}/rest/v1/user_applications?id=eq.${id}&select=*`;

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
        throw new Error(`Failed to fetch application: ${response.status}`);
      }

      const data = await response.json();
      console.log('✅ Got application:', data[0] || 'not found');
      return data[0] || null;

    } catch (err) {
      console.error('❌ Failed to fetch application:', err);
      throw err;
    }
  }
}
