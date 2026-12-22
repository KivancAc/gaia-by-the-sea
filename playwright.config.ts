import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL: 'http://localhost:4321' },
  // TURNSTILE_SECRET_KEY is cleared so the dev server uses its pass-through verifier: the
  // tests stub Turnstile in the browser and must never reach Cloudflare.
  webServer: {
    command: 'npx astro dev --port 4321',
    url: 'http://localhost:4321/en/',
    reuseExistingServer: true,
    env: { TURNSTILE_SECRET_KEY: '' },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'phone', use: { ...devices['Desktop Chrome'], viewport: { width: 360, height: 780 } } },
  ],
});
