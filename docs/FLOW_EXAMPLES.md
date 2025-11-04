# Profile Creation Flow Examples

## 1. Happy Path: Complete Profile Creation ✅

### User Journey: Sarah, 11th Grade Engineering Student

**Step 1: Basic Info**
```javascript
import { validateField, validateStep } from './utils/validation';
import { StorageHelper } from './utils/storage';
import { initialFormData } from './types/ProfileForm.types';

// User starts with empty form
let formData = { ...initialFormData };

// User fills out Step 1
formData.full_name = 'Sarah Johnson';
formData.grade = '11th';
formData.graduation_year = 2026;
formData.high_school = 'Lincoln High School';
formData.homeState = 'CA';
formData.careerPath = 'engineering';
formData.major = ['Computer Science', 'Mathematics'];

// Validate as user types (real-time validation)
console.log(validateField('full_name', 'Sarah Johnson', formData));
// Output: '' (empty string = valid)

console.log(validateField('homeState', 'CA', formData));
// Output: '' (valid)

// Before moving to Step 2, validate entire step
const step1Errors = validateStep(1, formData);
console.log(step1Errors);
// Output: {} (no errors)

// Save progress to localStorage (progressive saving)
const saveResult = StorageHelper.saveProfile(formData);
console.log(saveResult);
// Output: { success: true, errors: [] }
```

**Step 2: Academic Info**
```javascript
// User continues to Step 2
formData.gpa = 3.8;
formData.testType = 'SAT';
formData.satScore = 1450;

// Real-time validation with conditional logic
console.log(validateField('gpa', 3.8, formData));
// Output: '' (valid)

console.log(validateField('satScore', 1450, formData));
// Output: '' (valid because testType is 'SAT')

// Step 2 validation
const step2Errors = validateStep(2, formData);
console.log(step2Errors);
// Output: {} (no errors)

// Progressive save
StorageHelper.saveProfile(formData);
```

**Step 3: Preferences**
```javascript
// User completes Step 3
formData.budget = 60000;
formData.preferredSize = 'medium';
formData.locationPreferences = ['West', 'Southwest'];
formData.firstGeneration = false;

// Final validation
const step3Errors = validateStep(3, formData);
console.log(step3Errors);
// Output: {} (no errors)

// Final save with schema version
const finalSave = StorageHelper.saveProfile(formData);
console.log(finalSave);
// Output: { success: true, errors: [] }

// Data is now stored as:
// {
//   ...formData,
//   _schemaVersion: 2
// }
```

**Result: Profile Ready for Matching**
```javascript
// Load profile for matching algorithm
const loadedProfile = StorageHelper.loadProfile();
console.log(loadedProfile);
// Output: Complete profile with all 15 fields + _schemaVersion: 2

// Matching algorithm now has real data!
import { matchSchools } from './services/matching';
const matches = matchSchools(loadedProfile);
// Returns personalized school matches based on:
// - homeState: CA
// - major: Computer Science, Mathematics
// - gpa: 3.8
// - satScore: 1450
// - budget: $60,000
// - preferredSize: medium
// - locationPreferences: West, Southwest
```

---

## 2. Unhappy Path: Validation Errors ❌

### Scenario A: Missing Required Fields

```javascript
let formData = { ...initialFormData };

// User tries to submit Step 1 without filling fields
const errors = validateStep(1, formData);
console.log(errors);
// Output:
// {
//   full_name: 'Please enter your full name (2-100 characters, letters only)',
//   grade: 'Please select your current grade',
//   high_school: 'Please enter your high school name (2-200 characters)',
//   homeState: 'Please select your home state',
//   careerPath: 'Please select a career path',
//   major: 'Please select at least one major (maximum 5)'
// }

// UI displays all errors to user
// Next button remains disabled until all errors are resolved
```

### Scenario B: Invalid Data Types

```javascript
// User enters invalid data
formData.full_name = 'John123';  // Contains numbers
formData.gpa = 5.0;               // Above max (4.0)
formData.satScore = 2000;         // Above max (1600)
formData.homeState = 'California'; // Wrong format (needs 2-letter)

// Validation catches all issues
console.log(validateField('full_name', 'John123', formData));
// Output: 'Please enter your full name (2-100 characters, letters only)'

console.log(validateField('gpa', 5.0, formData));
// Output: 'GPA must be between 0.0 and 4.0'

console.log(validateField('satScore', 2000, formData));
// Output: 'SAT score must be between 400 and 1600'

console.log(validateField('homeState', 'California', formData));
// Output: 'Please select your home state'

// Save fails due to validation
const result = StorageHelper.saveProfile(formData);
console.log(result);
// Output:
// {
//   success: false,
//   errors: [
//     'full_name must be a string',
//     'gpa must be between 0 and 4',
//     'satScore must be between 400 and 1600',
//     'homeState must be a string'
//   ]
// }
```

