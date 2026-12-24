import { expect, test, type Page } from '@playwright/test';
import { t } from '../../src/i18n';
import { pathFor } from '../../src/i18n/routes';
import { contactEndpoint } from '../../src/lib/contact';

// A stand-in for Cloudflare's script: tests never contact Cloudflare. The dev server
// skips the server-side check (no secret) and discards the message (no e-mail provider).
const fakeTurnstile = `window.turnstile = {
  render(el, o) { const i = document.createElement('input'); i.type = 'hidden'; i.name = 'cf-turnstile-response'; i.value = 'stub'; el.append(i); setTimeout(() => o.callback('stub'), 50); return 'w1'; },
  reset() {},
};`;

async function stubTurnstile(page: Page) {
  const hits: string[] = [];
  await page.route('https://challenges.cloudflare.com/**', (r) => {
    hits.push(r.request().url());
    return r.fulfill({ contentType: 'text/javascript', body: fakeTurnstile });
  });
  return hits;
}

for (const lang of ['tr', 'en'] as const) {
  const s = t(lang).contact;
  const path = pathFor('contact', lang);

  test.describe(`contact ${path}`, () => {
    test('loads Turnstile only after the first interaction with the form', async ({ page }) => {
      const hits = await stubTurnstile(page);
      await page.goto(path);
      await expect(page.locator('main h1')).toHaveText(s.title);
      await page.waitForTimeout(300);
      expect(hits).toEqual([]);
      // The privacy link sits inside the form; reading it is not "filling in the form".
      await page.locator('form[data-contact] a').first().focus();
      await page.waitForTimeout(300);
      expect(hits).toEqual([]);
      await page.locator('#contact-name').focus();
      await expect.poll(() => hits.length).toBe(1);
      expect(hits[0]).toContain('render=explicit');
    });

    test('shows written errors next to the fields and sends nothing', async ({ page }) => {
      await stubTurnstile(page);
      let posted = false;
      page.on('request', (r) => { if (r.url().endsWith(contactEndpoint)) posted = true; });
      await page.goto(path);
      await page.fill('#contact-email', 'not-an-email');
      await page.locator('form[data-contact] button[type=submit]').click();
      await expect(page.locator('#contact-name-error')).toHaveText(s.errRequired);
      await expect(page.locator('#contact-email-error')).toHaveText(s.errInvalidEmail);
      await expect(page.locator('#contact-message-error')).toHaveText(s.errRequired);
      await expect(page.locator('#contact-name')).toBeFocused();
      await expect(page.locator('#contact-phone-error')).toBeHidden();
      expect(posted).toBe(false);
    });

    test('sends a valid message and confirms on screen, even when submitted within 3 s', async ({ page }) => {
      await stubTurnstile(page);
      await page.goto(path);
      await page.fill('#contact-name', 'Ayşe Yılmaz');
      await page.fill('#contact-email', 'ayse@example.com');
      await page.fill('#contact-message', 'Haziranda iki gece için yazıyorum.');
      const request = page.waitForRequest((r) => r.url().endsWith(contactEndpoint));
      const response = page.waitForResponse((r) => r.url().endsWith(contactEndpoint));
      await page.locator('form[data-contact] button[type=submit]').click();
      // The script waits out the server's 3 s bot threshold instead of letting the message be dropped.
      expect(Number(new URLSearchParams((await request).postData() ?? '').get('elapsed'))).toBeGreaterThanOrEqual(3000);
      expect((await response).status()).toBe(200);
      await expect(page.locator('[data-contact-sent]')).toHaveText(s.sent);
      await expect(page.locator('#contact-name')).toHaveValue('');
    });

    test('a failed send shows the phone number', async ({ page }) => {
      await stubTurnstile(page);
      await page.route(`**${contactEndpoint}`, (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{"ok":false,"error":"send"}' }));
      await page.goto(path);
      await page.fill('#contact-name', 'Ali');
      await page.fill('#contact-email', 'ali@example.com');
      await page.fill('#contact-message', 'Merhaba');
      await page.locator('form[data-contact] button[type=submit]').click();
      await expect(page.locator('[data-contact-failed]')).toContainText(s.failed);
      await expect(page.locator('[data-contact-failed] a[href^="tel:"]')).toBeVisible();
    });

    test('a plain-text 403 (Astro origin check) is treated as a failure', async ({ page }) => {
      await stubTurnstile(page);
      await page.route(`**${contactEndpoint}`, (r) => r.fulfill({ status: 403, contentType: 'text/plain', body: 'Cross-site POST form submissions are forbidden' }));
      await page.goto(path);
      await page.fill('#contact-name', 'Ali');
      await page.fill('#contact-email', 'ali@example.com');
      await page.fill('#contact-message', 'Merhaba');
      await page.locator('form[data-contact] button[type=submit]').click();
      await expect(page.locator('[data-contact-failed]')).toBeVisible();
    });

    test('if Turnstile cannot load, the visitor gets the phone number, not an endless wait', async ({ page }) => {
      await page.route('https://challenges.cloudflare.com/**', (r) => r.abort());
      await page.goto(path);
      await page.fill('#contact-name', 'Ali');
      await page.fill('#contact-email', 'ali@example.com');
      await page.fill('#contact-message', 'Merhaba');
      await page.locator('form[data-contact] button[type=submit]').click();
      await expect(page.locator('[data-contact-failed] a[href^="tel:"]')).toBeVisible();
      await expect(page.locator('form[data-contact] button[type=submit]')).toBeEnabled();
    });

    test('a Turnstile rejection asks to try again', async ({ page }) => {
      await stubTurnstile(page);
      await page.route(`**${contactEndpoint}`, (r) => r.fulfill({ status: 400, contentType: 'application/json', body: '{"ok":false,"error":"verify"}' }));
      await page.goto(path);
      await page.fill('#contact-name', 'Ali');
      await page.fill('#contact-email', 'ali@example.com');
      await page.fill('#contact-message', 'Merhaba');
      await page.locator('form[data-contact] button[type=submit]').click();
      await expect(page.locator('[data-contact-verify]')).toHaveText(s.verifyFailed);
    });

    test('is a page of its own: canonical, hreflang, language switch and nav state', async ({ page }) => {
      await page.goto(path);
      const other = lang === 'tr' ? 'en' : 'tr';
      expect(new URL((await page.locator('link[rel=canonical]').getAttribute('href')) ?? '').pathname).toBe(path);
      expect(new URL((await page.locator(`link[hreflang=${other}]`).getAttribute('href')) ?? '').pathname).toBe(pathFor('contact', other));
      await expect(page.locator('.main-nav a[aria-current=page]')).toHaveText(t(lang).nav.contact);
      await expect(page.locator('[data-lang-switch]')).toHaveAttribute('href', pathFor('contact', other));
      await expect(page.locator('.honeypot, .hp input')).toHaveAttribute('tabindex', '-1');
    });

    test('nav links from the contact page reach the home sections', async ({ page }) => {
      await page.goto(path);
      await page.locator('.main-nav a').first().click();
      await expect(page).toHaveURL(`${pathFor('home', lang)}#suites`);
    });
  });
}

test('the home page links to the contact page from the header and the footer', async ({ page }) => {
  await page.goto('/tr/');
  await expect(page.locator(`.main-nav a[href="${pathFor('contact', 'tr')}"]`)).toBeVisible();
  await expect(page.locator(`footer a[href="${pathFor('contact', 'tr')}"]`)).toBeVisible();
});

test.describe('contact page without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('hides the form and gives the phone number', async ({ page }) => {
    await page.goto(pathFor('contact', 'en'));
    await expect(page.locator('form[data-contact]')).toBeHidden();
    const phones = page.locator('.direct a[href^="tel:"]');
    await expect(phones).toHaveCount(2);
    for (const phone of await phones.all()) await expect(phone).toBeVisible();
    await expect(page.locator('.direct .phone-line').nth(0)).toContainText(t('en').footer.reservationLine);
    await expect(page.locator('.direct .phone-line').nth(1)).toContainText(t('en').footer.hotelLine);
    // Playwright's text locators skip <noscript>; innerText is what a visitor sees.
    expect(await page.locator('main').evaluate((m) => (m as HTMLElement).innerText)).toContain(t('en').contact.noscript);
  });
});
