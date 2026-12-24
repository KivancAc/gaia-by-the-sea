import { expect, test } from '@playwright/test';
import { bookingConfig, bookingLandingUrl, hotelToday, nextDay } from '../../src/lib/booking';
import { t } from '../../src/i18n';
import { hotel } from '../../src/data/hotel';

for (const lang of ['en', 'tr'] as const) {
  const s = t(lang);
  const other = lang === 'en' ? 'tr' : 'en';

  test.describe(`home /${lang}/ edge cases`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/${lang}/`);
    });

    test.describe('booking bar', () => {
      test('arrival min is the hotel’s today; departure min is the day after', async ({ page }) => {
        const today = hotelToday();
        await expect(page.locator('#arrive')).toHaveAttribute('min', today);
        await expect(page.locator('#leave')).toHaveAttribute('min', nextDay(today));
      });

      test('departure min follows the chosen arrival, across a month end', async ({ page }) => {
        await page.fill('#arrive', '2099-06-30');
        await expect(page.locator('#leave')).toHaveAttribute('min', '2099-07-01');
        await page.fill('#arrive', '2096-02-28'); // leap year
        await expect(page.locator('#leave')).toHaveAttribute('min', '2096-02-29');
      });

      test('submitting empty shows both errors in this language and focuses arrival', async ({ page }) => {
        await page.locator('#book button[type=submit]').click();
        await expect(page.locator('#arrive-error')).toHaveText(s.booking.errArrivalMissing);
        await expect(page.locator('#leave-error')).toHaveText(s.booking.errDepartureMissing);
        await expect(page.locator('#arrive')).toBeFocused();
        await expect(page.locator('#arrive')).toHaveAttribute('aria-invalid', 'true');
        await expect(page.locator('#leave')).toHaveAttribute('aria-invalid', 'true');
      });

      test('a same-day departure is rejected (zero nights)', async ({ page }) => {
        await page.fill('#arrive', '2099-07-10');
        await page.fill('#leave', '2099-07-10');
        await page.locator('#book button[type=submit]').click();
        await expect(page.locator('#leave-error')).toHaveText(s.booking.errDepartureOrder);
        await expect(page.locator('#leave')).toBeFocused();
      });

      test('each error clears when its own field changes, not the other one', async ({ page }) => {
        await page.locator('#book button[type=submit]').click();
        await page.fill('#arrive', '2099-07-10');
        await expect(page.locator('#arrive-error')).toBeHidden();
        await expect(page.locator('#arrive')).toHaveAttribute('aria-invalid', 'false');
        await expect(page.locator('#leave-error')).toBeVisible();
        await page.fill('#leave', '2099-07-12');
        await expect(page.locator('#leave-error')).toBeHidden();
        await expect(page.locator('#leave')).toHaveAttribute('aria-invalid', 'false');
      });

      test('an invalid stay never leaves the page and shows no notice', async ({ page }) => {
        let handedOff = false;
        await page.route(`https://${bookingConfig.host}/**`, (r) => { handedOff = true; return r.fulfill({ body: 'engine' }); });
        await page.fill('#arrive', '2099-07-10');
        await page.fill('#leave', '2099-07-09');
        await page.locator('#book button[type=submit]').click();
        await expect(page.locator('#leave-error')).toBeVisible();
        await expect(page.locator('[data-booking-notice]')).toBeHidden();
        expect(handedOff).toBe(false);
        expect(new URL(page.url()).pathname).toBe(`/${lang}/`);
      });

      test('rule 2: guests offers exactly one or two adults, two by default', async ({ page }) => {
        const values = await page.locator('#guests option').evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value));
        expect(values.sort()).toEqual(['1', '2']);
        await expect(page.locator('#guests')).toHaveValue('2');
      });
    });

    test.describe('language switch', () => {
      test('links to the other language with hreflang and lang set', async ({ page }) => {
        const link = page.locator('[data-lang-switch]');
        await expect(link).toHaveCount(1);
        await expect(link).toHaveAttribute('href', `/${other}/`);
        await expect(link).toHaveAttribute('hreflang', other);
        await expect(link).toHaveAttribute('lang', other);
      });

      test('marks the current language with aria-current and does not link it', async ({ page }) => {
        const current = page.locator('.lang-switch [aria-current="true"]');
        await expect(current).toHaveCount(1);
        await expect(current).toHaveText(lang.toUpperCase());
        expect(await current.evaluate((el) => el.tagName)).not.toBe('A');
      });
    });

    test('the dining section hands table reservations to the restaurant’s WhatsApp line', async ({ page }) => {
      const link = page.locator('#dining a.btn');
      await expect(link).toHaveAttribute('href', hotel.whatsapp.restaurant.url);
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toContainText(s.dining.reserve);
      await expect(page.locator('#dining .reserve-note a')).toHaveAttribute('href', `tel:${hotel.whatsapp.restaurant.tel}`);
    });

    test('the footer shows both phones with their labels and the e-mail', async ({ page }) => {
      const lines = page.locator('footer .phone-line');
      await expect(lines).toHaveCount(2);
      await expect(lines.nth(0)).toContainText(s.footer.reservationLine);
      await expect(lines.nth(0).locator('a')).toHaveAttribute('href', `tel:${hotel.phone.tel}`);
      await expect(lines.nth(1)).toContainText(s.footer.hotelLine);
      await expect(lines.nth(1).locator('a')).toHaveAttribute('href', `tel:${hotel.landline.tel}`);
      await expect(page.locator(`footer a[href="mailto:${hotel.email}"]`)).toBeVisible();
    });

    test('both footer phone links are at least 44px tall', async ({ page }) => {
      const links = await page.locator('footer a[href^="tel:"]').all();
      expect(links).toHaveLength(2);
      for (const link of links) {
        const box = await link.boundingBox();
        expect(box).not.toBeNull();
        expect(box!.height).toBeGreaterThanOrEqual(44);
      }
    });

    test('every image has a non-empty alt', async ({ page }) => {
      const missing = await page.evaluate(() =>
        [...document.querySelectorAll('img')].filter((i) => !i.getAttribute('alt')?.trim()).map((i) => i.src),
      );
      expect(missing).toEqual([]);
    });

    test('has a self canonical and hreflang tr / en / x-default', async ({ page }) => {
      const head = page.locator('head');
      const path = (sel: string) => head.locator(sel).getAttribute('href').then((h) => new URL(h ?? '').pathname);
      await expect(head.locator('link[rel=canonical]')).toHaveCount(1);
      expect(await path('link[rel=canonical]')).toBe(`/${lang}/`);
      expect(await path('link[rel=alternate][hreflang=tr]')).toBe('/tr/');
      expect(await path('link[rel=alternate][hreflang=en]')).toBe('/en/');
      expect(await path('link[rel=alternate][hreflang=x-default]')).toBe('/en/');
      await expect(head.locator('link[rel=alternate][hreflang]')).toHaveCount(3);
    });

    test('dev builds are noindex', async ({ page }) => {
      await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
    });
  });
}