### Scenario C: Conditional Validation Failure

```javascript
// User selects SAT but doesn't provide score
formData.full_name = 'Sarah Johnson';
formData.grade = '11th';
formData.high_school = 'Test School';
formData.homeState = 'CA';
formData.careerPath = 'engineering';
formData.major = ['Computer Science'];
formData.gpa = 3.8;
formData.testType = 'SAT';  // Selected SAT
formData.satScore = null;    // But no score provided!

// Step 2 validation catches conditional error
const step2Errors = validateStep(2, formData);
console.log(step2Errors);
// Output:
// {
//   satScore: 'SAT score is required when SAT is selected'
// }

// If user switches to ACT
formData.testType = 'ACT';
formData.actScore = null;

const newErrors = validateStep(2, formData);
console.log(newErrors);
// Output:
// {
//   actScore: 'ACT score is required when ACT is selected'
// }

// If user selects "Neither", no scores required
formData.testType = 'Neither';
formData.satScore = null;
formData.actScore = null;

const finalErrors = validateStep(2, formData);
console.log(finalErrors);
// Output: {} (no errors - scores not required when Neither)
```

### Scenario D: Storage Quota Exceeded

```javascript
// User has lots of data in localStorage (rare but possible)
// Create huge dataset to simulate quota exceeded
const hugeData = {
  schools: Array(10000).fill({ name: 'School', data: 'X'.repeat(1000) })
};

// Try to save
try {
  StorageHelper.save('huge-data', hugeData);
} catch (error) {
  console.log('Storage failed');
}

// Check storage usage
const usage = StorageHelper.getStorageUsage();
console.log(usage);
// Output:
// {
//   used: 4900000,
//   available: 100000,
//   percentage: 98,
//   limit: 5000000
// }

// Warning shown to user: "Storage almost full - clear old data"
```

---

## 3. Edge Cases: Unusual but Valid Scenarios 🔍

### Edge Case A: Schema Migration (Old User Returns)

```javascript
// Old user from alpha version returns
// Their data is in old format (v1 schema)
const oldData = {
  name: 'John Doe',        // Old field name
  state: 'NY',             // Old field name
  school: 'NYC High',      // Old field name
  gpa: 3.7,
  satScore: 1350
  // Missing: careerPath, major, testType, etc.
};

// Manually simulate old data in storage
localStorage.setItem('pathwise-profile', JSON.stringify(oldData));

// App detects old schema
const version = StorageHelper.detectSchemaVersion('profile');
console.log(version);
// Output: 1 (old schema)

// Automatic migration
const migratedProfile = StorageHelper.migrateProfile();
console.log(migratedProfile);
// Output:
// {
//   full_name: 'John Doe',           // Migrated: name → full_name
//   homeState: 'NY',                 // Migrated: state → homeState
//   high_school: 'NYC High',         // Migrated: school → high_school
//   gpa: 3.7,                        // Preserved
//   satScore: 1350,                  // Preserved
//   testType: 'SAT',                 // Inferred from satScore presence!
//   careerPath: '',                  // Default empty
//   major: [],                       // Default empty array
//   budget: 50000,                   // Default value
//   preferredSize: '',               // Default empty
//   locationPreferences: [],         // Default empty array
//   firstGeneration: false,          // Default false
//   grade: '',                       // Default empty
//   graduation_year: 2029,           // Default current year + 4
//   actScore: null,                  // Default null
//   _schemaVersion: 2                // Marked as migrated!
// }

// User continues from where they left off
// Fills in missing fields (career path, major, etc.)
// No data loss!
```

### Edge Case B: Partial Save During Wizard (Progressive Saving)

```javascript
// User fills Step 1 but closes browser before Step 2
let partialData = {
  full_name: 'Emily Chen',
  grade: '12th',
  graduation_year: 2025,
  high_school: 'Westside High',
  homeState: 'TX',
  careerPath: 'pre-med',
  major: ['Biology', 'Chemistry']
};

// Progressive save works
const result = StorageHelper.saveProfile(partialData);
console.log(result);
// Output: { success: true, errors: [] }

// User returns later, data is restored
const restored = StorageHelper.loadProfile();
console.log(restored);
// Output: Partial data + defaults for Step 2 & 3 fields

// User can continue from Step 2
formData = restored;
formData.gpa = 3.9;
formData.testType = 'ACT';
formData.actScore = 34;

// Save continues to work
StorageHelper.saveProfile(formData);
```

