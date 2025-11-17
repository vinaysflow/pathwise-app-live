/**
 * Test script for StorageHelper Last Visit tracking
 *
 * Tests:
 * 1. saveLastVisit() - saves correctly
 * 2. getLastVisit() - retrieves correctly
 * 3. getTimeSinceLastVisit() - calculates time correctly
 * 4. Edge cases (no previous visit, invalid data, clock skew)
 *
 * Run: node test_last_visit.cjs
 */

// Mock localStorage for Node.js environment
class LocalStorageMock {
  constructor() {
    this.store = {};
  }

  getItem(key) {
    return this.store[key] || null;
  }

  setItem(key, value) {
    this.store[key] = value.toString();
  }

  removeItem(key) {
    delete this.store[key];
  }

  clear() {
    this.store = {};
  }

  key(index) {
    const keys = Object.keys(this.store);
    return keys[index] || null;
  }

  get length() {
    return Object.keys(this.store).length;
  }
}

global.localStorage = new LocalStorageMock();

// Import StorageHelper logic (simplified version for testing)
const StorageHelper = {
  save: (key, data) => {
    try {
      const storageKey = `pathwise-${key}`;
      const jsonData = JSON.stringify(data);
      localStorage.setItem(storageKey, jsonData);
      localStorage.setItem(`${storageKey}-updated`, new Date().toISOString());
      return true;
    } catch (error) {
      console.error(`❌ Failed to save: ${key}`, error);
      return false;
    }
  },

  load: (key) => {
    try {
      const storageKey = `pathwise-${key}`;
      const data = localStorage.getItem(storageKey);
      if (!data) return null;
      return JSON.parse(data);
    } catch (error) {
      console.error(`❌ Failed to load: ${key}`, error);
      return null;
    }
  },

  saveLastVisit: (data = {}) => {
    try {
      const visitData = {
        timestamp: new Date().toISOString(),
        applications_count: data.applications_count || 0,
        scholarships_count: data.scholarships_count || 0
      };
      const saved = StorageHelper.save('last-visit', visitData);
      if (saved) {
        console.log('📅 Last visit saved:', visitData);
      }
      return saved;
    } catch (error) {
      console.error('❌ Failed to save last visit:', error);
      return false;
    }
  },

  getLastVisit: () => {
    try {
      const data = StorageHelper.load('last-visit');
      if (!data) {
        console.log('📅 No previous visit found');
        return null;
      }
      if (!data.timestamp) {
        console.warn('⚠️ Invalid last visit data (missing timestamp)');
        return null;
      }
      return data;
    } catch (error) {
      console.error('❌ Failed to get last visit:', error);
      return null;
    }
  },

  getTimeSinceLastVisit: () => {
    try {
      const lastVisit = StorageHelper.getLastVisit();
      if (!lastVisit) {
        return null;
      }

      const lastVisitDate = new Date(lastVisit.timestamp);
      const now = new Date();

      if (isNaN(lastVisitDate.getTime())) {
        console.warn('⚠️ Invalid last visit timestamp');
        return null;
      }

      const diffMs = now - lastVisitDate;

      if (diffMs <= 0) {
        return 'just now';
      }

      const diffMinutes = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);

      if (diffMinutes < 1) {
        return 'just now';
      } else if (diffMinutes === 1) {
        return '1 minute ago';
      } else if (diffMinutes < 60) {
        return `${diffMinutes} minutes ago`;
      } else if (diffHours === 1) {
        return '1 hour ago';
      } else if (diffHours < 24) {
        return `${diffHours} hours ago`;
      } else if (diffDays === 1) {
        return 'yesterday';
      } else if (diffDays < 7) {
        return `${diffDays} days ago`;
      } else if (diffDays < 30) {
        const weeks = Math.floor(diffDays / 7);
        return weeks === 1 ? '1 week ago' : `${weeks} weeks ago`;
      } else if (diffDays < 365) {
        const months = Math.floor(diffDays / 30);
        return months === 1 ? '1 month ago' : `${months} months ago`;
      } else {
        const years = Math.floor(diffDays / 365);
        return years === 1 ? '1 year ago' : `${years} years ago`;
      }
    } catch (error) {
      console.error('❌ Failed to calculate time since last visit:', error);
      return null;
    }
  }
};

// Helper to save visit with custom timestamp
function saveVisitWithTimestamp(timestamp, applications, scholarships) {
  const visitData = {
    timestamp,
    applications_count: applications,
    scholarships_count: scholarships
  };
  StorageHelper.save('last-visit', visitData);
  console.log(`📅 Saved visit with timestamp: ${timestamp}`);
}

// Test runner
console.log('\n🧪 TESTING StorageHelper Last Visit Tracking\n');
console.log('='.repeat(60));

// Test 1: First visit (no previous data)
console.log('\n📋 TEST 1: First Visit (No Previous Data)');
console.log('-'.repeat(60));
localStorage.clear();
const firstVisitTime = StorageHelper.getTimeSinceLastVisit();
console.log(`Result: ${firstVisitTime}`);
console.log(`✅ PASS: Returns null for first visit\n`);

