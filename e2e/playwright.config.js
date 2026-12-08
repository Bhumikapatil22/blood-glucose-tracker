import { defineConfig } from '@playwright/test';

const PORT = 5055; // not the dev port, so it never clashes with `npm run dev`

export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    // Locally use the Chrome that is already installed (no download); CI installs Playwright's Chromium.
    channel: process.env.CI ? undefined : 'chrome',
  },
  // The API also serves the built frontend, so one server is enough.
  // NODE_ENV=test makes it use TEST_DATABASE_URL (never your real data) and skip the login rate limit.
  webServer: {
    command: 'node scripts/migrate.js && node src/server.js',
    cwd: '../backend',
    url: `http://localhost:${PORT}/api/health`,
    env: { NODE_ENV: 'test', PORT: String(PORT) },
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
