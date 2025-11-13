# SAT Data Import - Status & Next Steps

## Current Situation

### Problem Identified
MIT is scoring only 5/100 because the database has **0% SAT data coverage**. The AcademicFit scorer cannot calculate meaningful scores without SAT percentile data.

### Database Status
- **SAT Coverage**: 0/379 schools (0.0%)
- **ACT Coverage**: 285/379 schools (75.2%)
- **MIT Current Data**:
  - SAT Math: NULL
  - SAT Reading: NULL
  - ACT: 34-36 (already populated)

### Root Cause
- College Scorecard API does NOT provide SAT/ACT percentile data
- Database fields exist (`sat_25th_math`, `sat_75th_math`, `sat_25th_reading`, `sat_75th_reading`)
- SchoolService.ts was using wrong field names (NOW FIXED)
- **Main blocker**: Row Level Security (RLS) prevents updates via anon key

## Work Completed

### 1. Fixed SchoolService.ts Field Mappings ✅
**File**: `src/services/schools/SchoolService.ts`

**Lines 23-31**: Fixed SAT combined score calculation
```typescript
const sat25Combined = row.sat_25th_reading && row.sat_25th_math
  ? row.sat_25th_reading + row.sat_25th_math
  : row.sat_lower ?? row.sat_25th ?? null;
```

**Lines 58-61**: Fixed hybrid naming for V2 scorers
```typescript
sat_math_25th: row.sat_25th_math ?? null,
sat_math_75th: row.sat_75th_math ?? null,
sat_ebrw_25th: row.sat_25th_reading ?? null,
sat_ebrw_75th: row.sat_75th_reading ?? null,
```

**Lines 108-110**: Added missing earnings fields
```typescript
median_earnings_6_yrs: row.median_earnings_6_yrs ?? null,
median_earnings_8_yrs: row.median_earnings_8_yrs ?? null,
median_earnings_10_yrs: row.median_earnings_10_yrs ?? null,
```

### 2. Created Data Import Tools ✅

**Created Files:**
- `SAT_DATA_IMPORT_GUIDE.md` - Comprehensive import guide
- `scripts/importIPEDSData.cjs` - IPEDS CSV importer
- `scripts/scrapeCDSData.cjs` - Common Data Set web scraper (alphabetical)
- `scripts/scrapeCDSData_Priority.cjs` - CDS scraper (by selectivity)
- `scripts/updateMITScores.cjs` - Manual MIT score updater
- `scripts/check_existing_sat_data.cjs` - Data verification tool

### 3. Found MIT's Actual Test Scores ✅

**Source**: MIT Common Data Set 2024-25
**Data Found**:
- SAT Math: 780-800 (25th-75th percentile)
- SAT Reading/EBRW: 730-780 (25th-75th percentile)
- ACT Composite: 34-36 (25th-75th percentile)

## Current Blocker: Database Permissions

### Issue
The `schools` table has Row Level Security (RLS) that prevents the anon API key from running UPDATE queries. The `updateMITScores.cjs` script confirms MIT exists in the database but cannot update the SAT fields.

**Evidence**:
```
🔄 Updating SAT/ACT scores...
❌ Update returned no data (but may have succeeded)

🔍 Verifying update...
{
  "name": "Massachusetts Institute of Technology",
  "sat_25th_math": null,  ← Still NULL after update
  "sat_75th_math": null,  ← Still NULL after update
  "sat_25th_reading": null,  ← Still NULL after update
  "sat_75th_reading": null,  ← Still NULL after update
  "act_25th": 34,  ← Already had data
  "act_75th": 36   ← Already had data
}
```

## Next Steps (In Order)

### Option A: Fix RLS Policy (Recommended)

1. **Access Supabase Dashboard**: https://supabase.com/dashboard
2. **Navigate to**: Project → Database → RLS Policies
3. **Find schools table policy**
4. **Update policy** to allow UPDATE operations for authenticated users/scripts
5. **Alternative**: Use Service Role Key instead of Anon Key in scripts

**Once RLS is fixed**, run:
```bash
node scripts/updateMITScores.cjs
```

This will immediately populate MIT's SAT scores and allow testing.

### Option B: Manual Data Entry via Supabase Dashboard

1. Open Supabase Dashboard → Table Editor → schools
2. Find MIT (college_scorecard_id = '166683')
3. Edit row manually:
   - `sat_25th_math` = 780
   - `sat_75th_math` = 800
   - `sat_25th_reading` = 730
   - `sat_75th_reading` = 780
4. Save changes

### Option C: Bulk Import via IPEDS (For All Schools)

This is the best long-term solution for populating ALL 379 schools:

1. **Download IPEDS Data**:
   - Visit: https://nces.ed.gov/ipeds/use-the-data
   - Click "Complete Data Files"
   - Select year: **2023**
   - Download: **"Admissions and Test Scores" (ADM2023.zip)**
   - Extract `adm2023.csv` to project root