### Edge Case C: Maximum Values & Boundary Testing

```javascript
// User enters maximum allowed values
formData.full_name = 'A'.repeat(100);        // Max 100 chars
formData.major = [                           // Max 5 majors
  'Biology',
  'Chemistry',
  'Physics',
  'Mathematics',
  'Computer Science'
];
formData.locationPreferences = [             // Max 5 regions
  'Northeast',
  'Southeast',
  'Midwest',
  'Southwest',
  'West'
];
formData.gpa = 4.0;                          // Max GPA
formData.satScore = 1600;                    // Max SAT
formData.budget = 100000;                    // Max budget

// All validate successfully
const errors = validateForm(formData);
console.log(Object.keys(errors).length);
// Output: 0 (no errors - all within limits!)

// Edge boundaries
console.log(validateField('gpa', 4.0, formData));    // Valid
console.log(validateField('gpa', 4.1, formData));    // Invalid

console.log(validateField('satScore', 1600, formData)); // Valid
console.log(validateField('satScore', 1601, formData)); // Invalid
```

### Edge Case D: Data Compression (Large Dataset)

```javascript
// User has large school list from previous searches
const largeData = {
  searchHistory: Array(500).fill({
    school: 'University Name',
    description: 'A'.repeat(200),
    programs: ['Program 1', 'Program 2', 'Program 3'],
    stats: { tuition: 50000, acceptance: 45 }
  })
};

// Check size
const jsonSize = JSON.stringify(largeData).length;
console.log(`Original size: ${jsonSize} bytes`);
// Output: Original size: 135000 bytes (>10KB threshold)

// Save triggers automatic compression
StorageHelper.save('search-history', largeData);

// Check compression stats
const info = StorageHelper.getCompressionInfo('search-history');
console.log(info);
// Output:
// {
//   originalSize: 135000,
//   compressedSize: 45000,
//   compressionRatio: 0.33,
//   isCompressed: true
// }
// Saved 90KB!

// Load automatically decompresses
const loaded = StorageHelper.load('search-history');
console.log(loaded.searchHistory.length);
// Output: 500 (all data intact!)
```

### Edge Case E: Special Characters in Names

```javascript
// Valid names with hyphens, apostrophes, spaces
const validNames = [
  "Mary-Jane O'Connor",
  "Jean-Pierre Dubois",
  "D'Angelo Williams",
  "Mary Anne Smith-Johnson"
];

validNames.forEach(name => {
  const error = validateField('full_name', name, formData);
  console.log(`"${name}": ${error || 'VALID'}`);
});
// Output:
// "Mary-Jane O'Connor": VALID
// "Jean-Pierre Dubois": VALID
// "D'Angelo Williams": VALID
// "Mary Anne Smith-Johnson": VALID

// Invalid names with numbers/symbols
const invalidNames = [
  "John123",
  "Jane@Doe",
  "Bob#Smith",
  "Alice$Jones"
];

invalidNames.forEach(name => {
  const error = validateField('full_name', name, formData);
  console.log(`"${name}": ${error}`);
});
// Output:
// "John123": Please enter your full name (2-100 characters, letters only)
// "Jane@Doe": Please enter your full name (2-100 characters, letters only)
// "Bob#Smith": Please enter your full name (2-100 characters, letters only)
// "Alice$Jones": Please enter your full name (2-100 characters, letters only)
```

---

## 4. Integration Example: Complete User Flow with UI

