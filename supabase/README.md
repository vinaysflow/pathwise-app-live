# Supabase Database Setup

## ⚠️ IMPORTANT: Use the FIXED Migration

**Use this file:** `migrations/20251102_initial_schema_FIXED.sql`

The original migration had a type mismatch (schools.id was text in existing table, but we need uuid). The FIXED version drops and recreates everything correctly.

## How to Run the Migration

1. **Go to your Supabase Dashboard**
   - Navigate to https://supabase.com/dashboard
   - Select your project

2. **Open SQL Editor**
   - Click "SQL Editor" in the left sidebar
   - Click "New Query"

3. **Copy and Run the FIXED Migration**
   - Open `migrations/20251102_initial_schema_FIXED.sql` ← **USE THIS ONE**
   - Copy the ENTIRE contents
   - Paste into the SQL Editor
   - Click "Run" (or press Cmd/Ctrl + Enter)

   **Note:** This will DROP existing tables and recreate them with correct types. Any existing data will be lost, but we have seed data to get you started.

4. **Verify Tables Were Created**
   - Go to "Database" → "Tables" in the left sidebar
   - You should see all these tables:
     - ✅ users
     - ✅ schools
     - ✅ user_schools
     - ✅ scholarships
     - ✅ user_scholarships
     - ✅ user_applications
     - ✅ user_essays
     - ✅ user_recommendations
     - ✅ user_activities
     - ✅ user_financial_aid
     - ✅ user_test_scores
     - ✅ user_milestones

5. **Check Row Level Security (RLS)**
   - Each table should have a green shield icon 🛡️
   - This means RLS is enabled and users can only access their own data

6. **Verify Seed Data**
   - Click on `schools` table
   - Should see 5 sample schools (Stanford, MIT, Harvard, UC Berkeley, UCLA)
   - Click on `scholarships` table
   - Should see 5 sample scholarships (Gates, Coca-Cola, Dell, QuestBridge, Jack Kent Cooke)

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
