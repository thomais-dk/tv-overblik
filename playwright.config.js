import { defineConfig, devices } from '@playwright/test';

// I GitHub Actions køres testene i WebKit (Safari-motoren) med en iPad-profil.
// Lokalt kan man sætte PW_CHROMIUM=<sti til chrome> for at køre med Chromium i iPad-størrelse,
// hvis WebKit ikke er installeret.
const ipad = devices['iPad (gen 7)'];
const lokalChromium = process.env.PW_CHROMIUM;

export default defineConfig({
  testDir: 'tests/ui',
  fullyParallel: true,
  timeout: 15_000,
  expect: { timeout: 4_000 },
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    locale: 'da-DK',
    timezoneId: 'Europe/Copenhagen',
    serviceWorkers: 'block',
  },
  projects: lokalChromium
    ? [{
        name: 'ipad-chromium-lokal',
        use: {
          ...ipad,
          browserName: 'chromium',
          defaultBrowserType: 'chromium',
          launchOptions: { executablePath: lokalChromium },
        },
      }]
    : [{ name: 'ipad-webkit', use: { ...ipad } }],
  webServer: {
    command: 'npx http-server site -p 4173 -c-1 --silent',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
  },
});
