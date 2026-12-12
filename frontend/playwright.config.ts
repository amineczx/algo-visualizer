import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests against the full stack: the API (with its database) must be running.
 * - local:  docker compose up -d postgres backend, then `npm run e2e` (starts or reuses `ng serve` on 4200)
 * - stack:  docker compose up -d --build, then `E2E_BASE_URL=http://localhost:4200 npm run e2e`
 */
const baseURL = process.env['E2E_BASE_URL'] ?? 'http://localhost:4200';
const useDevServer = !process.env['E2E_BASE_URL'];

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['github'], ['html', { open: 'never' }]] : 'list',
  timeout: 30_000,
  use: {
    baseURL,
    locale: 'fr-FR',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: useDevServer
    ? { command: 'npm start', url: baseURL, reuseExistingServer: true, timeout: 120_000 }
    : undefined,
});
