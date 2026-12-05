import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';

// Phone gate for final.html (plan v2, S0). The page is static: e2e/serve.py serves the worktree root, nothing is built.
//   cd e2e && npm ci && npx playwright test            (BUDGET_MODE=blocking makes the budget tests hard: S2)
// iPhone = WebKit (the engine behind every iOS browser); Android = Chromium. Playwright WebKit covers layout only, not
// real Mobile Safari (audio, touch feel, safe areas: S6, iOS Simulator).
// The port must be free: a port that is taken fails the run loudly instead of testing another session's server.
const PORT = Number(process.env.E2E_PORT || 8139);
const chromiumPath = process.env.PW_CHROMIUM_EXECUTABLE; // sandboxes with a pre-installed Chromium

export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  retries: process.env.CI ? 1 : 0, // a test that needed its retry prints as «flaky»: read that line
  workers: process.env.CI ? 2 : 4,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    // Traces are off unless E2E_TRACE=1: saving one for a failed test took about 60 s here (2026-12-04, 2 failures = 2 min,
    // 32 = 16 min), which would make the S2 red run outlast the CI timeout. Each test attaches its own screenshot anyway.
    trace: process.env.E2E_TRACE ? 'retain-on-failure' : 'off',
    screenshot: 'only-on-failure',
    // light and dark are both covered inside the specs (page.emulateMedia per case); dark is the default here
    colorScheme: 'dark',
  },
  projects: [
    { name: 'iphone-webkit', use: { ...devices['iPhone 14'] } },
    {
      name: 'android-chromium',
      use: { ...devices['Pixel 7'], ...(chromiumPath ? { launchOptions: { executablePath: chromiumPath } } : {}) },
    },
  ],
  webServer: {
    command: `python3 e2e/serve.py ${PORT}`,
    cwd: path.resolve(__dirname, '..'),
    url: `http://127.0.0.1:${PORT}/final.html`,
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
