import { expect, test } from '@playwright/test';
import { bookingConfig } from '../../src/lib/booking';
import { t } from '../../src/i18n';

for (const lang of ['en', 'tr'] as const) {
  test.describe(`home /${lang}/`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/${lang}/`);
    });

    test('has every design section in order', async ({ page }) => {
      const ids = await page.locator('main > section, footer').evaluateAll((els) => els.map((e) => e.id).filter(Boolean));
      expect(ids).toEqual(['book', 'suites', 'dining', 'sea', 'location', 'gallery', 'contact']);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      // Light DOM only: the dev toolbar adds its own headings inside a shadow root.
      expect(await page.evaluate(() => document.querySelectorAll('h1').length)).toBe(1);
    });

    test('loads no third-party resources', async ({ page }) => {
      const external: string[] = [];
      page.on('request', (r) => {
        if (!r.url().startsWith('http://localhost:4321')) external.push(r.url());
      });
      await page.reload();
      await page.waitForLoadState('networkidle');
      expect(external).toEqual([]);
    });

    test('does not scroll sideways', async ({ page }) => {
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });

    test('booking bar rejects a departure before arrival', async ({ page }) => {
      await page.fill('#arrive', '2099-07-10');
      await page.fill('#leave', '2099-07-08');
      await page.locator('#book button[type=submit]').click();
      await expect(page.locator('#leave-error')).toBeVisible();
      await expect(page.locator('#leave')).toHaveAttribute('aria-invalid', 'true');
    });

    test('booking bar hands off to the Elektraweb engine with dates, adults and language', async ({ page }) => {
      // Never hit the real engine from tests: answer its requests locally.
      await page.route(`https://${bookingConfig.host}/**`, (r) => r.fulfill({ body: 'engine stub' }));
      await page.fill('#arrive', '2099-07-10');
      await page.fill('#leave', '2099-07-12');
      await page.selectOption('#guests', '1');
      await page.locator('#book button[type=submit]').click();
      const currency = bookingConfig.defaultCurrency[lang];
      await expect(page).toHaveURL(`${bookingConfig.baseUrl?.[lang]}?checkin=2099-07-10&checkout=2099-07-12&adult=1&language=${lang}&currency=${currency}`);
      // Proves the stub answered, so the real engine was never loaded.
      await expect(page.locator('body')).toHaveText('engine stub');
    });

    test('the currency select starts on the language default and offers TRY, EUR, USD', async ({ page }) => {
      const select = page.locator('#currency');
      await expect(select).toHaveValue(bookingConfig.defaultCurrency[lang]);
      await expect(select.locator('option')).toHaveText(bookingConfig.currencies.map((c) => t(lang).booking.currencyNames[c]));
      expect(await select.locator('option').evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value))).toEqual([...bookingConfig.currencies]);
    });

    test('a chosen currency goes to the engine and is stored nowhere', async ({ page, context }) => {
      await page.route(`https://${bookingConfig.host}/**`, (r) => r.fulfill({ body: 'engine stub' }));
      await page.fill('#arrive', '2099-07-10');
      await page.fill('#leave', '2099-07-12');
      await page.selectOption('#currency', 'USD');
      await page.locator('#book button[type=submit]').click();
      await expect(page).toHaveURL(/[?&]currency=USD(&|$)/);
      // No cookie, no web storage, on change or on submit: the choice lives only in the select
      // (decision 2026-12-24), so a fresh load is back on the language default.
      expect((await context.cookies('http://localhost:4321')).map((c) => c.name)).toEqual([]);
      await page.goto(`/${lang}/`);
      expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
      await expect(page.locator('#currency')).toHaveValue(bookingConfig.defaultCurrency[lang]);
    });

    test('switching language resets the currency to that language’s default', async ({ page }) => {
      const other = lang === 'en' ? 'tr' : 'en';
      await page.selectOption('#currency', 'USD');
      await page.locator('[data-lang-switch]').click();
      await expect(page).toHaveURL(`/${other}/`);
      await expect(page.locator('#currency')).toHaveValue(bookingConfig.defaultCurrency[other]);
    });

    test('language switch goes to the other language and remembers it', async ({ page, context }) => {
      const other = lang === 'en' ? 'tr' : 'en';
      await page.locator('[data-lang-switch]').click();
      await expect(page).toHaveURL(`/${other}/`);
      const cookie = (await context.cookies()).find((c) => c.name === 'lang');
      expect(cookie?.value).toBe(other);
    });
  });
}

test('Turkish place names in upper-cased labels are marked lang="tr" on the English page', async ({ page }) => {
  await page.goto('/en/');
  await expect(page.locator('main .label span[lang="tr"]').first()).toHaveText('Şifne · Çeşme');
});

test('booking bar rejects an arrival in the past', async ({ page }) => {
  await page.goto('/en/');
  await page.fill('#arrive', '2020-01-01');
  await page.fill('#leave', '2020-01-03');
  await page.locator('#book button[type=submit]').click();
  await expect(page.locator('#arrive-error')).toBeVisible();
  await expect(page.locator('#arrive')).toBeFocused();
});

test('booking fields carry no name, so dates never reach the URL', async ({ page }) => {
  await page.goto('/en/');
  expect(await page.locator('#book [name]').count()).toBe(0);
});

test('skip link is the first focusable element and jumps to the content', async ({ page }) => {
  await page.goto('/en/');
  await page.keyboard.press('Tab');
  const skip = page.locator('.skip-link');
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
});

test.describe('"/" language pick', () => {
  test('Türkiye goes to /tr/', async ({ request }) => {
    const r = await request.get('/', { headers: { 'cf-ipcountry': 'TR' }, maxRedirects: 0 });
    expect(r.status()).toBe(302);
    expect(r.headers()['location']).toBe('/tr/');
    expect(r.headers()['cache-control']).toBe('private, no-store');
  });
  test('elsewhere and unknown go to /en/', async ({ request }) => {
    for (const headers of [{ 'cf-ipcountry': 'DE' }, {}]) {
      const r = await request.get('/', { headers, maxRedirects: 0 });
      expect(r.headers()['location']).toBe('/en/');
    }
  });
  test('a saved choice beats the country', async ({ request }) => {
    const r = await request.get('/', { headers: { 'cf-ipcountry': 'TR', cookie: 'lang=en' }, maxRedirects: 0 });
    expect(r.headers()['location']).toBe('/en/');
  });
});

test('unknown paths are 404, never a geo decision', async ({ request }) => {
  for (const path of ['/suites/', '/fr/']) {
    expect((await request.get(path, { maxRedirects: 0 })).status()).toBe(404);
  }
});

// Utility, not a check: writes screenshots for visual review against the design.
test('screenshots', async ({ page }, info) => {
  test.setTimeout(120_000);
  for (const lang of ['en', 'tr']) {
    await page.goto(`/${lang}/`);
    // Screenshots only: load lazy images now instead of on scroll.
    await page.evaluate(() => document.querySelectorAll<HTMLImageElement>('img[loading=lazy]').forEach((i) => (i.loading = 'eager')));
    await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 60_000 });
    const dir = `test-results/shots/${info.project.name}-${lang}`;
    await page.screenshot({ path: `${dir}/full.png`, fullPage: true });
    const parts = ['header', 'main > section:nth-of-type(1)', '#book', '#suites', '#dining', '#sea', '#location', '#gallery', 'footer'];
    for (const [i, sel] of parts.entries()) {
      await page.locator(sel).first().screenshot({ path: `${dir}/${i}.png` });
    }
  }
});
