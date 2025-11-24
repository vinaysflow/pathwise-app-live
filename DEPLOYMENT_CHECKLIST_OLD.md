# 🚀 SURGICAL DEPLOYMENT CHECKLIST

**What Changed:** Email gate fix + Federal scholarships + State filtering fix
**Risk Level:** LOW (data-only changes, backwards compatible)
**Time:** 10 minutes

---

## ✅ STEP 1: Deploy Frontend (2 min)

1. Go to: https://app.netlify.com/projects/pathwise-app-v3
2. **Drag `dist/` folder** to Netlify
3. Wait for green checkmark

**What deploys:** Email gate fix (prevents double modal)

---

## ✅ STEP 2: Production Database - Federal Scholarships (1 min)

**Run in Production Supabase SQL Editor:**

File: `scripts/import_federal_scholarships_SAFE.sql`

Adds 8 federal programs (Pell, SEOG, loans, etc.)

**Verify:**
```sql
SELECT COUNT(*) FROM scholarships WHERE scholarship_type = 'federal';
-- Should return: 8
```

---

## ✅ STEP 3: Production Database - State Filtering (2 min)

**Run in Production Supabase SQL Editor:**

File: `scripts/fix_state_scholarship_restrictions.sql`

Then fix remaining 14:
```sql
-- MN, NV, OR, UT, VA, WA, WI
-- [Get SQL from check_remaining_state_scholarships.cjs]
```

**Verify:**
```sql
SELECT COUNT(*) FROM scholarships 
WHERE scholarship_type = 'state' 
AND eligibility_criteria->'states' IS NOT NULL;
-- Should return: 47
```

---

## 🧪 TEST (5 min)

### Test 1: Email Gate ✅
- Click "Likely Aid" → modal
- Enter email
- Click "Priority" → NO modal (CRITICAL)

### Test 2: Federal Scholarships ✅
- Profile: Income $25k
- See Pell Grant ($7,395) in Likely Aid

### Test 3: State Filtering ✅
- Profile: CA student
- Only see CA scholarships
- NO Arizona/Colorado/Florida

---

## 🚨 ROLLBACK (if needed)

**Netlify:** Previous deploy → "Publish"

**Database:**
```sql
-- Remove federal (safe)
DELETE FROM scholarships WHERE scholarship_type = 'federal';

-- Revert state filters
UPDATE scholarships 
SET eligibility_criteria = eligibility_criteria - 'states'
WHERE scholarship_type = 'state';
```

---

**READY TO DEPLOY** ✅
