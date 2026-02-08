/**
 * Supabase Client Configuration
 *
 * Initializes and exports the Supabase client for database operations.
 * Component #43.5: School Database Integration
 *
 * Environment Variables Required:
 * - VITE_SUPABASE_URL: Your Supabase project URL
 * - VITE_SUPABASE_ANON_KEY: Your Supabase anon (public) key
 *
 * Get credentials from: https://supabase.com → Your Project → Settings → API
 */

import { createClient } from '@supabase/supabase-js';
import { Capacitor } from '@capacitor/core';

// Validate environment variables
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl) {
  throw new Error(
    'Missing VITE_SUPABASE_URL environment variable. ' +
    'Please add it to your .env file. See docs/SUPABASE_SETUP.md for instructions.'
  );
}

if (!supabaseAnonKey) {
  throw new Error(
    'Missing VITE_SUPABASE_ANON_KEY environment variable. ' +
    'Please add it to your .env file. See docs/SUPABASE_SETUP.md for instructions.'
  );
}

/**
 * Supabase client instance
 *
 * This client is used throughout the application for:
 * - Database queries (schools, scholarships, applications, etc.)
 * - Real-time subscriptions
 * - Authentication
 * - Storage (future)
 */
// On native, store auth tokens in Capacitor Preferences (secure, durable).
// On web, leave undefined so Supabase uses its default localStorage behavior.
const authStorage = Capacitor.isNativePlatform()
  ? (() => {
      // Lazy-load Preferences to avoid bundling on web
      const getPrefs = () => import('@capacitor/preferences').then((m) => m.Preferences);
      return {
        getItem: async (key: string) => {
          const Preferences = await getPrefs();
          const { value } = await Preferences.get({ key });
          return value;
        },
        setItem: async (key: string, value: string) => {
          const Preferences = await getPrefs();
          await Preferences.set({ key, value });
        },
        removeItem: async (key: string) => {
          const Preferences = await getPrefs();
          await Preferences.remove({ key });
        },
      };
    })()
  : undefined;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: !Capacitor.isNativePlatform(),
    flowType: 'pkce',
    ...(authStorage && { storage: authStorage }),
  }
});

// Expose to window for debugging (DEVELOPMENT ONLY)
// SECURITY: Never expose database client in production
if (typeof window !== 'undefined' && import.meta.env.MODE === 'development') {
  (window as any).supabase = supabase;
  console.log('🔧 DEV MODE: Supabase client exposed to window for debugging');
}

/**
 * Test Supabase connection
 *
 * Call this function to verify your Supabase credentials are correct
 * and the database is accessible.
 *
 * @returns Promise<boolean> - true if connection successful
 *
 * @example
 * ```typescript
 * import { testConnection } from '@/lib/supabase';
 *
 * testConnection().then(success => {
 *   if (success) {
 *     console.log('✅ Supabase connected!');
 *   } else {
 *     console.error('❌ Supabase connection failed');
 *   }
 * });
 * ```
 */
export async function testConnection(): Promise<boolean> {
  try {
    // Try to fetch a single row from schools table
    const { data, error } = await supabase
      .from('schools')
      .select('id')
      .limit(1);

    if (error) {
      console.error('Supabase connection test failed:', error.message);
      return false;
    }

    console.log('✅ Supabase connection successful!');
    if (data && data.length > 0) {
      console.log(`   Found ${data.length} school(s) in database`);
    } else {
      console.log('   ℹ️ Schools table is empty. Run scripts/loadSchoolsToSupabase.js to populate.');
    }

    return true;
  } catch (err) {
    console.error('Supabase connection test error:', err);
    return false;
  }
}

/**
 * Get database statistics
 *
 * Returns counts for all tables in the database.
 *
 * @example
 * ```typescript
 * import { getStats } from '@/lib/supabase';
 *
 * const stats = await getStats();
 * console.log(`Schools: ${stats.schools}`);
 * ```
 */
export async function getStats() {
  const tables = [
    'schools',
    'scholarships',
    'student_profiles',
    'applications',
    'scholarship_applications',
    'essays',
    'milestones',
    'activities',
  ];

  const stats: Record<string, number> = {};

  for (const table of tables) {
    try {
      const { count, error } = await supabase
        .from(table)
        .select('*', { count: 'exact', head: true });

      if (error) {
        console.error(`Error counting ${table}:`, error.message);
        stats[table] = 0;
      } else {
        stats[table] = count || 0;
      }
    } catch (err) {
      console.error(`Error counting ${table}:`, err);
      stats[table] = 0;
    }
  }

  return stats;
}

/**
 * Database Types
 *
 * These types represent the database schema.
 * Auto-generated types can be created with: npx supabase gen types typescript --project-id YOUR_PROJECT_ID
 */
export type Database = {
  public: {
    Tables: {
      schools: {
        Row: {
          id: string;
          created_at: string;
          updated_at: string;
          name: string;
          location: string | null;
          state_code: string | null;
          type: string | null;
          region: string | null;
          urban_type: string | null;
          website: string | null;
          tour: string | null;
          acceptance_rate: number | null;
          gpa_25: number | null;
          gpa_75: number | null;
          sat_25: number | null;
          sat_75: number | null;
          act_25: number | null;
          act_75: number | null;
          test_optional: boolean | null;
          yield_rate: number | null;
          tuition: number | null;
          tuition_in_state: number | null;
          tuition_out_state: number | null;
          total_cost_of_attendance: number | null;
          average_net_price: number | null;
          average_net_price_by_income: any | null;
          need_blind_admissions: boolean | null;
          merit_aid_available: boolean | null;
          ranking: number | null;
          size: string | null;
          strengths: string[] | null;
          culture: string[] | null;
          features: string[] | null;
          student_faculty_ratio: string | null;
          four_year_graduation_rate: number | null;
          six_year_graduation_rate: number | null;
          retention_rate: number | null;
          percent_live_on_campus: number | null;
          career_outcomes: any | null;
          demographics: any | null;
          data_source: string | null;
          data_completeness: number | null;
          last_updated: string | null;
        };
        Insert: Omit<
          Database['public']['Tables']['schools']['Row'],
          'id' | 'created_at' | 'updated_at'
        >;
        Update: Partial<Database['public']['Tables']['schools']['Insert']>;
      };
      // Additional table types can be added here as they are implemented
    };
  };
};

export default supabase;
