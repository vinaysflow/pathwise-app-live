import { supabase } from './supabase';

/**
 * Returns headers for raw fetch() calls to the Supabase REST API,
 * using the logged-in user's JWT for Authorization.
 *
 * - `apikey` stays as the anon key (Supabase requires it for routing).
 * - `Authorization` uses the user's session JWT so RLS policies
 *    referencing auth.uid() resolve correctly.
 * - Falls back to the anon key if no session exists (edge case safety).
 */
export async function getAuthHeaders(): Promise<Record<string, string>> {
  const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token || SUPABASE_KEY;

  return {
    'apikey': SUPABASE_KEY,
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
    'Prefer': 'return=representation',
  };
}
