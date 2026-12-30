import { expect, test } from '@playwright/test';

const CAFE_PLAN_SQL =
  'SELECT city, COALESCE(ROUND(SUM("total_revenue_idr"), 2), 0) AS revenue FROM active_dataset GROUP BY city ORDER BY revenue DESC LIMIT 10';

test.describe('QueryLens E2E', () => {
  test('enforces HTTP security headers and DuckDB-Wasm-safe CSP', async ({ request }) => {
    const res = await request.get('/');
    expect(res.status()).toBe(200);
    const headers = res.headers();
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(headers['permissions-policy']).toContain('camera=()');
    const csp = headers['content-security-policy'] ?? '';
    expect(csp).toContain("'wasm-unsafe-eval'");
    expect(csp).toContain("worker-src 'self' blob:");
    expect(csp).toContain("connect-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toContain("'unsafe-eval'");
  });

  test('loads all 3 demo datasets, runs Explorer, mocked AI flow, Pin, BYOK 429, i18n, theme, and print layout', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const pageErrors: string[] = [];
    const cspErrors: string[] = [];

    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        if (/content security policy|csp/i.test(text)) {
          cspErrors.push(text);
        }
      }
    });

    // Mock AI endpoints so tests are deterministic and never require real API keys
    let forceRateLimit = false;
    await page.route('**/api/ai/plan', async (route) => {
      const body = route.request().postDataJSON() as { mode?: string };
      if (body?.mode === 'suggest') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            suggestions: [
              'Which city generates the highest total revenue?',
              'Compare revenue across payment methods.',
            ],
            quotaRemaining: 14,
          }),
        });
        return;
      }

      if (forceRateLimit) {
        await route.fulfill({
          status: 429,
          contentType: 'application/json',
          body: JSON.stringify({
            error: 'RATE_LIMITED',
            message: 'Daily free demo limit reached.',
            quotaRemaining: 0,
          }),
        });
        return;
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          isOutOfScope: false,
          sql: CAFE_PLAN_SQL,
          chartType: 'bar',
          title: 'Total Revenue by City',
          xKey: 'city',
          yKeys: ['revenue'],
          rationale: 'Sums revenue grouped by city.',
          quotaRemaining: 13,
        }),
      });
    });

    await page.route('**/api/ai/insight', async (route) => {
      const body = route.request().postDataJSON() as {
        rows: Array<{ city?: string; revenue?: number }>;
      };
      const top = body.rows[0];
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          insight: `${top?.city ?? 'Top city'} leads revenue in this dataset based on deterministic DuckDB aggregation.`,
          quotaRemaining: 13,
        }),
      });
    });

    // 1. Landing page & Lumi Data Duck companion (roam -> click -> bar peek)
    await page.goto('/');
    await expect(page.getByText('100% processed in your browser')).toBeVisible();
    const petButton = page.getByRole('button', { name: /Click Lumi the Data Duck/i });
    await expect(petButton).toBeVisible();
    await petButton.click();
    await expect(page.getByText(/Lumi · 1 pats/i)).toBeVisible();
    await page.getByRole('button', { name: /Peek on bar/i }).click();
    await expect(petButton).toBeVisible();

    await page.getByRole('button', { name: /Indonesian Cafe & Retail/i }).click();

    await expect(page.getByRole('banner').getByText('cafe-retail-id.csv')).toBeVisible({
      timeout: 60_000,
    });
    await expect(page.getByRole('heading', { name: 'Key Metrics' })).toBeVisible();
    await expect(page.getByRole('banner').getByText('320 rows')).toBeVisible();

    // Auto-charts rendered Recharts SVGs
    await expect(page.locator('.recharts-wrapper svg').first()).toBeVisible();

    // 2. Inspect Schema modal
    await page.getByRole('button', { name: /320 rows/i }).click();
    await expect(page.getByRole('dialog', { name: /Data Quality & Schema Inspector/i })).toBeVisible();
    await expect(page.getByText('total_revenue_idr')).toBeVisible();
    await page.getByRole('button', { name: 'Close' }).click();

    // 3. Data Explorer tab search & pagination
    await page.getByRole('tab', { name: 'Data Explorer' }).click();
    await expect(page.getByPlaceholder('Search across rows…')).toBeVisible();
    await page.getByPlaceholder('Search across rows…').fill('Bandung');
    await expect(page.getByText(/matching rows/i)).toBeVisible();
    await page.waitForTimeout(400);
    await page.getByRole('tab', { name: /Dashboard/i }).click();

    // 4. AI Analyst flow (executes REAL DuckDB-Wasm SQL from mocked plan)
    await page.getByRole('button', { name: 'Which city generates the highest total revenue?' }).click();
    const aiAside = page.locator('aside[aria-label="AI Analyst"]');
    await expect(aiAside.getByText('Total Revenue by City')).toBeVisible();
    await expect(aiAside.getByText(/leads revenue in this dataset/i)).toBeVisible();

    // Pin to Dashboard
    await page.getByRole('button', { name: 'Pin to Dashboard' }).click();
    await expect(page.getByRole('button', { name: 'Pinned' })).toBeVisible();
    const pinnedSection = page.locator('section[aria-labelledby="pinned-insights-heading"]');
    await expect(pinnedSection.getByText('Total Revenue by City')).toBeVisible();

    // Inspect SQL modal on pinned card
    await pinnedSection.getByRole('button', { name: 'Inspect SQL & Table' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByText(/GROUP BY city/i)).toBeVisible();
    await page.getByRole('button', { name: 'Close' }).click();

    // 5. Mocked 429 RATE_LIMITED opens BYOK modal and saves sessionStorage key
    forceRateLimit = true;
    const composer = page.getByPlaceholder('Ask a question about your data…');
    await composer.fill('Top menu item?');
    await composer.press('Enter');
    await expect(page.getByRole('dialog', { name: /Daily demo quota reached/i })).toBeVisible();
    await page.getByLabel('Gemini API Key').fill('AIzaSyFakeSessionKeyForPlaywright');
    await page.getByRole('button', { name: 'Save API Key' }).click();
    await expect(page.getByRole('button', { name: 'BYOK Active' })).toBeVisible();

    // 6. Toggle ID / EN without URL change
    const initialUrl = page.url();
    await page.getByRole('button', { name: 'id', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Metrik Utama' })).toBeVisible();
    expect(page.url()).toBe(initialUrl);
    await page.getByRole('button', { name: 'en', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Key Metrics' })).toBeVisible();

    // 7. Toggle Dark Mode and verify Print-to-PDF forces white background + hides chat chrome
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);

    await page.emulateMedia({ media: 'print' });
    await expect(page.getByText('Executive Data Report')).toBeVisible();
    const aiPanelVisible = await page.locator('aside[aria-label="AI Analyst"]').isVisible();
    expect(aiPanelVisible).toBe(false);
    await expect(page.getByRole('button', { name: /Click Lumi the Data Duck/i })).toBeHidden();
    const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bodyBg).toBe('rgb(255, 255, 255)');
    await page.emulateMedia({ media: 'screen' });

    // 8. Switch dataset to Global E-Commerce and Bali Tourism Ops
    await page.getByRole('button', { name: 'Switch dataset' }).click();
    await page.getByRole('button', { name: /Global E-Commerce/i }).click();
    await expect(page.getByRole('banner').getByText('ecommerce-global.csv')).toBeVisible();
    await expect(page.locator('.recharts-wrapper svg').first()).toBeVisible();

    await page.getByRole('button', { name: 'Switch dataset' }).click();
    await page.getByRole('button', { name: /Bali Tourism & Bookings/i }).click();
    await expect(page.getByRole('banner').getByText('bali-tourism-ops.csv')).toBeVisible();
    await expect(page.locator('.recharts-wrapper svg').first()).toBeVisible();

    expect(pageErrors).toEqual([]);
    expect(cspErrors).toEqual([]);
  });
});
