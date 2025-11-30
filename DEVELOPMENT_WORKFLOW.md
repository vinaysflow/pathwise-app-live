# Development Workflow - Preventing Data Pollution

## The Problem

During development, test data gets saved to production Supabase:
- Adding schools to applications → Saved forever in `user_applications`
- Creating test profiles → Persists in database
- Testing matching → Leaves garbage data behind

This causes:
- Stanford showing as "already in applications" weeks later
- Slow queries (1000s of test records)
- Confusion about what's real vs test data

---

## Solutions

### Option 1: Use Guest Mode for Testing

**Fastest solution - Already implemented!**

```javascript
// In browser console, force guest mode:
localStorage.removeItem('sb-access-token');
localStorage.removeItem('sb-refresh-token');
location.reload();
```

**Benefits:**
- ✅ All data stored in localStorage only
- ✅ Cleared when you clear browser cache
- ✅ No database pollution
- ✅ Fast iteration

**When to use:**
- Testing matching algorithm
- UI/UX work
- Quick feature demos

---

### Option 2: Separate Dev Database

**Best for team development**

1. **Create dev Supabase project:**
   ```bash
   # In Supabase dashboard:
   # Create new project: pathwiz-dev
   ```

2. **Add `.env.local`:**
   ```bash
   # .env.local (gitignored)
   VITE_SUPABASE_URL=https://pathwiz-dev.supabase.co
   VITE_SUPABASE_ANON_KEY=dev-anon-key
   ```

3. **Vite automatically loads `.env.local` over `.env`**

**Benefits:**
- ✅ Complete separation
- ✅ Safe to break things
- ✅ Can reset anytime

---

### Option 3: Periodic Cleanup

**Run cleanup script weekly:**

```bash
# Delete applications older than 7 days
node scripts/cleanup_test_data.cjs

# Or manually clear everything:
node -e "
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();
const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);
(async () => {
  await supabase.from('user_applications').delete().neq('id', '');
  console.log('✅ All applications deleted');
  process.exit(0);
})();
"
```

---

### Option 4: Add TTL to Test Data

**Future improvement:**

Add a `test_data` flag and auto-delete:

```sql
-- Migration: Add test_data flag
ALTER TABLE user_applications
ADD COLUMN test_data BOOLEAN DEFAULT FALSE;

-- Cron job to delete test data older than 1 day
CREATE EXTENSION IF NOT EXISTS pg_cron;

SELECT cron.schedule(
  'cleanup-test-data',
  '0 2 * * *', -- 2am daily
  $$
  DELETE FROM user_applications
  WHERE test_data = TRUE
  AND created_at < NOW() - INTERVAL '1 day'
  $$
);
```

---

## Recommended Workflow

### For Daily Development:

```bash
# 1. Use guest mode (no database)
# In browser console:
localStorage.clear();
location.reload();

# 2. Test your features
# (All data stored in localStorage only)

# 3. When done, clear again
localStorage.clear();
```

### For Database Testing:

```bash
# 1. Create dev project in Supabase
# 2. Use .env.local with dev credentials
# 3. Break things safely
# 4. Reset dev database when needed:
supabase db reset
```

### Before Investor Demo:

```bash
# 1. Clean up production database
node scripts/cleanup_test_data.cjs

# 2. Verify no test data remains
node -e "
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();
const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);
(async () => {
  const { count } = await supabase.from('user_applications').select('*', { count: 'exact', head: true });
  console.log('Applications in database:', count);
  process.exit(0);
})();
"

# 3. Test with fresh guest session
```

---

## Why This Happened

1. **No environment separation** - Dev, test, prod all use same DB
2. **No automatic cleanup** - Data persists forever
3. **No dev mode** - All actions immediately write to production
4. **No user awareness** - Unclear when in guest vs authenticated mode

This is **NORMAL** in early-stage development. Now you know to separate environments!
