# Supabase Setup Guide - PathWise App

## Overview

This guide walks you through setting up Supabase as the production backend for PathWise, specifically for the School Database (Component #43.5).

**Current Phase:** School data only (170+ schools from College Scorecard API)
**Future Phase:** Migrate scholarships, applications, profiles, essays to Supabase

---

## Phase 1: Create Supabase Project (MANUAL - User Action Required)

### Step 1: Sign Up / Log In
1. Go to **https://supabase.com**
2. Click "Start your project" or "Sign In"
3. Use GitHub, Google, or email to authenticate

### Step 2: Create New Project
1. Click **"New Project"**
2. Choose your organization (or create one)
3. Fill in project details:
   - **Name:** `pathwise-app`
   - **Database Password:** Choose a strong password (save it securely!)
   - **Region:** Choose closest to your users (e.g., `us-west-1` for California)
   - **Pricing Plan:** Free tier is sufficient for development
4. Click **"Create new project"**
5. Wait 2-3 minutes for provisioning

### Step 3: Get API Credentials
1. Once project is ready, click **"Settings"** (gear icon in sidebar)
2. Click **"API"** in the settings menu
3. Copy the following credentials:

   **Project URL:**
   ```
   https://xxxxxxxxxxxxx.supabase.co
   ```

   **Anon (public) Key:**
   ```
   eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh4eHh4eHh4eHh4eHgiLCJyb2xlIjoiYW5vbiIsImlhdCI6MTYxNDIwNzI2MCwiZXhwIjoxOTI5NzgzMjYwfQ.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   ```

4. **STOP HERE** - Save these credentials, you'll need them in Phase 2

---

## Phase 2: Environment Setup (AUTOMATED)

Once you provide the credentials, the following will be automatically created:

### Files Created:
- `.env` - Contains your Supabase credentials
- `.env.example` - Template for other developers
- Updated `.gitignore` - Ensures .env is never committed

### Dependencies Installed:
```json
{
  "@supabase/supabase-js": "^2.39.0"
}
```

---

## Phase 3: Database Schema (MANUAL - User Action Required)

### Step 1: Open SQL Editor
1. In Supabase dashboard, click **"SQL Editor"** (in sidebar)
2. Click **"New Query"**

### Step 2: Execute Schema Script
Copy and paste the entire SQL script below, then click **"Run"**:

```sql
-- =====================================================
-- PATHWISE APP - DATABASE SCHEMA
-- Component #43.5: School Database
-- =====================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- TABLE 1: SCHOOLS
-- =====================================================
CREATE TABLE schools (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Basic Info
  name TEXT NOT NULL,
  location TEXT,
  state_code TEXT,
  type TEXT, -- 'Public' or 'Private'
  region TEXT, -- 'Northeast', 'South', 'Midwest', 'West'
  urban_type TEXT, -- 'Urban', 'Suburban', 'Rural'
  website TEXT,
  tour TEXT,

  -- Admission Stats
  acceptance_rate NUMERIC,
  gpa_25 NUMERIC,
  gpa_75 NUMERIC,
  sat_25 INTEGER,
  sat_75 INTEGER,
  act_25 INTEGER,
  act_75 INTEGER,
  test_optional BOOLEAN DEFAULT false,
  yield_rate NUMERIC,

  -- Financial Info
  tuition INTEGER,
  tuition_in_state INTEGER,
  tuition_out_state INTEGER,
  total_cost_of_attendance INTEGER,
  average_net_price INTEGER,
  average_net_price_by_income JSONB, -- { "0-30k": 5000, "30k-48k": 10000, ... }
  need_blind_admissions BOOLEAN DEFAULT false,
  merit_aid_available BOOLEAN DEFAULT false,

  -- Academic Info
  ranking INTEGER,
  size TEXT, -- 'Small', 'Medium', 'Large' or numeric
  strengths TEXT[], -- Array of strings
  culture TEXT[], -- Array of strings
  features TEXT[], -- Array of strings
  student_faculty_ratio TEXT,

  -- Outcomes
  four_year_graduation_rate NUMERIC,
  six_year_graduation_rate NUMERIC,
  retention_rate NUMERIC,
  percent_live_on_campus NUMERIC,
  career_outcomes JSONB, -- { "medianSalary": 60000, "employmentRate": 90 }
  demographics JSONB, -- { "firstGeneration": 20, "medianFamilyIncome": 100000 }

  -- Metadata
  data_source TEXT,
  data_completeness INTEGER,
  last_updated TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for schools
CREATE INDEX idx_schools_name ON schools(name);
CREATE INDEX idx_schools_state ON schools(state_code);
CREATE INDEX idx_schools_type ON schools(type);
CREATE INDEX idx_schools_ranking ON schools(ranking);
CREATE INDEX idx_schools_acceptance_rate ON schools(acceptance_rate);

-- =====================================================
-- TABLE 2: SCHOLARSHIPS (Future Phase)
-- =====================================================
CREATE TABLE scholarships (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  scholarship_id TEXT UNIQUE NOT NULL, -- e.g., 'gates-millennium'
  name TEXT NOT NULL,
  organization TEXT NOT NULL,
  amount INTEGER,
  amount_type TEXT, -- 'fixed', 'range', 'variable', 'full-ride'
  amount_max INTEGER,
  deadline TEXT,
  deadline_month INTEGER,
  deadline_day INTEGER,
  description TEXT,
  eligibility JSONB, -- Entire eligibility object
  website TEXT,
  application_link TEXT,
  is_recurring BOOLEAN DEFAULT false,
  category TEXT, -- 'STEM', 'Arts', 'Minority', 'Regional', etc.

  -- Metadata
  data_source TEXT,
  last_updated TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_scholarships_scholarship_id ON scholarships(scholarship_id);
CREATE INDEX idx_scholarships_category ON scholarships(category);
CREATE INDEX idx_scholarships_amount ON scholarships(amount);

-- =====================================================
-- TABLE 3: STUDENT PROFILES (Future Phase)
-- =====================================================
CREATE TABLE student_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID, -- Future: Link to Supabase auth.users
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Personal Info
  first_name TEXT,
  last_name TEXT,
  email TEXT,
  grade INTEGER,
  graduation_year INTEGER,

  -- Academic Info
  gpa NUMERIC,
  sat_score INTEGER,
  act_score INTEGER,
  class_rank INTEGER,
  class_size INTEGER,

  -- Profile Data
  interests TEXT[],
  career_goals TEXT[],
  extracurriculars JSONB,
  awards TEXT[],

  -- Preferences
  preferred_regions TEXT[],
  preferred_school_sizes TEXT[],
  max_tuition INTEGER,

  -- Metadata
  profile_completeness INTEGER,
  last_updated TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_student_profiles_user_id ON student_profiles(user_id);
CREATE INDEX idx_student_profiles_graduation_year ON student_profiles(graduation_year);

-- =====================================================
-- TABLE 4: COLLEGE APPLICATIONS (Future Phase)
-- =====================================================
CREATE TABLE applications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID, -- Future: Link to Supabase auth.users
  school_id UUID REFERENCES schools(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Application Info
  status TEXT, -- 'planning', 'in-progress', 'submitted', 'accepted', 'rejected', 'waitlisted'
  application_type TEXT, -- 'Early Decision', 'Early Action', 'Regular Decision', etc.
  deadline DATE,
  submitted_date DATE,
  decision_date DATE,

  -- Requirements Tracking
  requirements_completed JSONB, -- { "essays": true, "test_scores": true, ... }
  essays JSONB, -- Array of essay objects
  recommendations JSONB, -- Array of recommendation objects

  -- Notes
  notes TEXT,

  -- Metadata
  last_updated TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_applications_user_id ON applications(user_id);
CREATE INDEX idx_applications_school_id ON applications(school_id);
CREATE INDEX idx_applications_status ON applications(status);

-- =====================================================
-- TABLE 5: SCHOLARSHIP APPLICATIONS (Future Phase)
-- =====================================================
CREATE TABLE scholarship_applications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID, -- Future: Link to Supabase auth.users
  scholarship_id UUID REFERENCES scholarships(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Application Info
  status TEXT, -- 'planning', 'in-progress', 'submitted', 'accepted', 'rejected'
  deadline DATE,
  submitted_date DATE,
  decision_date DATE,
  award_amount INTEGER,

  -- Requirements Tracking
  requirements_completed JSONB,
  documents JSONB,

  -- Notes
  notes TEXT,

  -- Metadata
  last_updated TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_scholarship_applications_user_id ON scholarship_applications(user_id);
CREATE INDEX idx_scholarship_applications_scholarship_id ON scholarship_applications(scholarship_id);
CREATE INDEX idx_scholarship_applications_status ON scholarship_applications(status);

-- =====================================================
-- TABLE 6: ESSAYS (Future Phase)
-- =====================================================
CREATE TABLE essays (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID, -- Future: Link to Supabase auth.users
  application_id UUID REFERENCES applications(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Essay Info
  title TEXT,
  prompt TEXT,
  content TEXT,
  word_count INTEGER,
  word_limit INTEGER,
  version INTEGER DEFAULT 1,

  -- Analysis
  analysis_results JSONB, -- From EssayAnalyzer

  -- Metadata
  last_updated TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_essays_user_id ON essays(user_id);
CREATE INDEX idx_essays_application_id ON essays(application_id);

-- =====================================================
-- TABLE 7: MILESTONES (Future Phase)
-- =====================================================
CREATE TABLE milestones (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID, -- Future: Link to Supabase auth.users
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Milestone Info
  title TEXT NOT NULL,
  description TEXT,
  due_date DATE,
  completed BOOLEAN DEFAULT false,
  completed_date DATE,
  category TEXT, -- 'Application', 'Test', 'Scholarship', 'Essay', 'Other'
  priority TEXT, -- 'High', 'Medium', 'Low'

  -- Relations
  related_school_id UUID REFERENCES schools(id) ON DELETE SET NULL,
  related_scholarship_id UUID REFERENCES scholarships(id) ON DELETE SET NULL,

  -- Metadata
  last_updated TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_milestones_user_id ON milestones(user_id);
CREATE INDEX idx_milestones_due_date ON milestones(due_date);
CREATE INDEX idx_milestones_completed ON milestones(completed);

-- =====================================================
-- TABLE 8: ACTIVITIES (Future Phase)
-- =====================================================
CREATE TABLE activities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID, -- Future: Link to Supabase auth.users
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Activity Info
  name TEXT NOT NULL,
  category TEXT, -- 'Sports', 'Clubs', 'Volunteer', 'Work', 'Arts', 'Research', etc.
  description TEXT,
  role TEXT,
  hours_per_week INTEGER,
  weeks_per_year INTEGER,
  years_participated INTEGER,

  -- Achievement
  achievements TEXT[],
  leadership_position BOOLEAN DEFAULT false,

  -- Metadata
  last_updated TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_activities_user_id ON activities(user_id);
CREATE INDEX idx_activities_category ON activities(category);

-- =====================================================
-- ROW LEVEL SECURITY (RLS)
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE scholarships ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE scholarship_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE essays ENABLE ROW LEVEL SECURITY;
ALTER TABLE milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;

-- Schools: Public read access (no auth required)
CREATE POLICY "Schools are viewable by everyone"
  ON schools FOR SELECT
  USING (true);

-- Scholarships: Public read access (no auth required)
CREATE POLICY "Scholarships are viewable by everyone"
  ON scholarships FOR SELECT
  USING (true);

-- Student Profiles: Users can only see their own profile
CREATE POLICY "Users can view their own profile"
  ON student_profiles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile"
  ON student_profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile"
  ON student_profiles FOR UPDATE
  USING (auth.uid() = user_id);

-- Applications: Users can only see their own applications
CREATE POLICY "Users can view their own applications"
  ON applications FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own applications"
  ON applications FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own applications"
  ON applications FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own applications"
  ON applications FOR DELETE
  USING (auth.uid() = user_id);

-- Scholarship Applications: Users can only see their own
CREATE POLICY "Users can view their own scholarship applications"
  ON scholarship_applications FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own scholarship applications"
  ON scholarship_applications FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own scholarship applications"
  ON scholarship_applications FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own scholarship applications"
  ON scholarship_applications FOR DELETE
  USING (auth.uid() = user_id);

-- Essays: Users can only see their own
CREATE POLICY "Users can view their own essays"
  ON essays FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own essays"
  ON essays FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own essays"
  ON essays FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own essays"
  ON essays FOR DELETE
  USING (auth.uid() = user_id);

-- Milestones: Users can only see their own
CREATE POLICY "Users can view their own milestones"
  ON milestones FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own milestones"
  ON milestones FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own milestones"
  ON milestones FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own milestones"
  ON milestones FOR DELETE
  USING (auth.uid() = user_id);

-- Activities: Users can only see their own
CREATE POLICY "Users can view their own activities"
  ON activities FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own activities"
  ON activities FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own activities"
  ON activities FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own activities"
  ON activities FOR DELETE
  USING (auth.uid() = user_id);

-- =====================================================
-- FUNCTIONS & TRIGGERS
-- =====================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to all tables
CREATE TRIGGER update_schools_updated_at BEFORE UPDATE ON schools
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_scholarships_updated_at BEFORE UPDATE ON scholarships
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_student_profiles_updated_at BEFORE UPDATE ON student_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_applications_updated_at BEFORE UPDATE ON applications
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_scholarship_applications_updated_at BEFORE UPDATE ON scholarship_applications
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_essays_updated_at BEFORE UPDATE ON essays
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_milestones_updated_at BEFORE UPDATE ON milestones
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_activities_updated_at BEFORE UPDATE ON activities
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- COMPLETE!
-- =====================================================
-- Schema created successfully.
-- Next: Run scripts/loadSchoolsToSupabase.js to populate schools table.
```

### Step 3: Verify Success
After running the script, you should see:
```
Success. No rows returned
```

This means all 8 tables, indexes, RLS policies, and triggers were created successfully.

---

## Phase 4-9: Automated Implementation

Once you've completed Phases 1-3 and provided your Supabase credentials, the following will be automatically implemented:

### Phase 4: Supabase Client
- `src/lib/supabase.ts` - Supabase client instance
- `src/lib/index.ts` - Clean exports

### Phase 5: College Scorecard API Integration
- `scripts/loadSchoolsToSupabase.js` - Fetches 170+ schools from College Scorecard API
- Batch inserts into Supabase schools table
- Target: 100 reach + 50 match + 50 safety schools

### Phase 6: School Service
- `src/services/schools/SchoolService.ts` - Supabase-backed CRUD operations
- Methods: `getAll()`, `getById()`, `search()`, `getByState()`, `getByAcceptanceRate()`, etc.

### Phase 7: Redux Integration
- Update `src/state/slices/schoolsSlice.ts` with async thunks
- Wire to Supabase instead of static data

### Phase 8: React Hook
- `src/hooks/schools/useSchools.ts` - Auto-loading, search, select, refresh

### Phase 9: Testing
- Test Supabase connection
- Verify school data loaded correctly
- Test search and filter operations

---

## Usage Examples

### Accessing Schools in React Components

```typescript
import { useSchools } from '@/hooks/schools/useSchools';

function SchoolList() {
  const {
    schools,
    loading,
    error,
    search,
    selectSchool,
    refresh
  } = useSchools();

  useEffect(() => {
    // Schools auto-load on mount
  }, []);

  const handleSearch = (query: string) => {
    search(query);
  };

  if (loading) return <div>Loading schools...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div>
      {schools.map(school => (
        <div key={school.id}>
          <h3>{school.name}</h3>
          <p>{school.location}</p>
          <p>Acceptance Rate: {school.acceptanceRate}%</p>
        </div>
      ))}
    </div>
  );
}
```

### Direct Service Usage

```typescript
import { SchoolService } from '@/services/schools/SchoolService';

// Get all schools
const schools = await SchoolService.getAll();

// Search schools
const results = await SchoolService.search('stanford');

// Get by state
const californiaSchools = await SchoolService.getByState('CA');

// Get reach schools (acceptance rate < 15%)
const reachSchools = await SchoolService.getReachSchools();
```

### Redux Thunks

```typescript
import { useDispatch } from 'react-redux';
import { fetchSchools, searchSchools } from '@/state/slices/schoolsSlice';

function Component() {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(fetchSchools());
  }, []);

  const handleSearch = (query: string) => {
    dispatch(searchSchools(query));
  };
}
```

---

## Troubleshooting

### Issue: "Invalid API key"
- **Solution:** Double-check you copied the **anon public key**, not the service role key
- **Location:** Supabase Dashboard → Settings → API → "anon public" key

### Issue: "Failed to fetch schools from API"
- **Solution:** Check College Scorecard API key in loadSchoolsToSupabase.js
- **API Key:** `1kLecHqOOdlOp6Ul2cl5VTpvSmalceKnENivrXiD` (from legacy code)

### Issue: "Permission denied for table schools"
- **Solution:** Ensure RLS policy "Schools are viewable by everyone" was created
- **Fix:** Re-run the schema SQL script in Supabase SQL Editor

### Issue: No schools appear in app
- **Solution:** Run `node scripts/loadSchoolsToSupabase.js` to populate database
- **Verify:** Check Supabase Dashboard → Table Editor → schools table

### Issue: "Cannot connect to Supabase"
- **Solution:** Verify .env file has correct VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
- **Test:** Use `testConnection()` function in src/lib/supabase.ts

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                     React Components                         │
│  (SchoolList, SchoolDetail, MatchingResults, etc.)          │
└────────────────────┬────────────────────────────────────────┘
                     │
                     │ useSchools() hook
                     ↓
┌─────────────────────────────────────────────────────────────┐
│                    Redux Store (schoolsSlice)                │
│  - State: schools[], loading, error, selectedSchool         │
│  - Thunks: fetchSchools(), searchSchools(), etc.            │
└────────────────────┬────────────────────────────────────────┘
                     │
                     │ async thunks
                     ↓
┌─────────────────────────────────────────────────────────────┐
│               SchoolService (src/services/schools)           │
│  - getAll(), getById(), search(), getByState(), etc.        │
└────────────────────┬────────────────────────────────────────┘
                     │
                     │ supabase client
                     ↓
┌─────────────────────────────────────────────────────────────┐
│                  Supabase Client (src/lib)                   │
│  - Initialized with URL + anon key                          │
│  - Handles auth, RLS, real-time subscriptions               │
└────────────────────┬────────────────────────────────────────┘
                     │
                     │ PostgreSQL queries
                     ↓
┌─────────────────────────────────────────────────────────────┐
│                    Supabase Cloud                            │
│  - PostgreSQL database (8 tables)                           │
│  - Row Level Security                                       │
│  - Real-time subscriptions                                  │
│  - Edge functions                                           │
└─────────────────────────────────────────────────────────────┘
```

---

## Data Flow

1. **Initial Load:**
   - User opens app → useSchools() hook mounts
   - Hook dispatches `fetchSchools()` thunk
   - Thunk calls `SchoolService.getAll()`
   - Service queries Supabase `schools` table
   - Data flows back: Supabase → Service → Redux → Hook → Component

2. **Search:**
   - User types in search → calls `search(query)`
   - Hook dispatches `searchSchools(query)` thunk
   - Thunk calls `SchoolService.search(query)`
   - Service uses `ilike` operator for fuzzy search
   - Results update in Redux store → UI re-renders

3. **Filtering:**
   - User selects state filter → calls `SchoolService.getByState('CA')`
   - Service queries with `state_code = 'CA'`
   - Results update immediately

---

## Next Steps After Setup

1. ✅ **Phase 1-3 Complete:** Supabase project created, schema deployed
2. ✅ **Phase 4-9 Complete:** All code implemented and tested
3. ✅ **170+ schools loaded:** College Scorecard API data in Supabase

### Immediate Tasks (Components #44-50):
- Component #44: [Next component to implement]
- Component #45-50: [Remaining 6 components]

### Future Enhancements:
- Migrate scholarships to Supabase (currently static file)
- Add user authentication (Supabase Auth)
- Enable real-time subscriptions for collaborative features
- Implement caching layer for performance

---

## Support

- **Supabase Docs:** https://supabase.com/docs
- **College Scorecard API:** https://collegescorecard.ed.gov/data/documentation/
- **PathWise GitHub:** [Your repo URL]

---

**Last Updated:** 2025-11-01
**Component:** #43.5 - School Database
**Status:** Ready for setup
