import { defineConfig } from '@playwright/test';

// Runs the real API and web app against a separate, freshly seeded database.
const API_PORT = 4100;
const WEB_PORT = 5180;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    // Uses the installed Google Chrome, so no browser download is needed.
    channel: 'chrome',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: [
    {
      command: 'node scripts/prepare-e2e-db.mjs && pnpm exec tsx src/server.ts',
      cwd: '../api',
      url: `http://localhost:${API_PORT}/api/health`,
      env: {
        DATABASE_URL: 'file:./e2e.db',
        PORT: String(API_PORT),
        JWT_SECRET: 'e2e-secret-that-is-at-least-32-characters-long',
        CORS_ORIGIN: `http://localhost:${WEB_PORT}`,
      },
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      // --bypass-lock: allow this test server while a normal `pnpm dev` is running.
      command: `pnpm exec vite --port ${WEB_PORT} --strictPort --bypass-lock`,
      url: `http://localhost:${WEB_PORT}`,
      env: { API_PROXY_TARGET: `http://localhost:${API_PORT}` },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
