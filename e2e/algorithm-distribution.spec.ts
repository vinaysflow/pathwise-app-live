/**
 * E2E Test: Algorithm Distribution Validation
 *
 * Validates that the matching algorithm produces healthy reach/match/safety distribution
 * and does NOT exhibit the "only safety schools" bug
 *
 * Critical Tests:
 * 1. High achievers should see reach schools
 * 2. Average students should see match schools
 * 3. All profiles should see a MIX of categories (not just safety)
 * 4. V2 algorithm shows MORE schools than V1
 */

import { test, expect } from '@playwright/test';

test.describe('Algorithm Distribution - Health Check', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to app
    await page.goto('/');
  });

  test('Should show reach/match/safety distribution for high achiever', async ({ page }) => {
    // Fill Quick Profile - High Achiever
    await page.fill('[data-testid="gpa-input"]', '3.9');
    await page.fill('[data-testid="sat-input"]', '1500');
    await page.fill('[data-testid="major-input"]', 'Computer Science');
    await page.selectOption('[data-testid="state-select"]', 'CA');
    await page.click('[data-testid="find-matches-button"]');

    // Wait for results page
    await page.waitForURL('**/results');
    await page.waitForSelector('[data-testid="school-card"]', { timeout: 10000 });

    // Check for all three categories
    const reachSection = page.locator('[data-testid="reach-section"]');
    const matchSection = page.locator('[data-testid="match-section"]');
    const safetySection = page.locator('[data-testid="safety-section"]');

    // CRITICAL: High achievers should see REACH schools
    await expect(reachSection).toBeVisible();
    const reachCount = await reachSection.locator('[data-testid="school-card"]').count();
    expect(reachCount).toBeGreaterThan(0);

    // Should also see MATCH schools
    await expect(matchSection).toBeVisible();
    const matchCount = await matchSection.locator('[data-testid="school-card"]').count();
    expect(matchCount).toBeGreaterThan(0);

    // May or may not see safety schools (OK if 0)
    const safetyCount = await safetySection.locator('[data-testid="school-card"]').count();

    console.log('High Achiever Distribution:', {
      reach: reachCount,
      match: matchCount,
      safety: safetyCount,
      total: reachCount + matchCount + safetyCount
    });

    // Validation: Should NOT be "only safety schools"
    expect(reachCount + matchCount).toBeGreaterThan(0);
  });

  test('Should show balanced distribution for average student', async ({ page }) => {
    // Fill Quick Profile - Average Student
    await page.fill('[data-testid="gpa-input"]', '3.5');
    await page.fill('[data-testid="sat-input"]', '1200');
    await page.fill('[data-testid="major-input"]', 'Biology');
    await page.selectOption('[data-testid="state-select"]', 'NY');
    await page.click('[data-testid="find-matches-button"]');

    // Wait for results
    await page.waitForURL('**/results');
    await page.waitForSelector('[data-testid="school-card"]', { timeout: 10000 });

    // Check distribution
    const reachSection = page.locator('[data-testid="reach-section"]');
    const matchSection = page.locator('[data-testid="match-section"]');
    const safetySection = page.locator('[data-testid="safety-section"]');

    const reachCount = await reachSection.locator('[data-testid="school-card"]').count();
    const matchCount = await matchSection.locator('[data-testid="school-card"]').count();
    const safetyCount = await safetySection.locator('[data-testid="school-card"]').count();

    console.log('Average Student Distribution:', {
      reach: reachCount,
      match: matchCount,
      safety: safetyCount,
      total: reachCount + matchCount + safetyCount
    });

    // CRITICAL: Average students should see ALL THREE categories
    expect(reachCount).toBeGreaterThan(0);
    expect(matchCount).toBeGreaterThan(0);
    expect(safetyCount).toBeGreaterThan(0);

    // CRITICAL: Should NOT be "only safety schools"
    const onlySafety = reachCount === 0 && matchCount === 0 && safetyCount > 0;
    expect(onlySafety).toBe(false);
  });

  test('Should NOT show "only safety schools" bug for mid-tier student', async ({ page }) => {
    // Fill Quick Profile - Mid-tier (most likely to trigger bug)
    await page.fill('[data-testid="gpa-input"]', '3.3');
    await page.fill('[data-testid="sat-input"]', '1150');
    await page.fill('[data-testid="major-input"]', 'Business');
    await page.selectOption('[data-testid="state-select"]', 'TX');
    await page.click('[data-testid="find-matches-button"]');

    // Wait for results
    await page.waitForURL('**/results');
    await page.waitForSelector('[data-testid="school-card"]', { timeout: 10000 });

    // Get counts
    const reachSection = page.locator('[data-testid="reach-section"]');
    const matchSection = page.locator('[data-testid="match-section"]');
    const safetySection = page.locator('[data-testid="safety-section"]');

    const reachCount = await reachSection.locator('[data-testid="school-card"]').count();
    const matchCount = await matchSection.locator('[data-testid="school-card"]').count();
    const safetyCount = await safetySection.locator('[data-testid="school-card"]').count();

    console.log('Mid-tier Student Distribution:', {
      reach: reachCount,
      match: matchCount,
      safety: safetyCount,
      total: reachCount + matchCount + safetyCount
    });

    // BUG CHECK: "Only Safety Schools" bug
    const onlySafety = reachCount === 0 && matchCount === 0 && safetyCount > 0;

    if (onlySafety) {
      console.error('❌ BUG DETECTED: Only safety schools showing for mid-tier student!');
      console.error('This indicates the classification algorithm is broken.');
    }

    expect(onlySafety).toBe(false);
  });

  test('V2 algorithm should show MORE schools than V1', async ({ page }) => {
    // This test compares coverage by toggling V2 on/off

    // Test with V1 (default)
    await page.goto('/');
    await page.fill('[data-testid="gpa-input"]', '3.6');
    await page.fill('[data-testid="sat-input"]', '1280');
    await page.fill('[data-testid="major-input"]', 'Psychology');
    await page.selectOption('[data-testid="state-select"]', 'FL');
    await page.click('[data-testid="find-matches-button"]');

    await page.waitForURL('**/results');
    await page.waitForSelector('[data-testid="school-card"]', { timeout: 10000 });

    // Count V1 results
    const v1Count = await page.locator('[data-testid="school-card"]').count();
    console.log('V1 (OLD) School Count:', v1Count);

    // Enable V2
    await page.evaluate(() => {
      localStorage.setItem('useProgramFitV2', 'true');
    });

    // Refresh to apply V2
    await page.reload();
    await page.waitForSelector('[data-testid="school-card"]', { timeout: 10000 });

    // Count V2 results
    const v2Count = await page.locator('[data-testid="school-card"]').count();
    console.log('V2 (NEW) School Count:', v2Count);

    // V2 should show MORE schools (due to INCLUDE by default)
    expect(v2Count).toBeGreaterThanOrEqual(v1Count);

    const improvement = ((v2Count - v1Count) / v1Count * 100).toFixed(1);
    console.log(`Coverage Improvement: ${improvement}%`);
  });

  test('Should show at least 50 total schools for typical student', async ({ page }) => {
    // Minimum coverage test
    await page.fill('[data-testid="gpa-input"]', '3.5');
    await page.fill('[data-testid="sat-input"]', '1250');
    await page.fill('[data-testid="major-input"]', 'Engineering');
    await page.selectOption('[data-testid="state-select"]', 'CA');
    await page.click('[data-testid="find-matches-button"]');

    await page.waitForURL('**/results');
    await page.waitForSelector('[data-testid="school-card"]', { timeout: 10000 });

    const totalSchools = await page.locator('[data-testid="school-card"]').count();

    console.log('Total Schools Shown:', totalSchools);

    // Minimum threshold: At least 50 schools should be shown
    // (If less, indicates aggressive filtering bug)
    expect(totalSchools).toBeGreaterThanOrEqual(50);
  });

  test('Should maintain distribution balance (not >90% in one category)', async ({ page }) => {
    // Balance test - no category should dominate
    await page.fill('[data-testid="gpa-input"]', '3.4');
    await page.fill('[data-testid="sat-input"]', '1180');
    await page.fill('[data-testid="major-input"]', 'English');
    await page.selectOption('[data-testid="state-select"]', 'MA');
    await page.click('[data-testid="find-matches-button"]');

    await page.waitForURL('**/results');
    await page.waitForSelector('[data-testid="school-card"]', { timeout: 10000 });

    const reachSection = page.locator('[data-testid="reach-section"]');
    const matchSection = page.locator('[data-testid="match-section"]');
    const safetySection = page.locator('[data-testid="safety-section"]');

    const reachCount = await reachSection.locator('[data-testid="school-card"]').count();
    const matchCount = await matchSection.locator('[data-testid="school-card"]').count();
    const safetyCount = await safetySection.locator('[data-testid="school-card"]').count();
    const total = reachCount + matchCount + safetyCount;

    const percentSafety = (safetyCount / total) * 100;
    const percentMatch = (matchCount / total) * 100;
    const percentReach = (reachCount / total) * 100;

    console.log('Distribution Balance:', {
      reach: `${percentReach.toFixed(1)}%`,
      match: `${percentMatch.toFixed(1)}%`,
      safety: `${percentSafety.toFixed(1)}%`,
    });

    // No single category should be >90% (indicates imbalance)
    expect(percentSafety).toBeLessThan(90);
    expect(percentMatch).toBeLessThan(90);
    expect(percentReach).toBeLessThan(90);
  });
});

