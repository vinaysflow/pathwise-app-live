# SchoolCard Integration Implementation Plan

## Overview
Replace inline SchoolCard component with imported SchoolCard.tsx to enable RecommendationBadge feature.

## Changes Required

### Step 1: Add Import (✅ DONE)
```javascript
import { SchoolCard } from '../components/schools/SchoolCard';
```

### Step 2: Add Helper Function (Before SchoolSection, around line 850)
```javascript
/**
 * Convert userProfile to studentData format for SchoolCard
 */
const createStudentData = (profile) => {
  if (!profile) return {
    homeState: '',
    gpa: 0,
    satScore: 0,
    major: ''
  };

  // Extract values from ranges or use direct values
  const gpa = profile.gpa_range
    ? (profile.gpa_range.min + profile.gpa_range.max) / 2
    : profile.gpa || 0;

  const satScore = profile.test_score_range
    ? (profile.test_score_range.min + profile.test_score_range.max) / 2
    : profile.satScore || 0;

  const actScore = profile.actScore || 0;

  return {
    homeState: profile.state || '',
    gpa,
    satScore,
    actScore,
    major: profile.interests || profile.major || ''
  };
};
```

### Step 3: Update SchoolSection Component
Add userProfile to props and pass studentData to SchoolCard:

```javascript
const SchoolSection = ({
  title,
  description,
  schools,
  showMore,
  setShowMore,
  onAddToApplications,
  onViewDetails,
  color,
  userProfile  // ADD THIS
}) => {
  const displayCount = showMore ? schools.length : Math.min(3, schools.length);
  const displayedSchools = schools.slice(0, displayCount);

  // CREATE STUDENT DATA
  const studentData = createStudentData(userProfile);

  const colorClasses = {
    red: 'border-red-500/30 bg-red-500/5',
    yellow: 'border-yellow-500/30 bg-yellow-500/5',
    green: 'border-green-500/30 bg-green-500/5'
  };

  return (
    <div className={`glass rounded-xl p-4 md:p-6 mb-6 border ${colorClasses[color]}`}>
      <div className="mb-4 md:mb-6">
        <h2 className="text-xl md:text-2xl font-bold text-white mb-2">{title}</h2>
        <p className="text-white/70 text-sm md:text-base">{description}</p>
        <p className="text-white/50 text-xs md:text-sm mt-1">{schools.length} schools</p>
      </div>

      {/* Mobile: 1 column, Tablet: 2 columns, Desktop: 3 columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        {displayedSchools.map((school) => (
          <SchoolCard
            key={school.id}
            school={school}
            studentData={studentData}  // ADD THIS
            onCardClick={onViewDetails}  // CHANGE FROM onViewDetails
            onAddToApplications={(school, insights) => onAddToApplications(school)}  // UPDATE THIS
          />
        ))}
      </div>

      {schools.length > 3 && (
        <div className="mt-4 md:mt-6 text-center">
          <button
            onClick={() => setShowMore(!showMore)}
            className="w-full md:w-auto px-6 py-2.5 md:py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors text-sm md:text-base font-medium"
          >
            {showMore ? '👆 Show Less' : `👇 Show ${schools.length - 3} More`}
          </button>
        </div>
      )}
    </div>
  );
};
```

### Step 4: Update SchoolSection Calls
Add userProfile prop to all 3 SchoolSection calls (lines ~780, ~795, ~810):

```javascript
{/* Match Schools Section */}
{filteredMatchedSchools.match.length > 0 && (
  <SchoolSection
    title="🎯 Great Matches"
    description="Schools where you're a competitive applicant"
    schools={filteredMatchedSchools.match}
    showMore={showMoreMatch}
    setShowMore={setShowMoreMatch}
    onAddToApplications={handleAddToApplications}
    onViewDetails={handleViewDetails}
    color="yellow"
    userProfile={userProfile}  // ADD THIS
  />
)}

{/* Reach Schools Section */}
{filteredMatchedSchools.reach.length > 0 && (
  <SchoolSection
    title="🚀 Reach Schools"
    description="Selective schools - worth the effort!"
    schools={filteredMatchedSchools.reach}
    showMore={showMoreReach}
    setShowMore={setShowMoreReach}
    onAddToApplications={handleAddToApplications}
    onViewDetails={handleViewDetails}
    color="red"
    userProfile={userProfile}  // ADD THIS
  />
)}

{/* Safety Schools Section */}
{filteredMatchedSchools.safety.length > 0 && (
  <SchoolSection
    title="✅ Safety Schools"
    description="Strong likelihood of admission"
    schools={filteredMatchedSchools.safety}
    showMore={showMoreSafety}
    setShowMore={setShowMoreSafety}
    onAddToApplications={handleAddToApplications}
    onViewDetails={handleViewDetails}
    color="green"
    userProfile={userProfile}  // ADD THIS
  />
)}
```

### Step 5: DELETE Entire Inline SchoolCard
Delete from line 912 ("const SchoolCard =") to just before SchoolDetailModal (around line 1065).

**This is approximately 153 lines to delete.**

## Testing Checkpoints

After implementation:
1. ✅ No compile errors
2. ✅ Schools render on page
3. ✅ RecommendationBadges visible on cards
4. ✅ "Add to Applications" still works
5. ✅ "View Details" modal still works
6. ✅ State filters still work
7. ✅ Integration tests pass

## Rollback Plan

If issues occur:
```bash
git checkout HEAD -- src/pages/ResultsPage.jsx
```

Or manually revert:
1. Remove SchoolCard import
2. Remove createStudentData function
3. Remove userProfile props from SchoolSection calls
4. Restore inline SchoolCard definition from git history
