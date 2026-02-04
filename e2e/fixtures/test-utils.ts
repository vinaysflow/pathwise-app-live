import { test as base, expect } from '@playwright/test';

// Extend base test with custom fixtures
export const test = base.extend<{
  studentProfile: {
    setProfile: (profile: any) => Promise<void>;
    clearProfile: () => Promise<void>;
  };
}>({
  studentProfile: async ({ page }, use) => {
    const setProfile = async (profile: any) => {
      await page.goto('/');
      await page.evaluate((p) => {
        const defaultProfile = {
          grade: '11th',
          state: 'CA',
          residency_country: 'US',
          residency_region: null,
          gpa_range: { min: 3.5, max: 3.9, display: '3.5-3.9' },
          test_score_range: { min: 1200, max: 1390, display: '1200-1390 SAT' },
          budget: 'medium',
          interests: ['tech'],
          profile_complete: true,
          quick_profile: true,
          _schemaVersion: 2,
        };
        const mergedProfile = {
          ...defaultProfile,
          ...p,
          profile_complete: p?.profile_complete ?? true,
          quick_profile: p?.quick_profile ?? true,
        };
        localStorage.setItem('pathwise-profile', JSON.stringify(mergedProfile));
      }, profile);
    };
    
    const clearProfile = async () => {
      await page.goto('/');
      await page.evaluate(() => {
        localStorage.clear();
        sessionStorage.clear();
      });
    };
    
    await use({ setProfile, clearProfile });
  },
});

export { expect };

// Common test data
export const testProfiles = {
  strongCSStudent: {
    grade: '11th',
    state: 'CA',
    residency_country: 'US',
    gpa_range: { min: 4.0, max: 4.0, display: '4.0+' },
    test_score_range: { min: 1500, max: 1600, display: '1400+ SAT' },
    budget: 'high',
    interests: ['tech'],
  },
  averageStudent: {
    grade: '11th',
    state: 'NY',
    residency_country: 'US',
    gpa_range: { min: 3.0, max: 3.4, display: '3.0-3.4' },
    test_score_range: { min: 1000, max: 1190, display: '1000-1190 SAT' },
    budget: 'medium',
    interests: ['business'],
  },
  indiaStudent: {
    grade: '11th',
    residency_country: 'India',
    residency_region: 'Maharashtra',
    gpa_range: { min: 3.6, max: 3.9, display: '3.5-3.9' },
    test_score_range: { min: 1200, max: 1390, display: '1200-1390 SAT' },
    budget: 'medium',
    interests: ['tech'],
  },
  freshman: {
    grade: '9th',
    residency_country: 'US',
    state: 'TX',
    gpa_range: { min: null, max: null, display: 'No GPA yet' },
    test_score_range: { min: null, max: null, display: 'Not taken yet' },
    budget: 'medium',
    interests: ['science'],
  },
};