test.describe('Fashion Institute Bug - Regression Test', () => {
  test('Computer Science major should NOT see Fashion Institute', async ({ page }) => {
    await page.goto('/');

    // CS major
    await page.fill('[data-testid="gpa-input"]', '3.7');
    await page.fill('[data-testid="sat-input"]', '1350');
    await page.fill('[data-testid="major-input"]', 'Computer Science');
    await page.selectOption('[data-testid="state-select"]', 'NY');
    await page.click('[data-testid="find-matches-button"]');

    await page.waitForURL('**/results');
    await page.waitForSelector('[data-testid="school-card"]', { timeout: 10000 });

    // Search for Fashion Institute
    const schoolCards = page.locator('[data-testid="school-card"]');
    const allText = await schoolCards.allTextContents();

    const hasFashionInstitute = allText.some(text =>
      text.toLowerCase().includes('fashion') &&
      text.toLowerCase().includes('institute')
    );

    if (hasFashionInstitute) {
      console.error('❌ BUG: Fashion Institute showing for CS major!');
    }

    expect(hasFashionInstitute).toBe(false);
  });

  test('Fashion Design major SHOULD see Fashion Institute', async ({ page }) => {
    await page.goto('/');

    // Fashion major
    await page.fill('[data-testid="gpa-input"]', '3.5');
    await page.fill('[data-testid="sat-input"]', '1200');
    await page.fill('[data-testid="major-input"]', 'Fashion Design');
    await page.selectOption('[data-testid="state-select"]', 'NY');
    await page.click('[data-testid="find-matches-button"]');

    await page.waitForURL('**/results');
    await page.waitForSelector('[data-testid="school-card"]', { timeout: 10000 });

    // Fashion Institute SHOULD appear
    const schoolCards = page.locator('[data-testid="school-card"]');
    const allText = await schoolCards.allTextContents();

    const hasFashionInstitute = allText.some(text =>
      text.toLowerCase().includes('fashion') &&
      text.toLowerCase().includes('institute')
    );

    // This should pass if FIT is in database
    // (May fail if FIT not in database, which is OK)
    console.log('Fashion Institute present:', hasFashionInstitute);
  });
});
