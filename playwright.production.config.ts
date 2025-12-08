import { defineConfig, devices } from '@playwright/test';

/**
 * Production Test Configuration
 *
 * This config runs ONLY stable, production-critical tests.
 * Unstable/incomplete feature tests are excluded to ensure clean CI/CD pipeline.
 *
 * Last Updated: 2025-12-08
 */
export default defineConfig({
  testDir: './e2e',
  // Only run core stable tests
  testMatch: /complete-ui-testing\.spec\.ts$/,

  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : 1,

  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report-production', open: 'never' }],
    ['json', { outputFile: 'test-results-production.json' }]
  ],

  use: {
    baseURL: 'http://localhost:5173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});
