-- MIGRATION: Change strengths column from text[] to jsonb
--
-- This enables storing program tiers as { "Computer Science": "Top-Tier", ... }
-- instead of just ["Computer Science", "Engineering", ...]
--
-- Run this on Supabase SQL Editor

BEGIN;

-- Step 1: Add new column
ALTER TABLE schools ADD COLUMN strengths_new jsonb;

-- Step 2: Keep existing array data as-is (we'll populate with tiered data later)
-- No need to migrate old data since we're replacing it entirely

-- Step 3: Drop old column
ALTER TABLE schools DROP COLUMN strengths;

-- Step 4: Rename new column
ALTER TABLE schools RENAME COLUMN strengths_new TO strengths;

COMMIT;

-- Verify
SELECT name, strengths FROM schools WHERE strengths IS NOT NULL LIMIT 5;
