# 🔧 Inferred Data System - Step 1: Database Schema

**Status**: Ready to Execute
**Estimated Time**: 5 minutes
**Risk**: LOW (only adding new columns, no changes to existing data)

---

## 📋 WHAT WE'RE DOING

Adding 8 new columns to the `schools` table to store **inferred admission data** (GPA/SAT estimates) for schools that are missing real admission data.

### Why This Is Safe:
✅ **No existing data modified** - Only adding new NULL columns
✅ **No code changes yet** - Current app won't use these columns until we update code
✅ **Reversible** - Can drop columns if needed
✅ **No performance impact** - New columns start as NULL (minimal storage)

---

## 🎯 STEP-BY-STEP INSTRUCTIONS

### Step 1: Open Supabase Dashboard
1. Go to https://supabase.com/dashboard
2. Select your project: **pathwise-app**
3. Click **SQL Editor** in the left sidebar

### Step 2: Execute Migration SQL

Copy and paste this SQL into the SQL Editor:

```sql
-- Migration: Add Inferred Admission Data Columns
-- Purpose: Store estimated GPA/SAT data for schools missing real admission data
-- Date: 2025-11-24

-- Add inferred data columns
ALTER TABLE schools
ADD COLUMN IF NOT EXISTS gpa_25_inferred NUMERIC(3,2),
ADD COLUMN IF NOT EXISTS gpa_75_inferred NUMERIC(3,2),
ADD COLUMN IF NOT EXISTS sat_25th_inferred INTEGER,
ADD COLUMN IF NOT EXISTS sat_75th_inferred INTEGER,
ADD COLUMN IF NOT EXISTS inference_confidence NUMERIC(3,2),
ADD COLUMN IF NOT EXISTS inference_source VARCHAR(100),
ADD COLUMN IF NOT EXISTS inference_date TIMESTAMP,
ADD COLUMN IF NOT EXISTS similar_school_count INTEGER;

-- Add comments for documentation
COMMENT ON COLUMN schools.gpa_25_inferred IS 'Estimated 25th percentile GPA based on similar schools';
COMMENT ON COLUMN schools.gpa_75_inferred IS 'Estimated 75th percentile GPA based on similar schools';
COMMENT ON COLUMN schools.sat_25th_inferred IS 'Estimated 25th percentile SAT based on similar schools';
COMMENT ON COLUMN schools.sat_75th_inferred IS 'Estimated 75th percentile SAT based on similar schools';
COMMENT ON COLUMN schools.inference_confidence IS 'Confidence score (0.0-1.0) for inferred data quality';
COMMENT ON COLUMN schools.inference_source IS 'Method used for inference (e.g., similar_schools, national_average)';
COMMENT ON COLUMN schools.inference_date IS 'Timestamp when inference was generated';
COMMENT ON COLUMN schools.similar_school_count IS 'Number of similar schools used for inference';

-- Create index for finding schools with missing data (for inference generation)
CREATE INDEX IF NOT EXISTS idx_schools_missing_admission_data
ON schools (acceptance_rate, school_type)
WHERE gpa_25 IS NULL AND sat_25th IS NULL;

-- Create index for finding schools with inferred data (for monitoring)
CREATE INDEX IF NOT EXISTS idx_schools_with_inferred_data
ON schools (inference_confidence)
WHERE gpa_25_inferred IS NOT NULL;

-- Verify schema changes
SELECT
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'schools'
AND column_name LIKE '%inferred%'
ORDER BY ordinal_position;
```

### Step 3: Click "Run" Button

The query should execute successfully and show:
- ✅ ALTER TABLE successful
- ✅ 8 new columns created
- ✅ 2 indexes created
- ✅ Verification query showing the new columns

### Step 4: Verify Results

The last query should return 8 rows showing:
```
column_name              | data_type       | is_nullable
-------------------------+-----------------+-------------
gpa_25_inferred          | numeric         | YES
gpa_75_inferred          | numeric         | YES
sat_25th_inferred        | integer         | YES
sat_75th_inferred        | integer         | YES
inference_confidence     | numeric         | YES
inference_source         | character varying | YES
inference_date           | timestamp       | YES
similar_school_count     | integer         | YES
```

---

## 📊 EXPECTED IMPACT

### Before Migration:
- **Total columns in schools table**: ~50 columns
- **Schools with missing GPA/SAT data**: ~200-300 schools (10-15%)
- **Classification method for missing data**: Raw acceptance rate only

### After Migration:
- **Total columns in schools table**: ~58 columns (+8)
- **Storage impact**: Minimal (columns are NULL until populated)
- **App behavior**: NO CHANGE (app doesn't use new columns yet)
- **Ready for**: Step 2 (inference generation script)

---

## 🧪 VERIFICATION STEPS

After running the migration, run this verification script:

```bash
node scripts/migrations/applyInferredDataMigration.cjs
```

Expected output:
```
✅ Schema verification passed!
   Sample row structure: [..., gpa_25_inferred, ...]
   Total schools: 1809
   Schools missing admission data: 250
   Coverage needed: 14%
```

---

## 🚨 ROLLBACK PLAN (If Needed)

If anything goes wrong, you can rollback with this SQL:

```sql
-- Remove inferred data columns
ALTER TABLE schools
DROP COLUMN IF EXISTS gpa_25_inferred,
DROP COLUMN IF EXISTS gpa_75_inferred,
DROP COLUMN IF EXISTS sat_25th_inferred,
DROP COLUMN IF EXISTS sat_75th_inferred,
DROP COLUMN IF EXISTS inference_confidence,
DROP COLUMN IF EXISTS inference_source,
DROP COLUMN IF EXISTS inference_date,
DROP COLUMN IF EXISTS similar_school_count;

-- Remove indexes
DROP INDEX IF EXISTS idx_schools_missing_admission_data;
DROP INDEX IF EXISTS idx_schools_with_inferred_data;
```

---

## ✅ SUCCESS CRITERIA

Migration is successful when:
1. ✅ All 8 columns added without errors
2. ✅ Both indexes created successfully
3. ✅ Verification query returns 8 rows
4. ✅ App continues to work normally (no regression)
5. ✅ Node verification script passes

---

## 📝 NEXT STEPS AFTER COMPLETION

Once this migration is complete, we'll proceed to:

**Step 2**: Create inference generation script (30 min)
- Find similar schools for each school missing data
- Calculate median GPA/SAT from similar schools
- Populate inferred columns with confidence scores

**Step 3**: Update frontend code (15 min)
- Modify SchoolService.ts to fetch inferred columns
- Update classificationHelpers.ts to use inferred data when real data missing

**Step 4**: Add UI transparency (10 min)
- Show badge when using inferred data
- Display confidence percentage

---

**Ready to execute?** Run the SQL in Supabase dashboard, then let me know when it's complete and I'll proceed with Step 2.