2. **Fix RLS** (see Option A above)

3. **Run IPEDS Importer**:
   ```bash
   node scripts/importIPEDSData.cjs adm2023.csv
   ```

**Expected Results**:
- ~90% of schools will get SAT/ACT data
- Takes 5-10 minutes
- Automatic validation (scores must be within valid ranges)

4. **Optional - Fill Gaps with CDS Scraper**:
   ```bash
   node scripts/scrapeCDSData_Priority.cjs
   ```
   - Processes top 50 most selective schools
   - Takes 2-4 hours (rate-limited)
   - Tries multiple URL patterns per school

### Option D: Use Service Role Key

Update all scripts to use the service role key instead of anon key:

1. Find service role key in Supabase Dashboard → Settings → API
2. Replace this line in scripts:
   ```javascript
   const supabase = createClient(
     'https://eqejrzlsftwocbbvmqwr.supabase.co',
     'ANON_KEY_HERE'  // Replace with SERVICE_ROLE_KEY
   );
   ```
3. Run scripts normally

⚠️ **Warning**: Service role key bypasses all RLS. Use only in trusted scripts.

## Verification Steps

After successfully updating MIT's data:

### 1. Verify Data Import
```bash
node scripts/check_existing_sat_data.cjs
```

**Expected output:**
```
📚 Massachusetts Institute of Technology
  SAT Math 25th:       780  ← Should have value
  SAT Math 75th:       800  ← Should have value
  SAT Reading 25th:    730  ← Should have value
  SAT Reading 75th:    780  ← Should have value
```

### 2. Rerun MIT Scoring Test
```bash
npm test -- -t "MIT" --no-coverage
```

**Expected improvement:**
- **Before**: MIT scores ~5/100 (OutcomesFit only)
- **After**: MIT scores 40+ (AcademicFit now works with SAT data)

### 3. Check Full E2E Tests
```bash
npm test -- src/tests/e2e/COMPLETE_BLACK_BOX.test.ts --no-coverage
```

Should pass all tests with proper scoring for STEM students.

## Technical Details

### Database Schema
```sql
-- Fields that need to be populated:
sat_25th_math INTEGER       -- 200-800
sat_75th_math INTEGER       -- 200-800
sat_25th_reading INTEGER    -- 200-800 (EBRW)
sat_75th_reading INTEGER    -- 200-800 (EBRW)
act_25th INTEGER           -- 1-36
act_75th INTEGER           -- 1-36
```

### IPEDS Field Mappings
```
IPEDS CSV     →  Database
────────────────────────────
UNITID        →  college_scorecard_id
SATMT25       →  sat_25th_math
SATMT75       →  sat_75th_math
SATVR25       →  sat_25th_reading
SATVR75       →  sat_75th_reading
ACTCM25       →  act_25th
ACTCM75       →  act_75th
```

### RLS Policy Needed
```sql
-- Example policy to allow updates (adjust based on your auth setup)
CREATE POLICY "Allow authenticated users to update schools"
ON schools
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- OR for service role only:
CREATE POLICY "Allow service role to update schools"
ON schools
FOR UPDATE
TO service_role
USING (true)
WITH CHECK (true);
```

## Files Modified

1. `src/services/schools/SchoolService.ts` - Fixed field name mappings
2. `scripts/fetchCompleteSchoolData.cjs` - Updated field names (not used currently)

## Files Created

1. `SAT_DATA_IMPORT_GUIDE.md` - Import documentation
2. `scripts/importIPEDSData.cjs` - IPEDS importer
3. `scripts/scrapeCDSData.cjs` - CDS scraper (alphabetical)
4. `scripts/scrapeCDSData_Priority.cjs` - CDS scraper (by selectivity)
5. `scripts/updateMITScores.cjs` - MIT manual updater
6. `scripts/check_existing_sat_data.cjs` - Data verification
7. `SAT_DATA_STATUS_AND_NEXT_STEPS.md` - This document

## Success Criteria

- ✅ SchoolService.ts field mappings fixed
- ✅ Data import scripts created
- ✅ MIT's actual scores found
- ⏳ **RLS policy updated** (USER ACTION REQUIRED)
- ⏳ MIT scores populated in database
- ⏳ MIT scoring test passes with 40+ points
- ⏳ IPEDS data imported for all schools

## Summary

The scoring system is now **ready to receive SAT data**. All code fixes are complete. The only remaining blocker is the database Row Level Security policy preventing data updates.

**Immediate action**: Fix RLS policy or use service role key, then run `updateMITScores.cjs` to verify MIT scoring improves.

**Long-term action**: Import IPEDS data for comprehensive SAT/ACT coverage across all 379 schools.