```javascript
// React Component Example (conceptual - will build in Phase 2)
import { useState, useEffect } from 'react';
import { validateField, validateStep, isStepValid } from './utils/validation';
import { StorageHelper } from './utils/storage';
import { initialFormData } from './types/ProfileForm.types';

function ProfileWizard() {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState(initialFormData);
  const [errors, setErrors] = useState({});

  // Load saved progress on mount
  useEffect(() => {
    const saved = StorageHelper.loadProfile();
    if (saved) {
      setFormData(saved);
      console.log('📦 Restored progress from localStorage');
    }
  }, []);

  // Progressive save on every change
  const handleChange = (field, value) => {
    const newData = { ...formData, [field]: value };
    setFormData(newData);

    // Real-time validation
    const error = validateField(field, value, newData);
    setErrors(prev => ({
      ...prev,
      [field]: error
    }));

    // Auto-save (debounced in real implementation)
    StorageHelper.saveProfile(newData);
    console.log('💾 Auto-saved progress');
  };

  const handleNext = () => {
    // Validate current step
    const stepErrors = validateStep(currentStep, formData);

    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      console.log('❌ Validation failed:', stepErrors);
      return;
    }

    console.log('✅ Step', currentStep, 'validated');
    setCurrentStep(currentStep + 1);
  };

  const handleSubmit = async () => {
    // Final validation
    const allErrors = validateForm(formData);

    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors);
      console.log('❌ Form has errors:', allErrors);
      return;
    }

    // Save final profile
    const result = StorageHelper.saveProfile(formData);

    if (result.success) {
      console.log('✅ Profile complete!');
      console.log('🎯 Starting school matching...');

      // Navigate to results page with real data
      // Matching algorithm now has complete profile!
      window.location.href = '/results';
    } else {
      console.log('❌ Save failed:', result.errors);
    }
  };

  // Check if can proceed to next step
  const canProceed = isStepValid(currentStep, formData);

  return (
    <div className="wizard">
      <ProgressBar currentStep={currentStep} />

      {currentStep === 1 && (
        <Step1BasicInfo
          data={formData}
          onChange={handleChange}
          onNext={handleNext}
          errors={errors}
        />
      )}

      {currentStep === 2 && (
        <Step2Academic
          data={formData}
          onChange={handleChange}
          onNext={handleNext}
          onBack={() => setCurrentStep(1)}
          errors={errors}
        />
      )}

      {currentStep === 3 && (
        <Step3Preferences
          data={formData}
          onChange={handleChange}
          onSubmit={handleSubmit}
          onBack={() => setCurrentStep(2)}
          errors={errors}
        />
      )}

      <button
        onClick={handleNext}
        disabled={!canProceed}
      >
        {canProceed ? 'Next →' : 'Please fix errors'}
      </button>
    </div>
  );
}
```

---

## 5. Real-World Scenario: Complete Journey

### Timeline: Sarah's Complete Profile Creation

**Day 1 - Monday Morning (10:00 AM)**
```javascript
// Sarah starts profile on her laptop
// Fills Step 1, gets interrupted by class
formData.full_name = 'Sarah Johnson';
formData.grade = '11th';
// ... partial data

StorageHelper.saveProfile(formData);
// ✅ Saved to localStorage
```

**Day 1 - Monday Evening (6:00 PM)**
```javascript
// Sarah returns on different browser (no localStorage sync)
// Starts fresh, fills completely
// ...complete Step 1, Step 2, Step 3

StorageHelper.saveProfile(completeData);
// ✅ Complete profile saved
```

**Day 2 - Tuesday (2:00 PM)**
```javascript
// Sarah wants to update her SAT score (improved!)
const profile = StorageHelper.loadProfile();
profile.satScore = 1480;  // Up from 1450!

StorageHelper.saveProfile(profile);
// ✅ Updated profile

// Re-run matching with better score
const newMatches = matchSchools(profile);
// 🎯 Better matches with higher SAT score!
```

**Week 2 - Sarah's Friend Mike (Alpha Version User)**
```javascript
// Mike used alpha version 6 months ago
// His old data in localStorage (v1 schema)
const version = StorageHelper.detectSchemaVersion('profile');
// version = 1

// App automatically migrates
const migratedProfile = StorageHelper.migrateProfile();
// ✅ All old data preserved + new fields added with defaults

// Mike fills missing fields
migratedProfile.careerPath = 'business';
migratedProfile.major = ['Finance', 'Economics'];

StorageHelper.saveProfile(migratedProfile);
// ✅ Now on v2 schema, fully functional!
```

---

## Summary: Why This Architecture Works

### For Happy Path ✅
- **Progressive saving** means no data loss
- **Real-time validation** guides user immediately
- **Type safety** prevents runtime errors
- **Complete profile** enables accurate matching

### For Unhappy Path ❌
- **Comprehensive validation** catches all errors before submission
- **User-friendly messages** explain what's wrong
- **Conditional logic** adapts to user choices (SAT vs ACT)
- **Storage limits** monitored and reported

### For Edge Cases 🔍
- **Schema migration** handles old users seamlessly
- **Partial data** supported for progressive completion
- **Compression** handles large datasets efficiently
- **Boundary testing** ensures all limits work correctly

### Result: Robust, User-Friendly System
```
Data Flow: User Input → Validation → Storage → Matching
          ↓            ↓             ↓          ↓
          ✅ Real-time ✅ Safe       ✅ Persists ✅ Personalized
          ✅ Guided    ✅ Typed      ✅ Migrates ✅ Accurate
          ✅ Flexible  ✅ Tested     ✅ Compressed ✅ Relevant
```
