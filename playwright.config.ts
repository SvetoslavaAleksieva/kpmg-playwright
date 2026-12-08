import { defineConfig, devices } from '@playwright/test';
import { existsSync } from 'node:fs';

// Load settings from .env (copy .env.example to .env first).
// process.loadEnvFile is built into Node, so we don't need the dotenv package.
if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './tests',
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,
  /* HTML report, opened with: npm run report */
  reporter: [['html', { open: 'never' }], ['list']],

  /* Shared settings for all the projects below. */
  use: {
    /* Base URL, so tests can use page.goto('/login') */
    baseURL: process.env.BASE_URL ?? 'http://localhost:5173',

    /* Collect trace when retrying the failed test. */
    trace: 'on-first-retry',
    /* Keep a screenshot when a test fails */
    screenshot: 'only-on-failure',
  },

  /* The browsers we test in */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
  ],
});
