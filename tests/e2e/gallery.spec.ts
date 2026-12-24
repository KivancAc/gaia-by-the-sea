import { readdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { t } from '../../src/i18n';
import { pathFor } from '../../src/i18n/routes';
import { homeCount } from '../../src/lib/gallery';

const photoCount = readdirSync('src/content/gallery').filter((f) => f.endsWith('.json')).length;

for (const lang of ['en', 'tr'] as const) {
  const s = t(lang).gallery;
  const path = pathFor('gallery', lang);
  const other = lang === 'en' ? 'tr' : 'en';

  test.describe(`gallery ${path}`, () => {
    test('the home section shows six photos with alt text and links to the gallery page', async ({ page }) => {
      await page.goto(`/${lang}/`);
      const imgs = page.locator('#gallery img');
      // Not "exactly six": staff may flag fewer (CMS-safe rule in the decision file).
      expect(await imgs.count()).toBeGreaterThan(0);
      expect(await imgs.count()).toBeLessThanOrEqual(homeCount);
      for (const img of await imgs.all()) expect((await img.getAttribute('alt'))?.trim()).toBeTruthy();
      await expect(page.locator(`#gallery a.text-link[href="${path}"]`)).toHaveText(s.seeAll);
      await expect(page.locator(`.main-nav a[href="${path}"]`)).toHaveText(t(lang).nav.gallery);
    });

    test('the page renders every photo as a link to its full-size image', async ({ page }) => {
      await page.goto(path);
      const thumbs = page.locator('a[data-lb-thumb]');
      await expect(thumbs).toHaveCount(photoCount);
      await expect(page.locator('a[data-lb-thumb] img')).toHaveCount(photoCount);
      for (const a of await thumbs.all()) {
        expect(await a.getAttribute('href')).toMatch(/^\/_image\/?\?|^\/_astro\//);
        expect((await a.locator('img').getAttribute('alt'))?.trim()).toBeTruthy();
      }
      await expect(page.locator('main h1')).toHaveText(s.title);
      await expect(page.locator(`.main-nav a[href="${path}"]`)).toHaveAttribute('aria-current', 'page');
      await expect(page.locator(`link[rel=alternate][hreflang=${other}]`)).toHaveAttribute('href', new RegExp(`${pathFor('gallery', other)}$`));
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', new RegExp(`${path}$`));
    });

    test('the viewer opens on click, moves with arrows and swipe, closes with Escape and returns focus', async ({ page }) => {
      await page.goto(path);
      const dialog = page.locator('dialog[data-lightbox]');
      const first = page.locator('a[data-lb-thumb]').first();
      const firstAlt = await first.locator('img').getAttribute('alt');
      const secondAlt = await page.locator('a[data-lb-thumb]').nth(1).locator('img').getAttribute('alt');
      await first.click();
      await expect(dialog).toHaveAttribute('open', '');
      const img = dialog.locator('img');
      await expect(img).toHaveAttribute('alt', firstAlt ?? '');
      await page.keyboard.press('ArrowRight');
      await expect(img).toHaveAttribute('alt', secondAlt ?? '');
      await page.keyboard.press('ArrowLeft');
      await expect(img).toHaveAttribute('alt', firstAlt ?? '');
      // Wrap-around backwards lands on the last photo.
      await page.keyboard.press('ArrowLeft');
      const lastAlt = await page.locator('a[data-lb-thumb]').last().locator('img').getAttribute('alt');
      await expect(img).toHaveAttribute('alt', lastAlt ?? '');
      // Swipe left (pointer events) moves forward, back to the first photo.
      await dialog.dispatchEvent('pointerdown', { clientX: 300, clientY: 300, isPrimary: true, pointerId: 1 });
      await dialog.dispatchEvent('pointerup', { clientX: 200, clientY: 310, isPrimary: true, pointerId: 1 });
      // The click the browser fires after a drag must not close the viewer.
      await dialog.dispatchEvent('click');
      await expect(img).toHaveAttribute('alt', firstAlt ?? '');
      await expect(dialog.locator('[role=status]')).toHaveText(`${s.counter.replace('{n}', '1').replace('{total}', String(photoCount))} ${firstAlt}`);
      await page.keyboard.press('Escape');
      await expect(dialog).not.toHaveAttribute('open', '');
      await expect(first).toBeFocused();
    });

    test('loads no third-party resources and does not scroll sideways', async ({ page }) => {
      const external: string[] = [];
      page.on('request', (r) => {
        if (!r.url().startsWith('http://localhost:4321')) external.push(r.url());
      });
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      expect(external).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    });
  });
}

test.describe('gallery without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('thumbnails are plain links to same-origin images and no viewer is open', async ({ page }) => {
    await page.goto(pathFor('gallery', 'en'));
    await expect(page.locator('a[data-lb-thumb]')).toHaveCount(photoCount);
    expect(await page.locator('dialog[open]').count()).toBe(0);
    const href = await page.locator('a[data-lb-thumb]').first().getAttribute('href');
    expect(href).toMatch(/^\//);
  });
});

// Utility, not a check: screenshots of the gallery page for visual review.
test('gallery screenshots', async ({ page }, info) => {
  test.setTimeout(240_000);
  await page.goto(pathFor('gallery', 'tr'));
  await page.evaluate(() => document.querySelectorAll<HTMLImageElement>('img[loading=lazy]').forEach((i) => (i.loading = 'eager')));
  // The viewer's <img> has no src until it opens; wait only for images that have one.
  await page.waitForFunction(() => [...document.images].filter((i) => i.getAttribute('src')).every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 120_000 });
  await page.screenshot({ path: `test-results/shots/gallery-tr-${info.project.name}.png`, fullPage: true });
  await page.locator('a[data-lb-thumb]').first().click();
  await page.waitForFunction(() => { const i = document.querySelector<HTMLImageElement>('dialog img'); return !!i && i.complete && i.naturalWidth > 0; }, null, { timeout: 60_000 });
  await page.screenshot({ path: `test-results/shots/gallery-viewer-${info.project.name}.png` });
});
