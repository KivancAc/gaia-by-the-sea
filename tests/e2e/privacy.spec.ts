import { expect, test } from '@playwright/test';
import { hotel } from '../../src/data/hotel';
import { t } from '../../src/i18n';
import { longDate } from '../../src/i18n/format';
import { pathFor } from '../../src/i18n/routes';

for (const lang of ['tr', 'en'] as const) {
  const path = pathFor('privacy', lang);
  const other = lang === 'tr' ? 'en' : 'tr';

  test.describe(`privacy ${path}`, () => {
    test('renders the notice, the controller block and the approval date (or its placeholder)', async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('main h1')).toBeVisible();
      await expect(page.locator('main .controller dt').first()).toHaveText(t(lang).privacy.legalEntity);
      await expect(page.locator('main .controller')).toContainText(hotel.legalEntity ?? '[LEGAL ENTITY]');
      if (hotel.privacyNoticeDate) await expect(page.locator('main .privacy-head time')).toHaveText(longDate(hotel.privacyNoticeDate, lang));
      else await expect(page.locator('main .privacy-head .placeholder')).toHaveText('[DATE]');
      expect(await page.locator('main .prose h2').count()).toBeGreaterThanOrEqual(6);
    });

    test('makes no third-party request', async ({ page }) => {
      const external: string[] = [];
      page.on('request', (r) => { if (!r.url().startsWith('http://localhost')) external.push(r.url()); });
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      expect(external).toEqual([]);
    });

    test('is linked from the footer and the contact form, and switches language to its twin', async ({ page }) => {
      await page.goto(pathFor('contact', lang));
      await expect(page.locator(`footer a[href="${path}"]`)).toBeVisible();
      await expect(page.locator(`form[data-contact] a[href="${path}"]`)).toBeVisible();
      await page.goto(path);
      await expect(page.locator('[data-lang-switch]')).toHaveAttribute('href', pathFor('privacy', other));
      expect(new URL((await page.locator('link[rel=canonical]').getAttribute('href')) ?? '').pathname).toBe(path);
    });

    test('inline links in the prose point at the site’s own pages', async ({ page }) => {
      await page.goto(path);
      await expect(page.locator(`main .prose a[href="${pathFor('contact', lang)}"]`)).toBeVisible();
    });
  });
}

test('privacy screenshots', async ({ page }, info) => {
  for (const lang of ['tr', 'en'] as const) {
    await page.goto(pathFor('privacy', lang));
    await page.screenshot({ path: `test-results/shots/privacy-${lang}-${info.project.name}.png`, fullPage: true });
  }
});
