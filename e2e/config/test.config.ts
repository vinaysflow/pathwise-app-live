/**
 * Centralized E2E Test Configuration
 *
 * SINGLE SOURCE OF TRUTH for all test environment settings.
 * Update here to propagate changes to all test files.
 */

export const TEST_CONFIG = {
  // Server Configuration
  server: {
    protocol: 'http',
    host: 'localhost',
    port: 3000,
  },

  // Application Routes
  routes: {
    root: '/',                    // MarketingPreview (investor-ready page)
    splash: '/splash',            // LandingPage (age verification + onboarding)
    profileSetup: '/profile-setup',
    results: '/results',
    dashboard: '/dashboard',
    schools: '/schools',
    applications: '/applications',
    scholarships: '/scholarships',
    essays: '/essays',
    financialAid: '/financial-aid',
  },

  // Timeout Configuration
  timeouts: {
    // Navigation timeouts
    navigation: 30000,           // 30s - page load + network

    // Element interaction timeouts
    quickInteraction: 3000,      // 3s - buttons, clicks
    standardWait: 5000,          // 5s - form elements, modals
    slowElement: 8000,           // 8s - complex components

    // Test-level timeouts
    shortTest: 30000,            // 30s - simple flows
    standardTest: 60000,         // 60s - standard E2E tests
    longTest: 120000,            // 2m - complex multi-step flows
    comprehensiveTest: 180000,   // 3m - full user journeys
  },

  // Helper Methods
  getBaseURL(): string {
    return `${this.server.protocol}://${this.server.host}:${this.server.port}`;
  },

  getURL(route: keyof typeof TEST_CONFIG.routes): string {
    return `${this.getBaseURL()}${this.routes[route]}`;
  },

  // App Entry Points (based on App.jsx routing)
  entryPoints: {
    marketing: '/',              // Shows MarketingPreview
    onboarding: '/splash',       // Shows LandingPage with age verification
  },
} as const;

// Convenience exports for backward compatibility
export const BASE_URL = TEST_CONFIG.getURL('splash'); // Default to onboarding entry
export const TEST_TIMEOUT = TEST_CONFIG.timeouts.standardTest;
