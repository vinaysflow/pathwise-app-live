/**
 * Supabase Edge Function: delete-account
 *
 * Permanently deletes ALL user data from Supabase tables and removes
 * the auth identity. Required for Apple Guideline 5.1.1 and Google
 * Play Account Deletion Policy.
 *
 * - Verifies the caller's JWT
 * - Deletes from all 27 user-owned tables (FK-ordered)
 * - Deletes the users profile row
 * - Deletes the auth.users record via admin API
 *
 * Deploy: supabase functions deploy delete-account
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req: Request) => {
  // Only allow POST
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  // CORS headers for browser-based calls
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, content-type',
    'Content-Type': 'application/json',
  };

  // Handle preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  // Verify the user's JWT from the Authorization header
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return new Response(
      JSON.stringify({ error: 'Missing authorization header' }),
      { status: 401, headers: corsHeaders }
    );
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  // Create a client with the user's JWT to verify their identity
  const userClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const {
    data: { user },
    error: authError,
  } = await userClient.auth.getUser();

  if (authError || !user) {
    return new Response(
      JSON.stringify({ error: 'Invalid or expired token' }),
      { status: 401, headers: corsHeaders }
    );
  }

  const userId = user.id;

  // Create admin client with service role for deletion
  const adminClient = createClient(supabaseUrl, serviceRoleKey);

  // Delete from ALL 27 user-owned tables (verified by grepping .from() across entire src/)
  // Order: children before parents to respect foreign key constraints
  const tables = [
    // --- Child / junction tables first ---
    'list_schools', // FK -> college_lists, schools
    'list_preferences', // FK -> college_lists
    'school_comparisons', // FK -> schools
    'school_impressions', // session-based user data
    'recommendation_requirements', // FK -> recommendations
    'recommendation_templates', // FK -> recommenders
    // --- Core feature tables ---
    'user_applications',
    'essays',
    'recommendations',
    'recommenders',
    'college_lists', // parent of list_schools (CASCADE exists, but deleted after children)
    'financial_profiles',
    'financial_aid_packages',
    'financial_documents',
    'financial_deadlines',
    'user_settings',
    'activity_log',
    'user_activities', // user activity tracking
    'user_goals', // goal tracking
    'visa_tracking', // visa tracking
    'notifications',
    'notification_schedule', // scheduled notifications
    'notification_preferences', // notification settings
    'data_exports',
    'data_imports',
    'program_earnings_cache',
    'beta_signups', // beta signup records
  ];

  // Delete each table, logging failures but continuing
  // (best-effort for tables that may not exist in all environments)
  const errors: Array<{ table: string; error: string }> = [];

  for (const table of tables) {
    const { error } = await adminClient
      .from(table)
      .delete()
      .eq('user_id', userId);

    if (error && !error.message.includes('does not exist')) {
      errors.push({ table, error: error.message });
    }
  }

  // Delete the users profile row (uses 'id' not 'user_id')
  const { error: usersError } = await adminClient
    .from('users')
    .delete()
    .eq('id', userId);

  if (usersError) {
    errors.push({ table: 'users', error: usersError.message });
  }

  // Delete the auth user (requires service_role key)
  const { error: deleteAuthError } = await adminClient.auth.admin.deleteUser(
    userId
  );

  if (deleteAuthError) {
    return new Response(
      JSON.stringify({
        error: 'Failed to delete auth user',
        detail: deleteAuthError.message,
        tableErrors: errors,
      }),
      { status: 500, headers: corsHeaders }
    );
  }

  return new Response(
    JSON.stringify({
      success: true,
      message: 'Account and all data permanently deleted',
      tableErrors: errors.length > 0 ? errors : undefined,
    }),
    { status: 200, headers: corsHeaders }
  );
});
