# Supabase Database Setup

## 🎯 RECOMMENDED: Minimal Migration (Based on Audit)

**Use this file:** `migrations/20251102_minimal_add_missing.sql` ✅

Based on your database audit, you already have **21 tables**! This migration ONLY:
- ✅ Creates 3 MISSING tables: `users`, `scholarships`, `user_scholarships`
- ✅ Enables RLS on ALL 24 tables (fixes security vulnerability!)
- ✅ Creates RLS policies (users can only see their own data)
- ✅ Seeds 5 scholarships for testing
- ✅ **Does NOT touch** your existing 21 tables or 1,050 schools
- ✅ Safe, minimal, surgical

## How to Run the Minimal Migration

1. **Go to your Supabase Dashboard**
   - Navigate to https://supabase.com/dashboard
   - Select your project

2. **Open SQL Editor**
   - Click "SQL Editor" in the left sidebar
   - Click "New Query"

3. **Copy and Run the Minimal Migration**
   - Open `migrations/20251102_minimal_add_missing.sql` ← **THIS IS THE ONE**
   - Copy the ENTIRE contents (~400 lines)
   - Paste into the SQL Editor
   - Click "Run" (or press Cmd/Ctrl + Enter)
   - Wait ~5-10 seconds for it to complete

   **What happens:**
   - Creates `users` table (profile data for matching)
   - Creates `scholarships` table (5 seeded, ready for 149 more)
   - Creates `user_scholarships` table (saved scholarships)
   - Enables RLS on ALL 24 tables (CRITICAL SECURITY FIX!)
   - Creates policies so users only see their own data
   - **Your 21 existing tables unchanged** ✅
   - **Your 1,050 schools untouched** ✅

4. **Verify Success**

   **Check Tables:**
   - Go to "Database" → "Tables" in the left sidebar
   - You should now see **24 tables**:
     - ✅ Your 21 existing tables (schools, list_schools, recommendations, etc.)
     - ✅ **NEW:** `users` (0 rows - will fill on signup)
     - ✅ **NEW:** `scholarships` (5 rows)
     - ✅ **NEW:** `user_scholarships` (0 rows - will fill when users save scholarships)

   **Check RLS Enabled:**
   - **CRITICAL:** All 24 tables should now have a green shield icon 🛡️
   - Before: Only `schools` had RLS ❌
   - After: All tables secured ✅

   **Check Scholarships:**
   - Click on `scholarships` table
   - Should see 5 rows: Gates, Coca-Cola, Dell, QuestBridge, Jack Kent Cooke

   **Check Schools Unchanged:**
   - Click on `schools` table
   - Should still have ~1,050 rows
   - All your data is intact ✅

## What This Migration Creates

### Core Tables
- **users**: User profiles with academic info, preferences, compliance fields
- **schools**: College data (admissions, costs, academics, etc.)
- **scholarships**: Scholarship opportunities

### User Data Tables
- **user_schools**: Schools saved to user's list with match scores
- **user_scholarships**: Scholarships saved by user
- **user_applications**: Application tracking with progress
- **user_essays**: Essay drafts and management
- **user_recommendations**: Letters of recommendation tracking
- **user_activities**: Activity log for user actions
- **user_financial_aid**: Family financial information
- **user_test_scores**: SAT/ACT/AP/IB scores
- **user_milestones**: Deadlines and tasks

### Features
- ✅ Complete schema for all app features
- ✅ Row Level Security (RLS) enabled
- ✅ Policies ensure users only see their own data
- ✅ Indexes for performance
- ✅ Foreign key constraints for data integrity
- ✅ Sample data to start testing immediately

## Troubleshooting

**If you get errors:**
- Make sure you're running the query as the owner of the project
- Try running in smaller chunks if needed
- Check for any existing tables with the same names

**If RLS policies fail:**
- Make sure the tables were created first
- RLS policies reference the tables, so order matters
- The migration file is ordered correctly, so running it all at once should work

## Next Steps

After running this migration:
1. ✅ Tables exist
2. ✅ Sample data loaded
3. ✅ RLS configured
4. ➡️ Update your .env file with Supabase credentials
5. ➡️ Test authentication signup/login
6. ➡️ Verify data saves correctly