test('hero eyebrow on /tr/ shows the place in lang="tr" and the adults-only label in Turkish', async ({ page }) => {
  await page.goto('/tr/');
  const eyebrow = page.locator('.hero .eyebrow-olive');
  await expect(eyebrow.locator('span[lang="tr"]')).toHaveText('Şifne · Çeşme');
  await expect(eyebrow).toContainText(t('tr').hero.adultsOnly);
});

test.describe('404 page', () => {
  test('returns 404 with the message and home links in both languages', async ({ page }) => {
    const response = await page.goto('/no-such-page/');
    expect(response?.status()).toBe(404);
    const en = page.locator('main [lang="en"]');
    const tr = page.locator('main [lang="tr"]');
    await expect(en.locator('h1')).toHaveText(t('en').notFound.title);
    await expect(en.getByRole('link', { name: t('en').notFound.back })).toHaveAttribute('href', '/en/');
    await expect(tr).toContainText(t('tr').notFound.title);
    await expect(tr.getByRole('link', { name: t('tr').notFound.back })).toHaveAttribute('href', '/tr/');
    expect(await page.evaluate(() => document.querySelectorAll('h1').length)).toBe(1);
  });

  test('is noindex and carries no canonical or hreflang', async ({ page }) => {
    await page.goto('/no-such-page/');
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
    await expect(page.locator('link[rel=canonical]')).toHaveCount(0);
    await expect(page.locator('link[rel=alternate][hreflang]')).toHaveCount(0);
  });

  test('an unprefixed or unknown-language path also gets the bilingual 404', async ({ page }) => {
    for (const path of ['/suites/', '/de/']) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(404);
      await expect(page.locator('main h1')).toHaveText(t('en').notFound.title);
    }
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  for (const lang of ['en', 'tr'] as const) {
    test(`/${lang}/ links the booking engine's ${lang} landing page`, async ({ page }) => {
      await page.goto(`/${lang}/`);
      await expect(page.locator(`#book a[href="${bookingLandingUrl(lang)}"]`)).toHaveText(t(lang).booking.openEngine);
      // The form can't hand off without JS, so it is hidden and the link is the only control.
      await expect(page.locator('.booking-form')).toBeHidden();
    });
  }
});

test('the legal entity is shown in the footer and marked Turkish on the English page', async ({ page }) => {
  await page.goto('/en/');
  await expect(page.locator('footer .legal span[lang="tr"]')).toHaveText('YİSEM TURİZM VE TİCARET ANONİM ŞİRKETİ');
});