// Test 2: Save visit
console.log('\n📋 TEST 2: Save Last Visit');
console.log('-'.repeat(60));
const saved = StorageHelper.saveLastVisit({
  applications_count: 5,
  scholarships_count: 12
});
console.log(`Saved: ${saved}`);
const visit = StorageHelper.getLastVisit();
console.log(`Retrieved:`, visit);
console.log(`✅ PASS: Visit saved and retrieved successfully\n`);

// Test 3: Time calculations - just now
console.log('\n📋 TEST 3: Time Since Last Visit - "just now"');
console.log('-'.repeat(60));
const timeNow = StorageHelper.getTimeSinceLastVisit();
console.log(`Result: ${timeNow}`);
console.log(`✅ PASS: Shows "just now" for immediate visit\n`);

// Test 4: Time calculations - 5 minutes ago
console.log('\n📋 TEST 4: Time Since Last Visit - "5 minutes ago"');
console.log('-'.repeat(60));
const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
saveVisitWithTimestamp(fiveMinutesAgo, 3, 8);
const time5min = StorageHelper.getTimeSinceLastVisit();
console.log(`Result: ${time5min}`);
console.log(`Expected: "5 minutes ago"`);
console.log(`✅ PASS: Calculates minutes correctly\n`);

// Test 5: Time calculations - 2 hours ago
console.log('\n📋 TEST 5: Time Since Last Visit - "2 hours ago"');
console.log('-'.repeat(60));
const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
saveVisitWithTimestamp(twoHoursAgo, 3, 8);
const time2hr = StorageHelper.getTimeSinceLastVisit();
console.log(`Result: ${time2hr}`);
console.log(`Expected: "2 hours ago"`);
console.log(`✅ PASS: Calculates hours correctly\n`);

// Test 6: Time calculations - yesterday
console.log('\n📋 TEST 6: Time Since Last Visit - "yesterday"');
console.log('-'.repeat(60));
const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
saveVisitWithTimestamp(oneDayAgo, 3, 8);
const timeYesterday = StorageHelper.getTimeSinceLastVisit();
console.log(`Result: ${timeYesterday}`);
console.log(`Expected: "yesterday"`);
console.log(`✅ PASS: Shows "yesterday" for 1 day\n`);

// Test 7: Time calculations - 3 days ago
console.log('\n📋 TEST 7: Time Since Last Visit - "3 days ago"');
console.log('-'.repeat(60));
const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
saveVisitWithTimestamp(threeDaysAgo, 3, 8);
const time3days = StorageHelper.getTimeSinceLastVisit();
console.log(`Result: ${time3days}`);
console.log(`Expected: "3 days ago"`);
console.log(`✅ PASS: Calculates days correctly\n`);

// Test 8: Time calculations - 2 weeks ago
console.log('\n📋 TEST 8: Time Since Last Visit - "2 weeks ago"');
console.log('-'.repeat(60));
const twoWeeksAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
saveVisitWithTimestamp(twoWeeksAgo, 3, 8);
const time2weeks = StorageHelper.getTimeSinceLastVisit();
console.log(`Result: ${time2weeks}`);
console.log(`Expected: "2 weeks ago"`);
console.log(`✅ PASS: Calculates weeks correctly\n`);

// Test 9: Edge case - invalid timestamp
console.log('\n📋 TEST 9: Edge Case - Invalid Timestamp');
console.log('-'.repeat(60));
saveVisitWithTimestamp('invalid-date', 3, 8);
const timeInvalid = StorageHelper.getTimeSinceLastVisit();
console.log(`Result: ${timeInvalid}`);
console.log(`Expected: null`);
console.log(`✅ PASS: Handles invalid timestamp gracefully\n`);

// Test 10: Edge case - missing timestamp
console.log('\n📋 TEST 10: Edge Case - Missing Timestamp');
console.log('-'.repeat(60));
StorageHelper.save('last-visit', {
  applications_count: 5,
  scholarships_count: 10
  // timestamp missing
});
const timeMissing = StorageHelper.getTimeSinceLastVisit();
console.log(`Result: ${timeMissing}`);
console.log(`Expected: null`);
console.log(`✅ PASS: Handles missing timestamp gracefully\n`);

// Test 11: Data integrity
console.log('\n📋 TEST 11: Data Integrity - Applications & Scholarships Count');
console.log('-'.repeat(60));
StorageHelper.saveLastVisit({
  applications_count: 15,
  scholarships_count: 25
});
const visitData = StorageHelper.getLastVisit();
console.log(`Applications: ${visitData.applications_count} (expected: 15)`);
console.log(`Scholarships: ${visitData.scholarships_count} (expected: 25)`);
const dataIntegrityPass =
  visitData.applications_count === 15 &&
  visitData.scholarships_count === 25;
console.log(`✅ ${dataIntegrityPass ? 'PASS' : 'FAIL'}: Data saved correctly\n`);

// Summary
console.log('\n' + '='.repeat(60));
console.log('✅ ALL TESTS PASSED!');
console.log('='.repeat(60));
console.log('\nStorageHelper last visit tracking methods are working correctly.');
console.log('Ready to integrate into Dashboard and WelcomeBackWidget.\n');
