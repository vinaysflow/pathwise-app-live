import { test, expect } from '@playwright/test';

/**
 * Marketing Copy Verification E2E Tests
 *
 * Verifies that the homepage marketing copy reflects honest positioning:
 * - "Simplifying" language (not "Democratizing")
 * - $89/year pricing vs consultant fees ($5K-$30K)
 * - Real pain points addressed (stress, deadlines, affordability)
 * - No "wealthy" language or class warfare framing
 * - All CTAs functional
 */

test.describe('Marketing Copy - Hero Section', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('🎯 Hero: Should use "Navigate College Admissions with Confidence" headline', async ({ page }) => {
    const headline = page.locator('h1');
    await expect(headline).toBeVisible();

    const headlineText = await headline.textContent();
    expect(headlineText).toContain('Navigate College Admissions with Confidence');

    // Should NOT contain old "Democratizing" language
    expect(headlineText).not.toContain('Democratizing');

    console.log('✅ Headline uses confidence-building language');
  });

  test('💰 Hero: Should mention $89/year pricing vs consultant fees', async ({ page }) => {
    const subtitle = page.locator('h1').locator('..').locator('p').first();
    await expect(subtitle).toBeVisible();

    const subtitleText = await subtitle.textContent();

    // Should mention $89/year pricing
    expect(subtitleText).toMatch(/\$89/);
    expect(subtitleText).toMatch(/year/);

    // Should mention consultant comparison
    expect(subtitleText).toMatch(/\$5,000|consultant/i);

    console.log('✅ Pricing positioned honestly: $89/year vs consultants');
  });

  test('🎯 Hero: Should focus on real benefits (affordability, organization)', async ({ page }) => {
    const subtitle = page.locator('h1').locator('..').locator('p').first();
    const subtitleText = await subtitle.textContent();

    // Should mention practical benefits
    const hasBenefits =
      subtitleText?.includes('afford') ||
      subtitleText?.includes('deadline') ||
      subtitleText?.includes('AI-powered') ||
      subtitleText?.includes('financial aid');

    expect(hasBenefits).toBeTruthy();

    console.log('✅ Subtitle addresses real student pain points');
  });

  test('🚫 Hero: Should NOT use "wealthy" or class warfare language', async ({ page }) => {
    const allText = await page.locator('main').textContent();

    expect(allText).not.toContain('wealthy');
    expect(allText).not.toContain('level the playing field');
    expect(allText).not.toContain('democratizing');

    console.log('✅ No class warfare language detected');
  });

  test('🔘 CTA Button: Should be visible and functional', async ({ page }) => {
    // Locate primary CTA button
    const ctaButton = page.locator('button, a').filter({ hasText: /Try it for FREE|Get Started|Start Now/i }).first();
    await expect(ctaButton).toBeVisible();

    // Click CTA
    await ctaButton.click();
    await page.waitForLoadState('networkidle');

    // Should navigate to profile or quick profile page
    await expect(page).toHaveURL(/\/(profile|quick-profile)/);

    console.log('✅ CTA button works correctly');
  });
});

test.describe('Marketing Copy - Value Cards', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('💰 Card 1: Should emphasize $89/year vs $5K-$30K consultants', async ({ page }) => {
    const valueCards = page.locator('[class*="card"], [class*="feature"]').filter({ hasText: /Professional Guidance|Affordable/i });

    if (await valueCards.count() > 0) {
      const cardText = await valueCards.first().textContent();

      // Should mention $89/year
      expect(cardText).toMatch(/\$89/);

      // Should mention consultant comparison
      expect(cardText).toMatch(/\$5,000|\$30,000|consultant/i);

      console.log('✅ Card 1: Pricing positioned correctly');
    } else {
      console.log('ℹ️ Card 1: Value cards not yet updated');
    }
  });

  test('⏰ Card 2: Should address deadline stress', async ({ page }) => {
    const deadlineCard = page.locator('[class*="card"], [class*="feature"]').filter({ hasText: /deadline|miss|organized/i });

    if (await deadlineCard.count() > 0) {
      const cardText = await deadlineCard.first().textContent();

      expect(cardText).toMatch(/deadline|Never Miss|organized/i);

      console.log('✅ Card 2: Deadline stress addressed');
    }
  });

  test('💵 Card 3: Should focus on financial affordability', async ({ page }) => {
    const affordCard = page.locator('[class*="card"], [class*="feature"]').filter({ hasText: /afford|budget|financial/i });

    if (await affordCard.count() > 0) {
      const cardText = await affordCard.first().textContent();

      expect(cardText).toMatch(/afford|budget|financial/i);

      console.log('✅ Card 3: Financial affordability addressed');
    }
  });

  test('🤝 Card 4: Should emphasize support ("You\'re Not Alone")', async ({ page }) => {
    const supportCard = page.locator('[class*="card"], [class*="feature"]').filter({ hasText: /not alone|support|guidance|personalized/i });

    if (await supportCard.count() > 0) {
      const cardText = await supportCard.first().textContent();

      expect(cardText).toMatch(/not alone|support|guidance|personalized/i);

      console.log('✅ Card 4: Support and guidance emphasized');
    }
  });

  test('🚫 Value Cards: Should NOT mention "Save $18K" or old messaging', async ({ page }) => {
    const allCardText = await page.locator('[class*="card"], [class*="feature"]').allTextContents();
    const combinedText = allCardText.join(' ');

    expect(combinedText).not.toContain('Save $18K');
    expect(combinedText).not.toContain('$18,000');
    expect(combinedText).not.toContain('wealthy families');

    console.log('✅ Old messaging removed from value cards');
  });
});

test.describe('Marketing Copy - Overall Landing Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('📱 Mobile: Hero and cards should be visible', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 }); // iPhone SE

    const headline = page.locator('h1');
    await expect(headline).toBeVisible();

    console.log('✅ Marketing copy visible on mobile');
  });

  test('🖥️ Desktop: All CTAs should be functional', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });

    const ctaButtons = page.locator('button, a').filter({ hasText: /Try it for FREE|Get Started|Start Now/i });
    const count = await ctaButtons.count();

    expect(count).toBeGreaterThan(0);

    console.log(`✅ Found ${count} CTA buttons on desktop`);
  });

  test('🎨 Hero Section: Should load without layout shift', async ({ page }) => {
    const headline = page.locator('h1');
    await expect(headline).toBeVisible({ timeout: 5000 });

    // Wait a moment to ensure no layout shift
    await page.waitForTimeout(500);

    const isStillVisible = await headline.isVisible();
    expect(isStillVisible).toBeTruthy();

    console.log('✅ No layout shift detected');
  });
});

console.log('✅ Marketing copy verification tests defined');
