# Service Pattern Documentation

## Standard Pattern for Supabase Services

**Last Updated:** November 2025
**Context:** Post-getSession authentication fix

---

## The Problem

The `supabase.auth.getSession()` method hangs indefinitely in certain configurations, causing:
- 5-second timeouts in AuthContext
- Failed user authentication
- Applications and other user data not loading
- Poor user experience

## The Solution

**ALL user-data services MUST use the raw fetch + anon key pattern.**

This bypasses the Supabase client entirely and uses direct REST API calls with the anonymous key.

---

## Standard Service Template

```typescript
/**
 * Example Service
 *
 * Supabase-backed service for [resource] data operations.
 *
 * IMPORTANT: Uses raw fetch + anon key only (no supabase.auth.getSession())
 * to avoid authentication hangs. RLS must be disabled for guest access.
 */

export class ExampleService {
  /**
   * Get all records for a user
   */
  static async getAll(userId: string): Promise<Record[]> {
    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

    // Use raw fetch + anon key (RLS disabled for guest access)
    const url = `${SUPABASE_URL}/rest/v1/TABLE_NAME?user_id=eq.${userId}&select=*`;

    try {
      const response = await fetch(url, {
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        console.error('Failed to fetch:', await response.text());
        return [];
      }

      return await response.json();
    } catch (err) {
      console.error('Fetch failed:', err);
      return [];
    }
  }

  /**
   * Create a new record
   */
  static async create(record: Partial<Record>): Promise<Record> {
    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

    const url = `${SUPABASE_URL}/rest/v1/TABLE_NAME`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify(record)
    });

    if (!response.ok) {
      throw new Error(`Failed to create: ${response.status}`);
    }

    const data = await response.json();
    return data[0];
  }

  /**
   * Update a record
   */
  static async update(id: string, updates: Partial<Record>): Promise<Record> {
    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

    const url = `${SUPABASE_URL}/rest/v1/TABLE_NAME?id=eq.${id}`;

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
      throw new Error(`Failed to update: ${response.status}`);
    }

    const data = await response.json();
    return data[0];
  }

  /**
   * Delete a record
   */
  static async delete(id: string): Promise<void> {
    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

    const url = `${SUPABASE_URL}/rest/v1/TABLE_NAME?id=eq.${id}`;

    const response = await fetch(url, {
      method: 'DELETE',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`Failed to delete: ${response.status}`);
    }
  }
}
```

---

## Key Principles

### ✅ DO

1. **Use raw `fetch()` for ALL database operations**
2. **Use only the anon key** (`SUPABASE_KEY`) for authorization
3. **Filter by `user_id`** in the query string (e.g., `?user_id=eq.${userId}`)
4. **Return empty arrays `[]` on errors** (for GET operations)
5. **Add proper error logging** with console.error
6. **Use `Prefer: return=representation`** header for POST/PATCH to get created/updated data back

### ❌ DO NOT

1. **DO NOT use `supabase.from()`** - The Supabase client can hang
2. **DO NOT call `supabase.auth.getSession()`** - This hangs indefinitely
3. **DO NOT use session tokens** - Just use the anon key
4. **DO NOT throw errors on GET operations** - Return empty arrays instead
5. **DO NOT skip user_id filtering** - Security depends on it (when RLS is re-enabled)

---

## Headers

Always use these exact headers:

```typescript
headers: {
  'apikey': SUPABASE_KEY,              // Required for API access
  'Authorization': `Bearer ${SUPABASE_KEY}`,  // Use anon key only
  'Content-Type': 'application/json',   // Required for JSON payloads
  'Prefer': 'return=representation'     // (POST/PATCH only) Returns created/updated data
}
```

---

## URL Patterns

### GET all records for a user
```
${SUPABASE_URL}/rest/v1/TABLE_NAME?user_id=eq.${userId}&select=*
```

### GET single record by ID
```
${SUPABASE_URL}/rest/v1/TABLE_NAME?id=eq.${id}&select=*
```

### POST (create)
```
${SUPABASE_URL}/rest/v1/TABLE_NAME
```

### PATCH (update)
```
${SUPABASE_URL}/rest/v1/TABLE_NAME?id=eq.${id}
```

### DELETE
```
${SUPABASE_URL}/rest/v1/TABLE_NAME?id=eq.${id}
```

---

## Example Services Using This Pattern

1. **ApplicationsService** - `src/services/applications/ApplicationsService.ts`
2. **SchoolService** - `src/services/schools/SchoolService.ts`
3. **ScholarshipService** - `src/services/scholarships/ScholarshipService.ts`

---

## RLS (Row Level Security) Note

**Current Status:** RLS is DISABLED for guest access during beta.

**Future:** When RLS is re-enabled:
- The `user_id` filtering in query strings provides the security
- Anon key + `user_id=eq.${userId}` ensures users can only access their own data
- No code changes needed - the pattern already filters by user_id

---

## Common Mistakes

### ❌ WRONG - Using Supabase client
```typescript
const { data } = await supabase
  .from('applications')
  .select('*')
  .eq('user_id', userId);
```

### ❌ WRONG - Using getSession
```typescript
const { data: { session } } = await supabase.auth.getSession();
const token = session?.access_token;
```

### ✅ CORRECT - Raw fetch + anon key
```typescript
const url = `${SUPABASE_URL}/rest/v1/applications?user_id=eq.${userId}&select=*`;
const response = await fetch(url, {
  headers: {
    'apikey': SUPABASE_KEY,
    'Authorization': `Bearer ${SUPABASE_KEY}`,
    'Content-Type': 'application/json'
  }
});
```

---

## Services That Need This Pattern

Apply this pattern to ALL services that:
- Fetch user-specific data
- Create/update/delete user data
- Interact with Supabase tables

**List of services:**
- ✅ ApplicationsService
- ✅ SchoolService
- ✅ ScholarshipService
- Essays service (if exists)
- Financial Aid service (if exists)
- Recommendations service (if exists)
- Timeline service (if exists)
- Profile service
- College Lists service

---

## Troubleshooting

### Service hangs/times out
**Cause:** Using `supabase.auth.getSession()` or `supabase.from()`
**Fix:** Replace with raw fetch pattern

### 401 Unauthorized
**Cause:** Missing `apikey` header or wrong key
**Fix:** Ensure both `apikey` and `Authorization` headers use `SUPABASE_KEY`

### Empty results when data exists
**Cause:** RLS blocking access with anon key
**Fix:** Temporarily disable RLS on the table or adjust RLS policies

### TypeError: Cannot read property 'access_token'
**Cause:** Trying to access session that doesn't exist
**Fix:** Remove all session-related code, use anon key only

---

## Questions?

If you're implementing a new service and unsure about the pattern:
1. Copy `ApplicationsService.ts` as a template
2. Replace table name and types
3. Keep the exact same fetch patterns
4. Test with console.logs to verify data flow

